'use client'
import { useRef, useState } from 'react'
import { Copy, CreditCard, FileText, Landmark, QrCode, Upload } from 'lucide-react'
import { fmtDate, useApp } from '@/context/AppContext'
import { rs } from '@/lib/product'
import { problemText, useBankTransferQuery, useOrderPaymentsQuery, usePaymentMethodsQuery, useSendSlipMutation } from '@/store/api'
import { usePay } from '@/store/hooks'

const CHOICES = [
  ['card', CreditCard, 'Card', 'Visa, Mastercard or Amex, on PayHere’s secure page'],
  ['lankaqr', QrCode, 'LankaQR', 'Scan with your bank’s app, on PayHere’s secure page'],
  ['bank', Landmark, 'Bank transfer', 'Transfer the money, then send us a photo of the slip'],
]

/** Only the ways to pay that work now. Gives also what PayHere still needs to know about the buyer. */
export function usePaymentChoice(first) {
  const { user } = useApp()
  const { data, error, refetch } = usePaymentMethodsQuery()
  const [wanted, setMethod] = useState(first)
  const [payer, setPayer] = useState({ email: '', phone: '' })
  const open = CHOICES.filter(([id]) => data?.[id])
  const method = data?.[wanted] ? wanted : open[0]?.[0]
  const asks = method && method !== 'bank' ? [!user?.email && 'email', !user?.phone && 'phone'].filter(Boolean) : []
  const problem = error ? problemText(error) : data && !open.length ? 'Payment is not possible at the moment. Please try again later. Your cart is saved.' : null
  return { open, method, setMethod, payer, setPayer, asks, problem, refetch: error && refetch, body: Object.fromEntries(asks.map((k) => [k, payer[k].trim()])), ready: !!method && asks.every((k) => payer[k].trim()) }
}

export function PaymentChoice({ choice: c }) {
  if (c.problem) return <p role="alert" className="rounded-xl bg-rose-50 p-4 text-sm text-rose-700">{c.problem} {c.refetch && <button type="button" onClick={c.refetch} className="font-semibold underline">Try again</button>}</p>
  const field = { email: ['Email', { type: 'email', autoComplete: 'email', placeholder: 'you@example.lk' }], phone: ['Mobile number', { type: 'tel', autoComplete: 'tel', placeholder: '077 123 4567' }] }
  return (
    <div>
      <div className="grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label="Payment method">
        {c.open.map(([id, Icon, name, text]) => (
          <label key={id} className={`flex cursor-pointer items-start gap-3 rounded-xl border-2 p-4 transition ${c.method === id ? 'border-brand-500 bg-brand-50' : 'border-slate-200 hover:border-brand-200'}`}>
            <input type="radio" name="payment" value={id} checked={c.method === id} onChange={() => c.setMethod(id)} className="sr-only" />
            <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-lg ${c.method === id ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-500'}`}><Icon size={19} /></span>
            <span><span className="block font-semibold text-slate-800">{name}</span><span className="block text-xs text-slate-500">{text}</span></span>
          </label>
        ))}
      </div>
      {c.asks.length > 0 && (
        <div className="mt-4 grid gap-3 rounded-xl bg-slate-50 p-4 sm:grid-cols-2">
          {c.asks.map((k) => <label key={k} className="block"><span className="label">{field[k][0]}</span><input required maxLength={100} className="input" value={c.payer[k]} onChange={(e) => c.setPayer({ ...c.payer, [k]: e.target.value })} {...field[k][1]} /></label>)}
          <p className="text-xs text-slate-500 sm:col-span-2">PayHere, the payment company, needs this. We use it only for this payment.</p>
        </div>
      )}
      {c.method && <p className="mt-3 text-xs text-slate-500">{c.method === 'bank' ? 'We keep your products for 24 hours. The shops start after we find your transfer.' : 'We keep your products for 30 minutes. ApePola never sees your card number.'}</p>}
    </div>
  )
}

/** The account to pay to, and a place to send the slip. */
function BankTransfer({ order }) {
  const { toast } = useApp()
  const { data, error, isFetching, refetch } = useBankTransferQuery(order.number)
  const { data: payments } = useOrderPaymentsQuery(order.number, { refetchOnMountOrArgChange: true })
  const [send, { isLoading, error: slipError }] = useSendSlipMutation()
  const input = useRef(null)
  const refused = payments?.flatMap((p) => p.slips).filter((s) => s.status === 'rejected').sort((a, b) => (a.sentAt < b.sentAt ? 1 : -1))[0]
  const choose = async (e) => {
    const file = e.target.files[0]
    e.target.value = ''
    if (file && !(await send({ number: order.number, file })).error) toast('Thank you. We have your slip.')
  }
  const copy = async (text) => { try { await navigator.clipboard.writeText(text); toast('Copied') } catch { toast('Please copy it by hand.', 'error') } }
  if (error && !isFetching) return <p role="alert" className="text-sm text-rose-700">{problemText(error)} <button onClick={refetch} className="font-semibold underline">Try again</button></p>
  if (!data) return <div className="h-32 animate-pulse rounded-xl bg-slate-50" aria-busy="true" />
  const a = data.bankAccount
  const rows = [['Bank', [a.bank, a.branch].filter(Boolean).join(', ')], ['Account name', a.accountName], ['Account number', a.accountNumber, true], ['Amount', rs(data.amount)], ['Write this on the transfer', data.writeOnTransfer, true]]
  return (
    <div className="space-y-4">
      {refused && <p role="alert" className="rounded-xl bg-rose-50 p-3 text-sm text-rose-700">We could not accept your last slip: “{refused.reason}” Please send a new one.</p>}
      <div className="grid gap-4 rounded-xl bg-slate-50 p-4 md:grid-cols-2">
        <dl className="space-y-2 text-sm" data-bank>
          {rows.filter(([, v]) => v).map(([label, value, canCopy]) => (
            <div key={label}><dt className="text-xs text-slate-500">{label}</dt><dd className="flex items-center gap-2 break-all font-bold text-slate-800">{value}{canCopy && <button type="button" aria-label={`Copy: ${label}`} onClick={() => copy(value)} className="p-1 text-brand-600"><Copy size={14} /></button>}</dd></div>
          ))}
        </dl>
        <div>
          <button type="button" disabled={isLoading} onClick={() => input.current.click()} className="flex h-full min-h-32 w-full flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-white p-4 text-center text-sm transition hover:border-brand-300">
            {isLoading ? <FileText className="animate-pulse text-brand-600" /> : <Upload className="text-slate-400" />}
            <span className="mt-1 font-semibold text-slate-700">{isLoading ? 'Sending your slip…' : 'Send the bank slip'}</span><span className="text-xs text-slate-500">A photo up to 5 MB, or a PDF up to 10 MB</span>
          </button>
          <input ref={input} type="file" aria-label="Bank slip" accept="image/jpeg,image/png,image/webp,application/pdf" className="hidden" onChange={choose} />
        </div>
      </div>
      {slipError && <p role="alert" className="text-sm text-rose-700">{problemText(slipError)}</p>}
    </div>
  )
}

/** For an order that is not paid yet: pay, try again, or change the way to pay (PAY-04). */
export function PayOrder({ order }) {
  const { toast } = useApp()
  const choice = usePaymentChoice(order.payment.method)
  const { pay, leaving } = usePay()
  const [changing, setChanging] = useState(false)
  const bank = order.payment.method === 'bank' && !changing
  const submit = async (e) => {
    e.preventDefault()
    if (leaving) return
    const problem = await pay(order.number, choice.method, choice.body)
    if (problem) toast(problem, 'error')
    else if (choice.method === 'bank') setChanging(false) // for the others, the browser is on its way to PayHere
  }
  return (
    <section className="card p-6" data-pay>
      <h2 className="text-lg font-bold">{bank ? 'Transfer the money' : 'Pay for this order'}</h2>
      <p className="mb-4 mt-1 text-sm text-slate-600">Please {bank ? 'send the slip' : 'pay'} before <b>{fmtDate(order.payment.payBefore, true)}</b>. After that, the order is cancelled.</p>
      {bank ? <><BankTransfer order={order} /><button className="btn-ghost mt-3 px-2 text-xs" onClick={() => setChanging(true)}>Pay in another way</button></> : (
        <form onSubmit={submit}>
          <PaymentChoice choice={choice} />
          {!choice.problem && <button disabled={!choice.ready || leaving} className="btn-primary mt-5">{leaving ? 'One moment…' : choice.method === 'bank' ? 'Show the bank account' : `Pay ${rs(order.total)}`}</button>}
        </form>
      )}
    </section>
  )
}

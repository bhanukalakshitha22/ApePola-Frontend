'use client'
import { useRef, useState } from 'react'
import { MessageCircleQuestion, XCircle } from 'lucide-react'
import { ReadMore } from '@/components/PolicyLink'
import { Chip, NEWS, Wait } from '@/components/order'
import { Pages } from '@/components/Pages'
import { FilePicker } from '@/components/FilePicker'
import { ReturnFacts } from '@/components/returns'
import { EmptyState, Modal } from '@/components/ui'
import { fmtDate, useApp } from '@/context/AppContext'
import { rs } from '@/lib/product'
import { needsPhoto, REASONS, returnLook } from '@/lib/returns'
import { Link, useNavigate, useParams, useSearchParams } from '@/lib/router'
import { pick } from '@/lib/site'
import { problemText, useAskReturnMutation, useMoveMyReturnMutation, useMyReturnQuery, useMyReturnsQuery, useReturnOptionsQuery } from '@/store/api'

const orderOf = (parcelNumber) => parcelNumber.replace(/-[A-Z]+$/, '')
const Trouble = ({ error, retry }) => ([400, 404].includes(error.status)
  ? <EmptyState emoji="🔎" title="We can’t find this" action={<Link to="/account/returns" className="btn-primary">My returns</Link>} />
  : <EmptyState emoji="🌧️" title="We can’t show this now" text={problemText(error)} action={<button className="btn-primary" onClick={retry}>Try again</button>} />)

export function MyReturns() {
  const { lang } = useApp()
  const page = Math.max(1, Number(useSearchParams()[0].get('page')) || 1)
  const { data, error, refetch } = useMyReturnsQuery({ page, size: 10 }, { ...NEWS, pollingInterval: 60_000 })
  if (!data) return error ? <Trouble error={error} retry={refetch} /> : <Wait />
  return (
    <div>
      <h1 className="text-2xl font-extrabold">My returns</h1>
      <p className="mb-5 mt-1 text-sm text-slate-600">Is something damaged, wrong or missing? Open the order and choose “Return a product”. You have 7 days after the delivery, or 24 hours for fresh food. <ReadMore slug="returns" /></p>
      {data.items.length ? (
        <ul className="card divide-y divide-slate-100">
          {data.items.map((r) => (
            <li key={r.id} data-return={r.number}>
              <Link to={`/account/returns/${r.id}`} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-4 hover:bg-slate-50">
                <span className="min-w-0 flex-1 basis-48"><b className="block break-words">{pick(r.item.name, lang)} × {r.quantity}</b><span className="text-xs text-slate-500">{r.number} · {r.shop.name} · {fmtDate(r.createdAt)}</span></span>
                <Chip look={returnLook(r, 'customer')} />
              </Link>
            </li>
          ))}
        </ul>
      ) : <EmptyState emoji="📦" title="No returns" action={<Link to="/account/orders" className="btn-primary">My orders</Link>} />}
      <Pages list={data} />
    </div>
  )
}

/** Why this product cannot be chosen, or null. */
const notNow = (i) => (i.openReturnId ? 'You already asked for a return.' : !i.left ? 'You already asked for all of it.' : !i.inTime ? (i.until ? `The time was over on ${fmtDate(i.until, true)}.` : 'You can ask after the delivery, until the return time is over.') : null)

function AskForm({ parcel }) {
  const { lang, toast } = useApp()
  const go = useNavigate()
  const [ask, { isLoading, error }] = useAskReturnMutation()
  const sent = useRef(false)
  const can = parcel.items.filter((i) => !notNow(i))
  const [f, setF] = useState({ itemId: can.length === 1 ? can[0].id : '', quantity: 1, reason: '', description: '', files: [] })
  const [problem, setProblem] = useState('')
  const set = (patch) => { setProblem(''); setF((x) => ({ ...x, ...patch })) }
  const item = can.find((i) => i.id === f.itemId)
  const photo = needsPhoto(f.reason, item?.isFresh)
  const submit = async (e) => {
    e.preventDefault()
    if (sent.current) return
    if (!item) return setProblem('Choose the product.')
    if (photo && !f.files.length) return setProblem('Please add a photo of the problem.')
    sent.current = true
    const { data } = await ask({ parcelId: parcel.id, itemId: item.id, quantity: Number(f.quantity), reason: f.reason, description: f.description.trim(), files: f.files.map((x) => x.file) })
    if (!data) { sent.current = false; return }
    toast('We told the shop')
    go(`/account/returns/${data.id}`, { replace: true })
  }
  return (
    <form onSubmit={submit} className="card space-y-5 p-6">
      <fieldset>
        <legend className="label">Which product?</legend>
        <div className="space-y-2">
          {parcel.items.map((i) => {
            const why = notNow(i)
            return (
              <label key={i.id} data-item={i.id} className={`flex items-start gap-3 rounded-xl border-2 p-3 text-sm ${why ? 'border-slate-100 bg-slate-50 text-slate-500' : f.itemId === i.id ? 'cursor-pointer border-brand-500 bg-brand-50' : 'cursor-pointer border-slate-200'}`}>
                <input type="radio" name="item" className="mt-1 accent-brand-600" disabled={!!why} checked={f.itemId === i.id} onChange={() => set({ itemId: i.id, quantity: 1 })} />
                <span className="min-w-0 break-words"><b>{pick(i.name, lang)}</b>{i.optionName && ` · ${i.optionName}`} · {rs(i.unitPrice)}<span className="block text-xs">{why ?? `You can ask until ${fmtDate(i.until, true)}.`}{i.openReturnId && <> <Link to={`/account/returns/${i.openReturnId}`} className="font-semibold text-brand-700 underline">See it</Link></>}</span></span>
              </label>
            )
          })}
        </div>
      </fieldset>
      {can.length > 0 && <>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block"><span className="label">What is the problem?</span><select required className="input" value={f.reason} onChange={(e) => set({ reason: e.target.value })}><option value="">Choose</option>{Object.entries(REASONS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label>
          {item?.left > 1 && <label className="block"><span className="label">How many? (up to {item.left})</span><input required type="number" min={1} max={item.left} step={1} className="input" value={f.quantity} onChange={(e) => set({ quantity: e.target.value })} /></label>}
        </div>
        <label className="block"><span className="label">Tell the shop what is wrong</span><textarea required maxLength={1000} rows={4} className="input" value={f.description} onChange={(e) => set({ description: e.target.value })} /></label>
        <FilePicker label={photo ? 'Photos of the problem' : 'Photos (if you have them)'} hint="Up to 5 photos. Only you, the shop and ApePola can see them." value={f.files} onChange={(files) => set({ files })} />
        {(problem || error) && <p role="alert" className="text-sm text-rose-700">{problem || problemText(error)}</p>}
        <button disabled={isLoading} className="btn-primary w-full sm:w-fit">{isLoading ? 'Sending…' : 'Ask for the return'}</button>
        <p className="text-xs text-slate-500">The shop answers within 2 days. If it does not, ApePola decides. Changing your mind is not a reason for a return. <ReadMore slug="returns" /></p>
      </>}
    </form>
  )
}

export function AskReturn() {
  const parcelId = useSearchParams()[0].get('parcel') ?? ''
  const { data, error, refetch } = useReturnOptionsQuery(parcelId, { refetchOnMountOrArgChange: true })
  if (!data) return error ? <Trouble error={error} retry={refetch} /> : <Wait />
  return (
    <div>
      <Link to={`/account/orders/${orderOf(data.number)}`} className="text-xs font-semibold text-brand-700">← Back to the order</Link>
      <h1 className="mt-1 text-2xl font-extrabold">Return a product</h1>
      <p className="mb-5 text-sm text-slate-500">{data.number} · {data.shop.name}</p>
      <AskForm key={data.id} parcel={data} />
    </div>
  )
}

const HELP = {
  no: { title: 'Say no to this offer?', text: 'ApePola then looks at your case and decides.', label: 'Why is it not enough? (if you want)', button: 'Say no', step: 'agree', body: (text) => ({ agree: false, text: text || undefined }), done: 'ApePola will decide' },
  support: { title: 'Ask ApePola for help', text: 'Tell us what is wrong. We look at it and decide.', label: 'What is wrong?', required: true, button: 'Ask for help', step: 'support', body: (reason) => ({ reason }), done: 'ApePola will decide' },
}
function HelpModal({ kind, busy, error, onSend, onClose }) {
  const a = HELP[kind]
  const [text, setText] = useState('')
  return (
    <Modal open onClose={onClose} title={a.title}>
      <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); if (!a.required || text.trim()) onSend(a.step, a.body(text.trim()), a.done) }}>
        <p className="text-sm text-slate-600">{a.text}</p>
        <label className="block"><span className="label">{a.label}</span><textarea required={a.required} autoFocus maxLength={500} rows={3} className="input" value={text} onChange={(e) => setText(e.target.value)} /></label>
        {error && <p role="alert" className="text-sm text-rose-700">{problem(error)}</p>}
        <button disabled={busy} className="btn-primary w-full">{a.button}</button>
      </form>
    </Modal>
  )
}
const problem = (error) => (error.data?.code === 'STATUS' ? 'This return has just changed. Please look at it again.' : problemText(error))

export function MyReturn() {
  const { id } = useParams()
  const { toast } = useApp()
  const { data: r, error, refetch } = useMyReturnQuery(id, { ...NEWS, pollingInterval: 30_000 })
  const [move, { isLoading, error: refused, reset }] = useMoveMyReturnMutation()
  const [help, setHelp] = useState(null)
  const sent = useRef(false)
  if (!r) return error ? <Trouble error={error} retry={refetch} /> : <Wait />
  const go = async (step, body, done) => {
    if (sent.current) return
    sent.current = true
    const x = await move({ id, step, ...body })
    sent.current = false
    if (x.error) return
    setHelp(null)
    toast(done)
  }
  const ask = (kind) => { reset(); setHelp(kind) }
  const open = !r.closedAt
  const order = `/account/orders/${orderOf(r.parcel.number)}`
  const canWithdraw = open && r.status !== 'item_received' && !r.replacementSentAt
  const canAsk = open && r.status !== 'requested' && r.waitingFor !== 'support' && !r.needsAgreement
  const total = r.refund && rs(Number(r.refund.products) + Number(r.refund.delivery))
  return (
    <div className="space-y-5">
      <div>
        <Link to="/account/returns" className="text-xs font-semibold text-brand-700">← All returns</Link>
        <h1 className="mt-1 text-2xl font-extrabold">Return {r.number}</h1>
        <Link to={order} className="text-sm text-brand-700 hover:underline">See the order</Link>
      </div>
      {open && r.waitingFor === 'seller' && r.status === 'requested' && <p className="rounded-xl bg-sky-50 p-4 text-sm text-sky-900">{r.shop.name} answers before <b>{fmtDate(r.answerBy, true)}</b>. If not, ApePola decides.</p>}
      {open && r.waitingFor === 'support' && <p className="rounded-xl bg-violet-50 p-4 text-sm text-violet-900">ApePola looks at your case now. We send you a message when it is decided.</p>}
      {r.needsAgreement && open && r.waitingFor === 'customer' && (
        <div className="card space-y-3 border-2 border-sun-300 p-6" data-offer>
          <h2 className="font-bold">The shop offers you {total} back</h2>
          <p className="text-sm text-slate-600">{r.sendBack ? 'You give the product back to the shop first.' : 'You keep the product.'} If you say no, ApePola decides.</p>
          <div className="flex flex-wrap gap-2"><button disabled={isLoading} className="btn-primary" onClick={() => go('agree', { agree: true }, 'You accepted the offer')}>Accept {total}</button><button disabled={isLoading} className="btn-outline" onClick={() => ask('no')}>No, thank you</button></div>
        </div>
      )}
      {open && r.waitingFor === 'customer' && r.status === 'approved' && r.sendBack && !r.needsAgreement && !r.replacementSentAt && <p className="rounded-xl bg-sun-50 p-4 text-sm">Please give the product back to the shop. {r.outcome === 'refund' ? `When the shop has it, you get ${total}.` : 'When the shop has it, it sends you a new one.'}</p>}
      {open && r.replacementSentAt && r.waitingFor === 'customer' && (
        <div className="card space-y-3 p-6"><h2 className="font-bold">Did the new product arrive?</h2><p className="text-sm text-slate-600">After 7 days without an answer, we close this return.</p>
          <button disabled={isLoading} className="btn-primary" onClick={() => go('replacement-received', {}, 'Thank you. The return is closed.')}>Yes, I have it</button></div>
      )}
      {r.refund?.state?.status === 'account_needed' && <p className="rounded-xl bg-sun-50 p-4 text-sm">You paid by bank transfer, so we need your bank account. <Link to={order} className="font-semibold text-brand-700 underline">Enter it in your order</Link></p>}
      {refused && !help && <p role="alert" className="text-sm text-rose-700">{problem(refused)}</p>}
      <div className="card p-6"><ReturnFacts r={r} who="customer" /></div>
      {(canAsk || canWithdraw) && (
        <div className="flex flex-wrap gap-2">
          {canAsk && <button disabled={isLoading} className="btn-outline" onClick={() => ask('support')}><MessageCircleQuestion size={16} /> Something is wrong</button>}
          {canWithdraw && <button disabled={isLoading} className="btn-ghost text-rose-600" onClick={() => window.confirm('Cancel this return? You get no money and no new product.') && go('withdraw', {}, 'The return is cancelled')}><XCircle size={16} /> Cancel this return</button>}
        </div>
      )}
      {help && <HelpModal kind={help} busy={isLoading} error={refused} onSend={go} onClose={() => setHelp(null)} />}
    </div>
  )
}

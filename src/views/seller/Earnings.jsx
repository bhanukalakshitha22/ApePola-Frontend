'use client'
import { useRef, useState } from 'react'
import { Clock, Download, Landmark, Send, Wallet } from 'lucide-react'
import { Chip, NEWS, Wait } from '@/components/order'
import { Pages } from '@/components/Pages'
import { ShopGate } from '@/components/ShopGate'
import { EmptyState, Modal, StatCard } from '@/components/ui'
import { fmtDate, useApp } from '@/context/AppContext'
import { accountLook, lineName, payoutLook } from '@/lib/money'
import { rs } from '@/lib/product'
import { saveCsv } from '@/lib/saveCsv'
import { useSearchParams } from '@/lib/router'
import { problemText, useAskPayoutMutation, useBalanceQuery, useBankCodeMutation, useChangeBankMutation, useMyPayoutsQuery, useSellerApplicationQuery, useStatementFileMutation, useStatementQuery } from '@/store/api'

const Panel = ({ title, action, children }) => <section className="card"><div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4"><h2 className="font-bold">{title}</h2>{action}</div>{children}</section>

function PayoutModal({ balance, account, onClose }) {
  const { toast } = useApp()
  const [ask, { isLoading, error }] = useAskPayoutMutation()
  const [amount, setAmount] = useState(balance.available)
  const sent = useRef(false) // a fast double click must not ask twice
  const submit = async (e) => {
    e.preventDefault()
    if (sent.current) return
    sent.current = true
    if ((await ask(Number(amount))).error) { sent.current = false; return }
    toast('We got your request')
    onClose()
  }
  return (
    <Modal open onClose={onClose} title="Ask for a payout">
      <form onSubmit={submit} className="space-y-4 text-sm">
        <p>We send the money to your {account.bank} account ending <b>{account.last4}</b> within 3 working days.</p>
        <label className="block"><span className="label">Amount (Rs.)</span><input required type="number" step="0.01" min={balance.smallestPayout} max={balance.available} value={amount} onChange={(e) => setAmount(e.target.value)} className="input" /></label>
        <p className="text-slate-500">You can take {rs(balance.smallestPayout)} to {rs(balance.available)}.</p>
        {error && <p role="alert" className="text-rose-700">{problemText(error)}</p>}
        <button disabled={isLoading} className="btn-primary w-full">{isLoading ? 'One moment…' : 'Ask for the money'}</button>
      </form>
    </Modal>
  )
}

/** A new account needs a code from the seller, and then a check by finance (SEL-06). */
function BankModal({ first, onClose }) {
  const { user, toast } = useApp()
  const [sendCode, code] = useBankCodeMutation()
  const [save, { isLoading, error }] = useChangeBankMutation()
  const [f, setF] = useState({ bank: '', branch: '', accountName: '', accountNumber: '', code: '' })
  const submit = async (e) => {
    e.preventDefault()
    if (isLoading || (await save(f)).error) return
    toast('Saved. We check your account now.')
    onClose()
  }
  const field = (key, label, props) => <label className="block"><span className="label">{label}</span><input required maxLength={100} className="input" value={f[key]} onChange={(e) => setF({ ...f, [key]: e.target.value })} {...props} /></label>
  return (
    <Modal open onClose={onClose} title={first ? 'Add your bank account' : 'Change your bank account'}>
      <form onSubmit={submit} className="space-y-4 text-sm">
        <p>The account must be in your own name or the name of your business.{!first && ' Your money goes to the old account until we approve the new one.'}</p>
        <div className="grid gap-3 sm:grid-cols-2">
          {field('bank', 'Bank')}{field('branch', 'Branch')}{field('accountName', 'Name on the account', { maxLength: 150 })}{field('accountNumber', 'Account number', { inputMode: 'numeric', maxLength: 30, autoComplete: 'off' })}
        </div>
        <div className="rounded-xl bg-slate-50 p-3">
          <p>To keep your money safe, we send a code to {user?.phone ? 'your mobile' : 'your email'}.</p>
          <button type="button" disabled={code.isLoading} onClick={() => sendCode()} className="btn-outline mt-2 px-3 py-1.5 text-xs">{code.isSuccess ? 'Send a new code' : 'Send me the code'}</button>
          {code.isSuccess && <p role="status" className="mt-2 font-semibold text-brand-700">We sent you a code.</p>}
          {code.error && <p role="alert" className="mt-2 text-rose-700">{problemText(code.error)}</p>}
        </div>
        {field('code', '6-digit code', { inputMode: 'numeric', pattern: '\\d{6}', maxLength: 6, title: '6 digits', autoComplete: 'one-time-code' })}
        {error && <p role="alert" className="text-rose-700">{problemText(error)}</p>}
        <button disabled={isLoading} className="btn-primary w-full">Save the account</button>
      </form>
    </Modal>
  )
}

function BankPanel({ accounts, onChange }) {
  // The one in use, and the newest other one: it waits, or we did not accept it.
  const newest = accounts[0]
  const shown = [accounts.find((a) => a.isActive), newest && !newest.isActive && newest].filter(Boolean)
  return (
    <Panel title="My bank account" action={<button className="btn-outline px-3 py-1.5 text-xs" onClick={onChange}><Landmark size={14} /> {accounts.length ? 'Change' : 'Add an account'}</button>}>
      {shown.length ? (
        <ul className="divide-y divide-slate-100">
          {shown.map((a) => (
            <li key={`${a.last4}${a.status}`} data-account={a.last4} className="flex flex-wrap items-center justify-between gap-2 px-5 py-4 text-sm">
              <div className="min-w-0 break-words"><b>{a.bank}, {a.branch}</b><div className="text-slate-500">{a.accountName} · ending {a.last4}</div>{a.status === 'rejected' && a.reason && <div className="text-rose-700">Why: {a.reason}</div>}</div>
              <Chip look={accountLook(a.status)} />
            </li>
          ))}
        </ul>
      ) : <p className="px-5 py-4 text-sm text-slate-600">Add a bank account, so we can send you your money.</p>}
    </Panel>
  )
}

function Payouts() {
  const [size, setSize] = useState(5)
  const { data } = useMyPayoutsQuery({ page: 1, size }, { ...NEWS, pollingInterval: 60_000 })
  if (!data?.items.length) return null
  return (
    <Panel title="My payouts">
      <ul className="divide-y divide-slate-100">
        {data.items.map((p) => (
          <li key={p.id} data-payout={p.number} className="flex flex-wrap items-start justify-between gap-2 px-5 py-4 text-sm">
            <div className="min-w-0 break-words">
              <b>{rs(p.amount)}</b> to {p.account.bank}, ending {p.account.last4}
              <div className="text-xs text-slate-500">{p.number} · Asked {fmtDate(p.requestedAt)}{p.status === 'paid' ? ` · Paid ${fmtDate(p.paidAt)} · Bank reference ${p.bankReference}` : p.status !== 'rejected' && ` · You get it by ${fmtDate(p.payBy)}`}</div>
              {p.status === 'rejected' && <div className="text-xs text-rose-700">Why: {p.reason}. The money is back in your balance.</div>}
            </div>
            <Chip look={payoutLook(p.status)} />
          </li>
        ))}
      </ul>
      {data.total > size && size < 100 && <button className="btn-ghost m-3 text-xs" onClick={() => setSize(Math.min(100, size + 20))}>Show more</button>}
    </Panel>
  )
}

function Statement() {
  const [params, setParams] = useSearchParams()
  const { toast } = useApp()
  const [getFile, file] = useStatementFileMutation()
  const dates = Object.fromEntries(['from', 'to'].map((k) => [k, /^\d{4}-\d\d-\d\d$/.test(params.get(k) ?? '') ? params.get(k) : undefined]).filter(([, v]) => v))
  const page = Math.max(1, Number(params.get('page')) || 1)
  const { data, currentData, error } = useStatementQuery({ ...dates, page, size: 20 }, NEWS)
  const day = (key, label) => <label className="flex items-center gap-2 text-xs text-slate-500">{label}<input type="date" className="input w-auto px-2 py-1.5 text-xs" value={dates[key] ?? ''} onChange={(e) => { const { [key]: _old, ...rest } = dates; setParams({ ...rest, ...(e.target.value && { [key]: e.target.value }) }) }} /></label>
  const download = async () => {
    const { data: text, error: problem } = await getFile(dates)
    if (problem) return toast(problemText(problem), 'error')
    saveCsv(text, `apepola-statement${dates.from ? `-${dates.from}` : ''}${dates.to ? `-${dates.to}` : ''}.csv`)
  }
  return (
    <Panel title="Every rupee" action={<div className="flex flex-wrap items-center gap-3">{day('from', 'From')}{day('to', 'To')}<button disabled={file.isLoading} title={dates.from ? undefined : 'Without a first day, the file has 30 days'} className="btn-outline px-3 py-1.5 text-xs" onClick={download}><Download size={14} /> Excel file</button></div>}>
      {error && <p role="alert" className="px-5 py-4 text-sm text-rose-700">{problemText(error)}</p>}
      {data && !error && (data.items.length ? (
        <ul className={`divide-y divide-slate-100 ${currentData ? '' : 'opacity-60'}`} aria-busy={!currentData}>
          {data.items.map((t) => (
            <li key={t.id} data-line={t.type} className="flex items-center justify-between gap-4 px-5 py-3 text-sm">
              <div className="min-w-0"><b>{lineName(t.type)}</b><div className="text-xs text-slate-500">{fmtDate(t.createdAt)} · {t.reference}{t.state === 'pending' && (new Date(t.availableFrom) > new Date() ? ` · Ready after ${fmtDate(t.availableFrom)}` : ' · Still being checked')}</div></div>
              <div className={`shrink-0 font-bold ${Number(t.amount) < 0 ? 'text-rose-600' : 'text-brand-700'}`}>{Number(t.amount) < 0 ? `− ${rs(-t.amount)}` : `+ ${rs(t.amount)}`}</div>
            </li>
          ))}
        </ul>
      ) : <p className="px-5 py-4 text-sm text-slate-600">{dates.from || dates.to ? 'Nothing on these days.' : 'When an order is delivered, you see here what you earned.'}</p>)}
      {data && !error && <div className="px-5 pb-5"><Pages list={data} /></div>}
    </Panel>
  )
}

function Earnings() {
  const { data: b, error, refetch } = useBalanceQuery(undefined, { ...NEWS, pollingInterval: 60_000 })
  const { data: shop } = useSellerApplicationQuery(undefined, { ...NEWS, pollingInterval: 60_000 })
  const [open, setOpen] = useState(null) // 'payout' or 'bank'
  if (!b || !shop) return error ? <EmptyState emoji="🌧️" title="We can’t show this now" text={problemText(error)} action={<button className="btn-primary" onClick={refetch}>Try again</button>} /> : <Wait />
  const account = shop.bankAccounts.find((a) => a.isActive)
  const enough = Number(b.available) >= Number(b.smallestPayout)
  const why = Number(b.available) < 0 ? 'A customer got money back after your payout. Your next sales fill this up.' : !enough ? `You can ask from ${rs(b.smallestPayout)}.` : !account && (shop.bankAccounts[0]?.status === 'pending' ? 'You can ask after we approve your bank account.' : 'First add your bank account below.')
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold">Earnings & payouts</h1>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="card bg-gradient-to-br from-brand-600 to-brand-800 p-5 text-white">
          <div className="text-sm text-brand-100">You can take now</div>
          <div data-available className="mt-1 text-3xl font-extrabold">{rs(b.available)}</div>
          <button disabled={!enough || !account} onClick={() => setOpen('payout')} className="btn-sun mt-4">Ask for a payout</button>
          {why && <p className="mt-2 text-xs text-brand-100">{why}</p>}
        </div>
        <StatCard icon={Clock} label="Waiting" value={rs(b.pending)} tone="sun" hint="Until the return time is over" />
        <StatCard icon={Send} label="On the way to your bank" value={rs(b.onTheWay)} tone="sky" />
        <StatCard icon={Wallet} label="Paid to you so far" value={rs(b.paidOut)} />
      </div>
      <Payouts />
      <BankPanel accounts={shop.bankAccounts} onChange={() => setOpen('bank')} />
      <Statement />
      {open === 'payout' && account && <PayoutModal balance={b} account={account} onClose={() => setOpen(null)} />}
      {open === 'bank' && <BankModal first={!shop.bankAccounts.length} onClose={() => setOpen(null)} />}
    </div>
  )
}

export function SellerEarnings() {
  return <ShopGate path="/seller/settlements" text="Log in to see the money of your shop."><Earnings /></ShopGate>
}

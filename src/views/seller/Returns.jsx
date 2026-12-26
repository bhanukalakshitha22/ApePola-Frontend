'use client'
import { useRef, useState } from 'react'
import { FilePicker } from '@/components/FilePicker'
import { Tabs } from '@/components/finance'
import { Chip, NEWS, Wait } from '@/components/order'
import { Pages } from '@/components/Pages'
import { answerBody, Choice, emptyAnswer, RefundFields, ReturnFacts } from '@/components/returns'
import { ShopGate } from '@/components/ShopGate'
import { EmptyState, Modal } from '@/components/ui'
import { fmtDate, useApp } from '@/context/AppContext'
import { REASONS, returnLook } from '@/lib/returns'
import { useSearchParams } from '@/lib/router'
import { pick } from '@/lib/site'
import { problemText, useMoveShopReturnMutation, useShopReturnQuery, useShopReturnsQuery } from '@/store/api'

const TABS = [['seller', 'To do'], ['customer', 'Waiting for the customer'], ['support', 'ApePola decides'], ['nobody', 'Closed']]
const problemOf = (error) => (error.data?.code === 'STATUS' ? 'This return has just changed. Please look at it again.' : problemText(error))

/** Refund, replace or refuse, within 2 days (RET-02). */
function Answer({ r, busy, go }) {
  const [f, setF] = useState(() => emptyAnswer(r))
  const [problem, setProblem] = useState('')
  const set = (patch) => { setProblem(''); setF((x) => ({ ...x, ...patch })) }
  const canSendBack = r.reason !== 'missing'
  const part = f.decision === 'refund' && Number(f.amount) < Number(r.most.products)
  const other = f.fault === 'courier' || f.fault === 'customer'
  const submit = (e) => {
    e.preventDefault()
    if (f.decision === 'refuse' && other && !f.files.length) return setProblem('Add a photo or a document as proof.')
    const body = answerBody(r, f.decision === 'refuse' ? f : { ...f, fault: '' })
    go('answer', { ...body, files: f.decision === 'refuse' ? f.files.map((x) => x.file) : [] }, f.decision === 'refuse' ? 'Sent. ApePola decides now.' : 'We told the customer')
  }
  return (
    <form onSubmit={submit} className="space-y-4">
      <p className="text-sm">Please answer before <b>{fmtDate(r.answerBy, true)}</b>. After that, ApePola decides.</p>
      <Choice name="decision" label="Your answer" value={f.decision} onChange={(decision) => set({ decision })} options={[['refund', 'Give money back', 'From your balance'], ['replace', 'Send a new product', 'You pay the delivery'], ['refuse', 'I don’t agree', 'ApePola decides']]} />
      {f.decision === 'refund' && <RefundFields r={r} f={f} set={set} canSendBack={canSendBack} />}
      {part && <p className="rounded-xl bg-sun-50 p-3 text-sm">This is only a part of the money, so the customer must agree first.</p>}
      {f.decision === 'refund' && <p className="text-xs text-slate-500">You also get back the commission for this part of the sale.</p>}
      {f.decision === 'replace' && canSendBack && <label className="flex items-start gap-2 text-sm"><input type="checkbox" className="mt-1 accent-brand-600" checked={f.sendBack} onChange={(e) => set({ sendBack: e.target.checked })} />The customer must give the first product back before I send the new one</label>}
      {f.decision === 'refuse' && <>
        <Choice name="fault" label="Why don’t you agree?" value={f.fault} onChange={(fault) => set({ fault })} options={[['seller', 'The product was fine'], ...(r.parcel.method === 'courier' ? [['courier', 'The courier caused it', 'Needs a proof']] : []), ['customer', 'The customer caused it', 'Needs a proof']]} />
        <FilePicker pdf label={other ? 'Your proof' : 'Photos or files (if you have them)'} hint="Up to 5 photos or PDF files. The customer can see them too." value={f.files} onChange={(files) => set({ files })} />
      </>}
      {f.decision && <label className="block"><span className="label">{f.decision === 'refuse' ? 'Explain it. The customer and ApePola read this.' : 'A message for the customer (if you want)'}</span><textarea required={f.decision === 'refuse'} rows={3} maxLength={1000} className="input" value={f.text} onChange={(e) => set({ text: e.target.value })} /></label>}
      {problem && <p role="alert" className="text-sm text-rose-700">{problem}</p>}
      <button disabled={busy} className="btn-primary w-full">{busy ? 'Sending…' : 'Send my answer'}</button>
    </form>
  )
}

function Received({ r, busy, go }) {
  const got = (canBeSold) => go('received', { canBeSold }, canBeSold ? 'Saved. Your stock is higher again.' : 'Saved')
  return (
    <div className="space-y-3">
      <h3 className="font-bold">Is the product back?</h3>
      <p className="text-sm text-slate-600">Press a button only when you have it. {r.outcome === 'refund' ? 'The customer then gets the money.' : 'Then you send the new product.'}</p>
      <div className="grid gap-2 sm:grid-cols-2"><button disabled={busy} className="btn-primary" onClick={() => got(true)}>Yes, I can sell it again</button><button disabled={busy} className="btn-outline" onClick={() => got(false)}>Yes, but I can’t sell it</button></div>
    </div>
  )
}
function Replacement({ busy, go }) {
  const [number, setNumber] = useState('')
  return (
    <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); go('replacement-sent', { trackingNumber: number.trim() || undefined }, 'We told the customer') }}>
      <h3 className="font-bold">Send the new product</h3>
      <p className="text-sm text-slate-600">Your stock does not change by itself. Please take the new product off in “Inventory”.</p>
      <label className="block"><span className="label">Tracking number (if a courier brings it)</span><input maxLength={60} autoComplete="off" className="input" value={number} onChange={(e) => setNumber(e.target.value)} /></label>
      <button disabled={busy} className="btn-primary w-full">I sent it</button>
    </form>
  )
}
/** What the shop can do now. The backend has the same rules, and its answer counts. */
function Work({ r, busy, go }) {
  if (r.waitingFor === 'seller') return r.status === 'requested' ? <Answer r={r} busy={busy} go={go} /> : <Replacement busy={busy} go={go} />
  if (r.waitingFor === 'customer' && r.status === 'approved' && r.sendBack && !r.needsAgreement && !r.replacementSentAt) return <Received r={r} busy={busy} go={go} />
  const text = { support: 'ApePola looks at this case and decides. We send you a message.', customer: r.needsAgreement ? 'We wait for the customer’s answer to your offer.' : 'We wait until the customer has the new product. After 7 days without a problem, it is closed.' }[r.waitingFor]
  return text ? <p className="rounded-xl bg-sky-50 p-4 text-sm text-sky-900">{text}</p> : null
}

function ReturnModal({ row, onClose }) {
  const { toast } = useApp()
  const { data } = useShopReturnQuery(row.id, NEWS)
  const [move, { isLoading, error }] = useMoveShopReturnMutation()
  const sent = useRef(false)
  const r = data ?? row
  const go = async (step, body, done) => {
    if (sent.current) return
    sent.current = true
    const x = await move({ id: r.id, step, ...body })
    sent.current = false
    if (!x.error) toast(done)
  }
  return (
    <Modal open wide onClose={onClose} title={`Return ${r.number}`}>
      <div className="grid gap-6 md:grid-cols-2">
        <ReturnFacts r={r} who="seller" />
        <div className="space-y-3"><Work key={`${r.status}${r.waitingFor}`} r={r} busy={isLoading} go={go} />{error && <p role="alert" className="text-sm text-rose-700">{problemOf(error)}</p>}</div>
      </div>
    </Modal>
  )
}

function Returns() {
  const { lang } = useApp()
  const [params, setParams] = useSearchParams()
  const tab = TABS.some(([x]) => x === params.get('show')) ? params.get('show') : 'seller'
  const page = Math.max(1, Number(params.get('page')) || 1)
  const [row, setRow] = useState(null)
  const { data, currentData, error, refetch } = useShopReturnsQuery({ waitingFor: tab, page, size: 20 }, { ...NEWS, pollingInterval: 30_000 })
  if (!data) return error ? <EmptyState emoji="🌧️" title="We can’t show this now" text={problemText(error)} action={<button className="btn-primary" onClick={refetch}>Try again</button>} /> : <Wait />
  return (
    <div className="space-y-5">
      <div><h1 className="text-2xl font-extrabold">Returns</h1><p className="text-sm text-slate-600">While a return is open, the money for that parcel waits.</p></div>
      <Tabs label="Show returns" tabs={TABS} value={tab} counts={data.counts} onChange={(x) => setParams(x === 'seller' ? {} : { show: x })} />
      <div className={currentData ? '' : 'opacity-60'} aria-busy={!currentData}>
        {data.items.length ? (
          <ul className="card divide-y divide-slate-100">
            {data.items.map((r) => (
              <li key={r.id} data-return={r.number} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-4">
                <div className="min-w-0 flex-1 basis-48"><div className="break-words font-semibold">{pick(r.item.name, lang)} × {r.quantity}</div><div className="break-words text-xs text-slate-500">{r.number} · {r.parcel.number} · {REASONS[r.reason]}{r.status === 'requested' && r.waitingFor === 'seller' && <> · <b className="text-rose-600">Answer before {fmtDate(r.answerBy, true)}</b></>}</div></div>
                <Chip look={returnLook(r, 'seller')} />
                <button className={`${tab === 'seller' ? 'btn-primary' : 'btn-outline'} px-3 py-1.5 text-xs`} onClick={() => setRow(r)}>Open</button>
              </li>
            ))}
          </ul>
        ) : <EmptyState emoji="🌿" title={tab === 'seller' ? 'Nothing to do' : 'No returns here'} />}
      </div>
      <Pages list={data} />
      {row && <ReturnModal row={row} onClose={() => setRow(null)} />}
    </div>
  )
}
export function SellerReturns() {
  return <ShopGate path="/seller/returns" text="Log in to see the returns of your shop."><Returns /></ShopGate>
}

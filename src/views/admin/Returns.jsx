'use client'
import { useRef, useState } from 'react'
import { Search } from 'lucide-react'
import { Fact, StaffGate, Tabs } from '@/components/finance'
import { Chip, NEWS, Wait } from '@/components/order'
import { Pages } from '@/components/Pages'
import { answerBody, Choice, emptyAnswer, RefundFields, ReturnFacts } from '@/components/returns'
import { EmptyState, Modal } from '@/components/ui'
import { fmtDate, useApp } from '@/context/AppContext'
import { rs } from '@/lib/product'
import { claimLook, REASONS, returnLook } from '@/lib/returns'
import { useSearchParams } from '@/lib/router'
import { pick } from '@/lib/site'
import { problemText, useDecideReturnMutation, useStaffReturnQuery, useStaffReturnsQuery } from '@/store/api'

const TABS = [['support', 'To decide'], ['seller', 'Waiting for the shop'], ['customer', 'Waiting for the customer'], ['nobody', 'Closed']]

/** The seller is responsible, unless the seller proved something else (D5, RET-08). */
function Decide({ r, busy, go }) {
  const back = r.status === 'item_received'
  const proof = r.files.some((f) => f.from === 'seller')
  const [f, setF] = useState(() => ({ ...emptyAnswer(r), fault: 'seller' }))
  const set = (patch) => setF((x) => ({ ...x, ...patch }))
  const courier = f.decision === 'refund' && f.fault === 'courier'
  const canSendBack = r.reason !== 'missing' && !back && !courier
  const submit = (e) => {
    e.preventDefault()
    if (!f.text.trim()) return
    go(answerBody(r, { ...f, sendBack: canSendBack && f.sendBack, fault: f.decision === 'refuse' ? '' : f.decision === 'replace' ? 'seller' : f.fault }))
  }
  return (
    <form onSubmit={submit} className="space-y-4">
      <Choice name="decision" label="Your decision" value={f.decision} onChange={(decision) => set({ decision })} options={[['refund', 'Money back'], ['replace', 'New product'], ...(back ? [] : [['refuse', 'No return', 'The shop keeps the money']])]} />
      {f.decision === 'refund' && r.parcel.method === 'courier' && <Choice name="fault" label="Who pays?" value={f.fault} onChange={(fault) => set({ fault })} options={[['seller', 'The shop'], ...(proof ? [['courier', 'ApePola', 'The shop proved that the courier did it']] : [])]} />}
      {f.decision === 'refund' && r.parcel.method === 'courier' && !proof && <p className="text-xs text-slate-500">ApePola pays only when the shop sent a proof against the courier.</p>}
      {f.decision === 'refund' && <RefundFields r={r} f={f} set={set} canSendBack={canSendBack} />}
      {courier && <p className="rounded-xl bg-sun-50 p-3 text-sm">The shop keeps its money. Finance gets a claim against the courier.</p>}
      {f.decision === 'replace' && canSendBack && <label className="flex items-start gap-2 text-sm"><input type="checkbox" className="mt-1 accent-brand-600" checked={f.sendBack} onChange={(e) => set({ sendBack: e.target.checked })} />The customer must give the first product back before</label>}
      <label className="block"><span className="label">Why? The customer and the shop read this.</span><textarea required rows={3} maxLength={1000} className="input" value={f.text} onChange={(e) => set({ text: e.target.value })} /></label>
      <button disabled={busy} className="btn-primary w-full">{busy ? 'One moment…' : 'Save the decision'}</button>
      <p className="text-xs text-slate-500">You can’t change a decision later.</p>
    </form>
  )
}
const Person = ({ label, p }) => <Fact label={label}>{p.name}<br /><span className="font-normal">{p.phone ? <a className="text-brand-700" href={`tel:+${p.phone}`}>+{p.phone}</a> : p.email}</span></Fact>

function ReturnModal({ row, onClose }) {
  const { toast } = useApp()
  const { data: r, error: broken } = useStaffReturnQuery(row.id, NEWS)
  const [decide, { isLoading, error }] = useDecideReturnMutation()
  const sent = useRef(false)
  const go = async (body) => {
    if (sent.current) return
    sent.current = true
    const x = await decide({ id: row.id, ...body })
    sent.current = false
    if (!x.error) toast('Saved. We told the customer and the shop.')
  }
  return (
    <Modal open wide onClose={onClose} title={`Return ${row.number}`}>
      {!r ? (broken ? <p role="alert" className="text-rose-700">{problemText(broken)}</p> : <Wait />) : (
        <div className="grid gap-6 md:grid-cols-2">
          <ReturnFacts r={r} who="staff" />
          <div className="space-y-4 text-sm">
            <dl className="divide-y divide-slate-100"><Person label="Customer" p={r.people.customer} /><Person label="Seller" p={r.people.seller} />{r.claim && <Fact label="Courier claim">{rs(r.claim.claimedAmount)} <Chip look={claimLook(r.claim.status)} /></Fact>}</dl>
            {r.waitingFor === 'support' ? <Decide r={r} busy={isLoading} go={go} /> : !r.closedAt && <p className="rounded-xl bg-sky-50 p-4 text-sky-900">{r.waitingFor === 'seller' ? 'The shop must act now.' : 'The customer must act now.'} You can decide only when they don’t agree, or when an answer is late.</p>}
            {error && <p role="alert" className="text-rose-700">{error.data?.code === 'STATUS' ? 'This return has just changed. Please look at it again.' : problemText(error)}</p>}
          </div>
        </div>
      )}
    </Modal>
  )
}

function Returns() {
  const { lang } = useApp()
  const [params, setParams] = useSearchParams()
  const q = params.get('q') ?? ''
  const tab = TABS.some(([x]) => x === params.get('show')) ? params.get('show') : 'support'
  const page = Math.max(1, Number(params.get('page')) || 1)
  const [row, setRow] = useState(null)
  const { data, currentData, error, refetch } = useStaffReturnsQuery({ ...(q ? { q } : { waitingFor: tab }), page, size: 20 }, { ...NEWS, pollingInterval: 30_000 })
  if (!data) return error ? <EmptyState emoji="🌧️" title="We can’t show this now" text={problemText(error)} action={<button className="btn-primary" onClick={refetch}>Try again</button>} /> : <Wait />
  const search = (e) => { e.preventDefault(); const x = new FormData(e.target).get('q').trim(); setParams(x ? { q: x } : {}) }
  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-extrabold">Returns</h1>
      <form key={q} onSubmit={search} className="flex max-w-md gap-2"><input name="q" defaultValue={q} maxLength={30} className="input" aria-label="Return or parcel number" placeholder="Return or parcel number" /><button className="btn-outline" aria-label="Search"><Search size={16} /></button></form>
      <Tabs label="Show returns" tabs={TABS} value={q ? '' : tab} counts={data.counts} onChange={(x) => setParams(x === 'support' ? {} : { show: x })} />
      <div className={currentData ? '' : 'opacity-60'} aria-busy={!currentData}>
        {data.items.length ? (
          <ul className="card divide-y divide-slate-100">
            {data.items.map((r) => (
              <li key={r.id} data-return={r.number} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-4">
                <div className="min-w-0 flex-1 basis-48"><div className="break-words font-semibold">{pick(r.item.name, lang)} × {r.quantity} · {r.shop.name}</div><div className="break-words text-xs text-slate-500">{r.number} · {r.parcel.number} · {REASONS[r.reason]} · {fmtDate(r.createdAt, true)}</div></div>
                <Chip look={returnLook(r, 'staff')} />
                <button className={`${r.waitingFor === 'support' ? 'btn-primary' : 'btn-outline'} px-3 py-1.5 text-xs`} onClick={() => setRow(r)}>Open</button>
              </li>
            ))}
          </ul>
        ) : <EmptyState emoji="⚖️" title={q ? 'Nothing found' : tab === 'support' ? 'Nothing to decide' : 'No returns here'} text={q ? 'Write the whole number.' : ''} />}
      </div>
      <Pages list={data} />
      {row && <ReturnModal row={row} onClose={() => setRow(null)} />}
    </div>
  )
}
export function AdminReturns() {
  return <StaffGate role={['support', 'admin']} path="/admin/returns"><Returns /></StaffGate>
}

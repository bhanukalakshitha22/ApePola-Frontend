'use client'
// Buying requests: what others need, and what we need (B2B-18 to B2B-24).
import { useState } from 'react'
import { BellRing, Check, Megaphone, MessageSquare, Minus, Plus, X } from 'lucide-react'
import { NotHere, Problem, Tabs, Title } from '@/components/finance'
import { Chip, NEWS } from '@/components/order'
import { Pages } from '@/components/Pages'
import { useSite } from '@/components/SiteData'
import { EmptyState, Modal } from '@/components/ui'
import { BizLogo, BizName, BusinessGate, DistrictSelect, PlanNeeded, useOnce } from '@/components/wholesale'
import { RequestFacts } from '@/components/wholesaleCards'
import { fmtDate, useApp } from '@/context/AppContext'
import { dayIn } from '@/lib/customOrders'
import { Link, useNavigate, useSearchParams } from '@/lib/router'
import { pick } from '@/lib/site'
import { amount, FREQUENCY, headline, numberOrNothing, orNothing, requestLook, UNITS } from '@/lib/wholesale'
import { problemText, useSellerApplicationQuery } from '@/store/api'
import { useB2bProfileQuery, useChatAboutRequestMutation, useCloseRequestMutation, useOpportunitiesQuery, usePublishRequestMutation, useRequestsQuery, useSkipRequestMutation } from '@/store/wholesale'

const TABS = [['others', 'What others need'], ['mine', 'What we need']]
const useCategory = () => { const { lang } = useApp(); const site = useSite(); return (id) => pick(site.categories.find((c) => c.id === id)?.name, lang) }

const Sign = ({ ok, children }) => <li className={`flex items-center gap-1.5 ${ok ? 'text-brand-700' : 'text-slate-500'}`}>{ok ? <Check size={14} /> : <Minus size={14} />} {children}</li>
function Opportunity({ r }) {
  const { toast } = useApp()
  const navigate = useNavigate()
  const once = useOnce()
  const category = useCategory()
  const [chat, chatting] = useChatAboutRequestMutation()
  const [skip, skipping] = useSkipRequestMutation()
  const m = r.match
  const talk = once(async () => {
    if (r.conversationId) return navigate(`/seller/b2b/messages/${r.conversationId}`)
    const { data } = await chat({ id: r.id })
    if (data) navigate(`/seller/b2b/messages/${data.conversationId}`)
  })
  const drop = once(async () => { const { error } = await skip(r.id); toast(error ? problemText(error) : 'We don’t show it to you again', error ? 'error' : undefined) })
  return (
    <article data-request={r.item} className={`card p-5 ${m.good ? 'ring-2 ring-brand-300' : ''}`}>
      <div className="flex flex-wrap items-start gap-3"><BizLogo biz={r.buyer} />
        <div className="min-w-0 flex-1 basis-52"><h2 className="break-words font-bold">{headline(r)}</h2><div className="flex flex-wrap items-center gap-x-2 text-sm"><BizName biz={r.buyer} /><span className="text-xs text-slate-500">{fmtDate(r.createdAt)} · {category(r.categoryId)}</span></div></div>
        <span className={`chip ${m.good ? 'bg-sun-400 text-brand-950' : 'bg-slate-100 text-slate-600'}`}>{m.good ? 'Good match' : 'Possible match'}</span></div>
      <RequestFacts request={r} />
      <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-xs"><Sign ok={!!m.sells}>{m.sells ? `You sell ${m.sells}` : 'We did not find this in your products'}</Sign>{m.capacity !== null && <Sign ok={m.enough}>You can make {amount(m.capacity, r.unit)} a month{m.enough ? '' : ', but they need more'}</Sign>}<Sign ok>{m.near ? 'In your district' : 'You deliver to this district'}</Sign></ul>
      <Problem error={chatting.error} />
      <div className="mt-4 flex flex-wrap justify-end gap-2">{!r.conversationId && <button type="button" disabled={skipping.isLoading} className="btn-ghost" onClick={drop}>Not interested</button>}<button type="button" disabled={chatting.isLoading} className={r.conversationId ? 'btn-outline' : 'btn-primary'} onClick={talk}><MessageSquare size={16} /> {r.conversationId ? 'Open the chat' : 'Chat with the buyer'}</button></div>
    </article>
  )
}
function Others({ page }) {
  const active = useB2bProfileQuery().data.isActive
  const { data, currentData, error, refetch } = useOpportunitiesQuery({ page, size: 20 }, { ...NEWS, skip: !active })
  if (!active) return <PlanNeeded />
  if (!data) return <NotHere error={error} retry={refetch} />
  if (!data.items.length) return <EmptyState emoji="📣" title="Nothing for you now" text="We tell you when a business needs something that you sell. Add your products and wholesale offers, so we can find more for you." action={<Link to="/seller/b2b/offers" className="btn-outline">My wholesale offers</Link>} />
  return <div className={`space-y-4 ${currentData ? '' : 'opacity-60'}`}>{data.items.map((r) => <Opportunity key={r.id} r={r} />)}<Pages list={data} /></div>
}

function Publish({ onClose, onDone }) {
  const { lang, toast } = useApp()
  const site = useSite()
  const once = useOnce()
  const { data: app } = useSellerApplicationQuery()
  const [publish, { isLoading, error }] = usePublishRequestMutation()
  const [f, setF] = useState({ item: '', categoryId: '', quantity: '', unit: 'kg', frequency: 'weekly', districtId: null, closesOn: dayIn(14), targetPrice: '', details: '' })
  const set = (key) => (e) => setF({ ...f, [key]: e.target.value })
  const district = f.districtId ?? app?.districtId ?? ''
  const submit = once(async () => {
    const { error: no } = await publish({ item: f.item.trim(), categoryId: f.categoryId, quantity: Number(f.quantity), unit: f.unit, frequency: f.frequency, districtId: Number(district), closesOn: f.closesOn, targetPrice: numberOrNothing(f.targetPrice), details: orNothing(f.details) })
    if (no) return
    toast('It is published. We tell the suppliers who fit.')
    onDone()
  })
  return (
    <Modal open onClose={onClose} title="What do you need?" wide>
      <form className="grid gap-4 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); submit() }}>
        <label><span className="label">Product or service</span><input required autoFocus pattern=".*\S.*" maxLength={120} className="input" placeholder="e.g. Tomatoes" value={f.item} onChange={set('item')} /></label>
        <label><span className="label">Category</span><select required className="input" value={f.categoryId} onChange={set('categoryId')}><option value="">Choose</option>{site.categories.map((c) => <option key={c.id} value={c.id}>{pick(c.name, lang)}</option>)}</select></label>
        <div className="grid grid-cols-2 gap-2"><label><span className="label">Quantity</span><input required type="number" min="0.001" max="100000000" step="0.001" className="input" value={f.quantity} onChange={set('quantity')} /></label><label><span className="label">Unit</span><select className="input" value={f.unit} onChange={set('unit')}>{UNITS.map((u) => <option key={u}>{u}</option>)}</select></label></div>
        <label><span className="label">How often?</span><select className="input" value={f.frequency} onChange={set('frequency')}>{Object.entries(FREQUENCY).map(([x, name]) => <option key={x} value={x}>{name}</option>)}</select></label>
        <DistrictSelect required label="Deliver to (district)" value={district} onChange={set('districtId')} />
        <label><span className="label">Open until</span><input required type="date" min={dayIn(0)} max={dayIn(180)} className="input" value={f.closesOn} onChange={set('closesOn')} /></label>
        <label><span className="label">Price you want for one, Rs. (optional)</span><input type="number" min="0.01" max="10000000" step="0.01" className="input" value={f.targetPrice} onChange={set('targetPrice')} /></label>
        <label className="sm:col-span-2"><span className="label">Details (optional)</span><textarea rows={2} maxLength={2000} className="input" placeholder="Quality, size, delivery days…" value={f.details} onChange={set('details')} /></label>
        <p className="text-xs text-slate-500 sm:col-span-2">Suppliers with the Business plan in this category see it with the name of your business. The best ones get a message from us.</p>
        <div className="sm:col-span-2"><Problem error={error} /></div>
        <div className="flex justify-end gap-2 sm:col-span-2"><button type="button" className="btn-ghost" onClick={onClose}>Cancel</button><button disabled={isLoading} className="btn-primary"><Megaphone size={16} /> {isLoading ? 'Sending…' : 'Publish'}</button></div>
      </form>
    </Modal>
  )
}
function MyRequest({ r }) {
  const { toast } = useApp()
  const once = useOnce()
  const category = useCategory()
  const [close, { isLoading }] = useCloseRequestMutation()
  const end = once(async () => { const { error } = await close(r.id); toast(error ? problemText(error) : 'Closed. Chats that started continue.', error ? 'error' : undefined) })
  return (
    <article data-request={r.item} className="card p-5">
      <div className="flex flex-wrap items-start justify-between gap-3"><div className="min-w-0"><h2 className="break-words font-bold">{r.item}</h2><p className="text-xs text-slate-500">{r.number} · {fmtDate(r.createdAt)} · {category(r.categoryId)}</p></div><Chip look={requestLook(r.status)} /></div>
      <RequestFacts request={r} />
      <p className="mt-3 flex items-start gap-2 text-sm text-slate-600"><BellRing size={16} className="mt-0.5 shrink-0 text-brand-600" /> {r.suppliersTold === null ? 'We are looking for suppliers now.' : r.suppliersTold ? `We told ${r.suppliersTold} supplier${r.suppliersTold === 1 ? '' : 's'} who can make this.` : 'We did not find a good match yet. Suppliers in this category can still see it.'}</p>
      <div className="mt-4 flex flex-wrap gap-2">{r.chats.map((c) => <Link key={c.conversationId} to={`/seller/b2b/messages/${c.conversationId}`} className="btn-primary"><MessageSquare size={16} /> {c.business.name}</Link>)}{r.status === 'open' && <button type="button" disabled={isLoading} className="btn-ghost ml-auto" onClick={end}><X size={16} /> Close it</button>}</div>
    </article>
  )
}
function Mine({ page, onNew }) {
  const { data, currentData, error, refetch } = useRequestsQuery({ page, size: 20 }, { ...NEWS, pollingInterval: 60_000 })
  if (!data) return <NotHere error={error} retry={refetch} />
  if (!data.items.length) return <EmptyState emoji="📝" title="You did not ask for anything yet" text="Tell suppliers what you need. We tell the ones who can make it." action={onNew && <button type="button" className="btn-primary" onClick={onNew}><Plus size={16} /> Publish what you need</button>} />
  return <div className={`space-y-4 ${currentData ? '' : 'opacity-60'}`}>{data.items.map((r) => <MyRequest key={r.id} r={r} />)}<Pages list={data} /></div>
}
function Both() {
  const active = useB2bProfileQuery().data.isActive
  const [params, setParams] = useSearchParams()
  const [publishing, setPublishing] = useState(false)
  const { data: app } = useSellerApplicationQuery()
  const sells = !app || !!app.shop // a business that only buys has nothing to offer to others
  const tab = !sells || params.get('show') === 'mine' ? 'mine' : 'others'
  const page = Math.max(1, Number(params.get('page')) || 1)
  const start = active ? () => setPublishing(true) : undefined
  return (
    <div className="space-y-5">
      <Title title="Buying requests" text="Businesses write what they need, and suppliers answer.">{start && <button type="button" className="btn-primary" onClick={start}><Plus size={16} /> Publish what you need</button>}</Title>
      {sells && <Tabs label="Show requests" tabs={TABS} value={tab} onChange={(x) => setParams(x === 'mine' ? { show: x } : {})} />}
      {tab === 'mine' ? <Mine page={page} onNew={start} /> : <Others page={page} />}
      {publishing && <Publish onClose={() => setPublishing(false)} onDone={() => { setPublishing(false); setParams({ show: 'mine' }) }} />}
    </div>
  )
}
export const BuyingRequests = () => <BusinessGate path="/seller/b2b/opportunities"><Both /></BusinessGate>

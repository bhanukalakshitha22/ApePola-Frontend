'use client'
// B2B: buying requirements from other businesses that this supplier can meet, and the ones this business published.
import { useMemo, useState } from 'react'
import { BellRing, CalendarClock, Check, MapPin, Megaphone, MessageSquare, Minus, Package, Plus, Repeat, X } from 'lucide-react'
import { Link, useNavigate } from '@/lib/router'
import { fmtDate, money } from '@/context/AppContext'
import { useB2B } from '@/context/B2BContext'
import { businessById } from '@/data/b2b'
import { categories, categoryById } from '@/data/catalog'
import { DISTRICTS, FREQUENCY, UNITS, headline, isOpen, quantityText } from '@/data/requirements'
import { EmptyState, Modal, StatusChip } from '@/components/ui'
import { VerificationBadge } from '@/components/verification'
import { BizAvatar, PlanBadge, UpgradeGate } from '@/views/b2b/B2B'

export function Opportunities() {
  const { meEligible, opportunities, myRequirements } = useB2B()
  const [tab, setTab] = useState('for-me')
  const [posting, setPosting] = useState(false)
  if (!meEligible) return <UpgradeGate />

  return (
    <div className="space-y-5">
      <div className="card flex flex-wrap items-center gap-4 p-6">
        <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-brand-50 text-brand-700"><Megaphone /></span>
        <div className="min-w-60 flex-1">
          <h2 className="text-xl font-extrabold text-slate-900">Business opportunities</h2>
          <p className="mt-1 text-sm text-slate-500">See what other businesses want to buy, or publish what you need. Only Business members can see this.</p>
        </div>
        <button className="btn-primary" onClick={() => setPosting(true)}><Plus size={16} /> Publish what I need</button>
      </div>
      <div className="flex flex-wrap gap-2">
        {[['for-me', `For me to supply (${opportunities.length})`], ['mine', `What I need (${myRequirements.length})`]].map(([k, l]) => <button key={k} aria-pressed={tab === k} onClick={() => setTab(k)} className={`chip px-4 py-2 text-sm ${tab === k ? 'bg-brand-600 text-white' : 'bg-white text-slate-600 ring-1 ring-slate-200'}`}>{l}</button>)}
      </div>
      {tab === 'for-me' ? <ForMe /> : <Mine />}
      {posting && <PublishModal onClose={() => setPosting(false)} onDone={() => { setPosting(false); setTab('mine') }} />}
    </div>
  )
}

function Facts({ r }) {
  const items = [[Package, 'Quantity', quantityText(r)], [Repeat, 'How often', r.frequency], [MapPin, 'Deliver to', r.district], [CalendarClock, 'Open until', fmtDate(r.closes)]]
  return (
    <>
      <dl className="mt-4 grid grid-cols-2 gap-3 text-sm lg:grid-cols-4">
        {items.map(([Icon, k, v]) => <div key={k} className="rounded-xl bg-slate-50 p-3"><dt className="flex items-center gap-1 text-xs text-slate-500"><Icon size={13} /> {k}</dt><dd className="mt-0.5 font-bold text-slate-800">{v}</dd></div>)}
      </dl>
      {(r.details || r.targetPrice) && <p className="mt-3 text-sm text-slate-600">{r.details} {r.targetPrice ? <b>Target price: {money(r.targetPrice)} / {r.unit}.</b> : null}</p>}
    </>
  )
}

function ForMe() {
  const { opportunities, openOpportunity, dismissOpportunity } = useB2B()
  const navigate = useNavigate()
  if (!opportunities.length) return <EmptyState emoji="📣" title="No opportunities right now" text="We will notify you when a business needs something you sell." />
  const chat = (r) => { const id = openOpportunity(r.id); if (id) navigate(`/seller/b2b/messages/${id}`) }
  return (
    <div className="space-y-4">
      {opportunities.map(({ r, match, conversation }) => {
        const buyer = businessById(r.buyer)
        return (
          <article key={r.id} className={`card p-5 ${match.strong ? 'ring-2 ring-brand-200' : ''}`}>
            <div className="flex flex-wrap items-start gap-3">
              <BizAvatar biz={buyer} />
              <div className="min-w-52 flex-1">
                <div className="text-xs text-slate-500">{fmtDate(r.created)} · {categoryById(r.category)?.name}</div>
                <h3 className="font-bold text-slate-900">{headline(r)}</h3>
                <div className="mt-1.5 flex flex-wrap items-center gap-2 text-sm"><Link to={`/seller/b2b/${buyer.slug}`} className="font-semibold text-brand-700 hover:underline">{buyer.name}</Link><VerificationBadge id={buyer.id} /><PlanBadge id={buyer.id} /></div>
              </div>
              <span className={`chip ${match.strong ? 'bg-sun-400 text-brand-950' : 'bg-slate-100 text-slate-600'}`}>{match.strong ? 'Good match' : 'Possible match'}</span>
            </div>
            <Facts r={r} />
            <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-1.5 text-xs">
              {match.checks.map(([ok, text]) => <li key={text} className={`flex items-center gap-1.5 ${ok ? 'text-brand-700' : 'text-slate-500'}`}>{ok ? <Check size={14} /> : <Minus size={14} />} {text}</li>)}
            </ul>
            <div className="mt-4 flex flex-wrap justify-end gap-2">
              {!conversation && <button className="btn-ghost" onClick={() => dismissOpportunity(r.id)}>Not interested</button>}
              <button className={conversation ? 'btn-outline' : 'btn-primary'} onClick={() => chat(r)}><MessageSquare size={16} /> {conversation ? 'Open chat' : 'Chat with buyer'}</button>
            </div>
          </article>
        )
      })}
    </div>
  )
}

function Mine() {
  const { myRequirements, conversations, closeRequirement } = useB2B()
  if (!myRequirements.length) return <EmptyState emoji="📝" title="You have not published anything yet" text="Tell suppliers what you need. We will notify the ones who can supply it." />
  return (
    <div className="space-y-4">
      {myRequirements.map((r) => {
        const chats = conversations.filter((c) => c.requirementId === r.id)
        const open = isOpen(r)
        return (
          <article key={r.id} className="card p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div><div className="text-xs text-slate-500">{r.id} · {fmtDate(r.created)} · {categoryById(r.category)?.name}</div><h3 className="font-bold text-slate-900">{r.product}</h3></div>
              <StatusChip status={open ? 'Open' : 'Closed'} />
            </div>
            <Facts r={r} />
            <div className="mt-4 flex items-start gap-2 text-sm text-slate-600"><BellRing size={16} className="mt-0.5 shrink-0 text-brand-600" /> {r.notified.length ? <span>{r.notified.length} supplier{r.notified.length === 1 ? '' : 's'} notified: <b>{r.notified.map((id) => businessById(id).name).join(', ')}</b></span> : 'No supplier matched yet. Suppliers in this category can still see it.'}</div>
            <div className="mt-4 flex flex-wrap items-center gap-2">
              {chats.map((c) => <Link key={c.id} to={`/seller/b2b/messages/${c.id}`} className="btn-primary"><MessageSquare size={16} /> Chat with {businessById(c.with).name}{c.unread > 0 && ` (${c.unread} new)`}</Link>)}
              {open && <button className="btn-ghost ml-auto" onClick={() => closeRequirement(r.id)}><X size={16} /> Close</button>}
            </div>
          </article>
        )
      })}
    </div>
  )
}

const inDays = (n) => new Date(Date.now() + n * 86400000).toISOString().slice(0, 10)

function PublishModal({ onClose, onDone }) {
  const { publishRequirement, suppliersFor } = useB2B()
  const [f, setF] = useState({ product: '', category: '', qty: '', unit: 'kg', frequency: 'Weekly', district: '', targetPrice: '', closes: inDays(14), details: '' })
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }))
  const requirement = useMemo(() => ({ ...f, product: f.product.trim(), details: f.details.trim(), qty: Number(f.qty), targetPrice: Number(f.targetPrice) || null }), [f])
  const complete = requirement.product && f.category && f.district && requirement.qty > 0
  const suppliers = complete ? suppliersFor(requirement) : []
  const field = (label, el) => <label className="block"><span className="label">{label}</span>{el}</label>
  return (
    <Modal open onClose={onClose} title="Publish what you need" wide>
      <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); if (publishRequirement(requirement)) onDone() }}>
        <div className="grid gap-4 sm:grid-cols-2">
          {field('What do you need?', <input required pattern=".*\S.*" maxLength={80} className="input" placeholder="Tomatoes" value={f.product} onChange={set('product')} />)}
          {field('Category', <select required className="input" value={f.category} onChange={set('category')}><option value="">Select a category</option>{categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>)}
          <div className="grid grid-cols-2 gap-3">
            {field('Quantity', <input required type="number" min="1" step="any" className="input" placeholder="100" value={f.qty} onChange={set('qty')} />)}
            {field('Unit', <select className="input" value={f.unit} onChange={set('unit')}>{UNITS.map((u) => <option key={u}>{u}</option>)}</select>)}
          </div>
          {field('How often?', <select className="input" value={f.frequency} onChange={set('frequency')}>{Object.keys(FREQUENCY).map((x) => <option key={x}>{x}</option>)}</select>)}
          {field('Deliver to (district)', <select required className="input" value={f.district} onChange={set('district')}><option value="">Select a district</option>{DISTRICTS.map((d) => <option key={d}>{d}</option>)}</select>)}
          {field('Open until', <input required type="date" min={inDays(0)} className="input" value={f.closes} onChange={set('closes')} />)}
          {field('Target price per unit, Rs. (optional)', <input type="number" min="1" step="any" className="input" value={f.targetPrice} onChange={set('targetPrice')} />)}
        </div>
        {field('Details (optional)', <textarea rows={2} maxLength={500} className="input" placeholder="Quality, size, delivery days…" value={f.details} onChange={set('details')} />)}
        <div role="status" className="flex items-start gap-2 rounded-xl bg-brand-50 p-3 text-sm text-brand-800">
          <BellRing size={16} className="mt-0.5 shrink-0" />
          {!complete ? 'Fill in the form to see how many suppliers we will notify.' : suppliers.length ? `We will notify ${suppliers.length} supplier${suppliers.length === 1 ? '' : 's'} who sell${suppliers.length === 1 ? 's' : ''} this and can supply ${f.district}.` : `No supplier sells this for ${f.district} yet. You can still publish it.`}
        </div>
        <div className="flex justify-end gap-2"><button type="button" className="btn-ghost" onClick={onClose}>Cancel</button><button className="btn-primary"><Megaphone size={16} /> Publish</button></div>
      </form>
    </Modal>
  )
}

'use client'
// Seller: review custom order requests. Send an offer, ask a question, or reject.
import { useState } from 'react'
import { FileText, MessageCircleQuestion, PencilRuler, X } from 'lucide-react'
import { Link } from '@/lib/router'
import { fmtDate, money, useApp } from '@/context/AppContext'
import { useCustomOrders } from '@/context/CustomOrdersContext'
import { ME, PAYMENT_FEE_NOTE, b2cCommission, b2cRate } from '@/data/b2b'
import { dayText } from '@/data/availability'
import { effectivePrice, productById } from '@/data/catalog'
import { REJECT_REASONS, STATUS, inDays, today } from '@/data/customOrders'
import { methodMeta } from '@/data/delivery'
import { EmptyState, Modal, StatusChip, Thumb } from '@/components/ui'
import { Field, OfferCard, RequestFacts, RequestHistory } from '@/components/customOrders'

const TABS = [['todo', 'To answer', ['new', 'expired']], ['waiting', 'Waiting for customer', ['question', 'offer', 'accepted']], ['done', 'Finished', ['ordered', 'rejected', 'declined', 'cancelled']]]

export function SellerCustomOrders() {
  const { requests } = useCustomOrders()
  const [tab, setTab] = useState('todo')
  const own = requests.filter((r) => r.sellerId === ME)
  const inTab = (k) => own.filter((r) => TABS.find((t) => t[0] === k)[2].includes(r.status))
  const list = inTab(tab)
  return (
    <div className="space-y-5">
      <div className="card flex flex-wrap items-center gap-4 p-6">
        <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-brand-50 text-brand-700"><PencilRuler /></span>
        <div className="min-w-60 flex-1"><h2 className="text-xl font-extrabold text-slate-900">Custom order requests</h2><p className="mt-1 text-sm text-slate-500">Customers ask for special products or quantities. Check if you can make it in time, then send a price.</p></div>
        <Link to="/seller/products" className="btn-outline">Choose products</Link>
      </div>
      <div className="flex flex-wrap gap-2">{TABS.map(([k, l]) => <button key={k} aria-pressed={tab === k} onClick={() => setTab(k)} className={`chip px-4 py-2 text-sm ${tab === k ? 'bg-brand-600 text-white' : 'bg-white text-slate-600 ring-1 ring-slate-200'}`}>{l} ({inTab(k).length})</button>)}</div>
      {!list.length && <EmptyState emoji="📭" title="Nothing here" text="New requests from customers appear under “To answer”." />}
      {list.map((r) => <Request key={r.id} r={r} />)}
    </div>
  )
}

function Request({ r }) {
  const { askQuestion, rejectRequest } = useCustomOrders()
  const [mode, setMode] = useState(null) // 'offer' | 'ask' | 'reject'
  const [text, setText] = useState('')
  const product = productById(r.productId)
  const open = (m) => { setText(''); setMode(m) }
  return (
    <article className="card space-y-4 p-5">
      <div className="flex flex-wrap items-start gap-3">
        <Thumb emoji={product.emoji} bg={product.bg} className="h-14 w-14 rounded-xl" size="text-2xl" />
        <div className="min-w-44 flex-1"><div className="font-bold text-slate-900">{product.name}</div><div className="text-xs text-slate-500">{r.id} · {r.customer} · {fmtDate(r.created, true)} · Standard price {money(effectivePrice(product))}</div></div>
        <StatusChip status={STATUS[r.status]} />
      </div>
      <div className={`grid gap-5 ${r.offer ? 'xl:grid-cols-2' : ''}`}><RequestFacts r={r} />{r.offer && <div className="space-y-3"><OfferCard r={r} /><Earnings subtotal={r.offer.qty * r.offer.unitPrice} /></div>}</div>
      <RequestHistory r={r} />
      {['new', 'expired'].includes(r.status) && (
        <div className="flex flex-wrap justify-end gap-2 border-t border-slate-100 pt-4">
          <button className="btn-danger" onClick={() => open('reject')}><X size={16} /> Reject</button>
          {r.status === 'new' && <button className="btn-outline" onClick={() => open('ask')}><MessageCircleQuestion size={16} /> Ask a question</button>}
          <button className="btn-primary" onClick={() => open('offer')}><FileText size={16} /> {r.status === 'expired' ? 'Send a new offer' : 'Create offer'}</button>
        </div>
      )}
      {mode === 'offer' && <OfferModal r={r} onClose={() => setMode(null)} />}
      <Modal open={mode === 'ask'} onClose={() => setMode(null)} title={`Ask ${r.customer}`}>
        <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); askQuestion(r.id, text.trim()); setMode(null) }}>
          <Field label="What do you need to know?"><textarea required minLength={5} maxLength={500} rows={3} className="input" placeholder="Which names should be on the tags?" value={text} onChange={(e) => setText(e.target.value)} /></Field>
          <p className="text-xs text-slate-500">The customer answers once in a form. This is not a chat.</p>
          <button className="btn-primary w-full">Send question</button>
        </form>
      </Modal>
      <Modal open={mode === 'reject'} onClose={() => setMode(null)} title={`Reject ${r.id}`}>
        <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); rejectRequest(r.id, text); setMode(null) }}>
          <Field label="Reason (the customer sees this)"><select required className="input" value={text} onChange={(e) => setText(e.target.value)}><option value="">Select a reason</option>{REJECT_REASONS.map((x) => <option key={x}>{x}</option>)}</select></Field>
          <button className="btn-danger w-full">Reject request</button>
        </form>
      </Modal>
    </article>
  )
}

/** B2C commission, however large the quantity is. Delivery is not part of it. */
function Earnings({ subtotal }) {
  return (
    <div className="space-y-1.5 rounded-xl bg-slate-50 p-3 text-sm">
      <div className="flex justify-between"><span>Product order value</span><span>{money(subtotal)}</span></div>
      <div className="flex justify-between text-rose-700"><span>ApePola commission ({b2cRate(subtotal)}%)</span><span>− {money(b2cCommission(subtotal))}</span></div>
      <div className="flex justify-between font-bold text-brand-800"><span>You earn for the products</span><span>{money(subtotal - b2cCommission(subtotal))}</span></div>
      <p className="text-xs text-slate-500">{PAYMENT_FEE_NOTE}</p>
    </div>
  )
}

function OfferModal({ r, onClose }) {
  const { optionsFor } = useApp()
  const { sendOffer, settingsOf } = useCustomOrders()
  const product = productById(r.productId)
  const options = optionsFor(ME, 0, r.district)
  const [f, setF] = useState({ title: r.offer?.title ?? product.name, qty: r.qty, unitPrice: r.offer?.unitPrice ?? effectivePrice(product), customization: r.offer?.customization ?? r.options.join(', '), days: r.offer?.days ?? settingsOf(r.productId).days, delivery: options[0]?.key ?? '', fee: options[0]?.fee ?? 0, validUntil: inDays(7), note: r.offer?.note ?? '' })
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }))
  const option = options.find((o) => o.key === f.delivery)
  const pickup = option?.method === 'pickup'
  const fee = pickup ? 0 : +f.fee || 0
  const subtotal = (+f.qty || 0) * (+f.unitPrice || 0)
  const ready = +f.days > 0 ? inDays(+f.days) : null
  const submit = (e) => {
    e.preventDefault()
    sendOffer(r.id, { title: f.title.trim(), qty: +f.qty, unitPrice: +f.unitPrice, customization: f.customization.trim(), days: +f.days, delivery: { ...option, fee }, validUntil: f.validUntil, note: f.note.trim() })
    onClose()
  }
  const number = (k, props) => <input required type="number" className="input" value={f[k]} onChange={set(k)} {...props} />
  return (
    <Modal open onClose={onClose} title={`Offer for ${r.customer} · ${r.id}`} wide>
      <form className="space-y-4" onSubmit={submit}>
        <div className="rounded-xl bg-slate-50 p-3"><RequestFacts r={r} /></div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Product name in the offer"><input required pattern=".*\S.*" maxLength={100} className="input" value={f.title} onChange={set('title')} /></Field>
          <Field label="Customization"><input required pattern=".*\S.*" maxLength={200} className="input" placeholder="Personalized wedding tags" value={f.customization} onChange={set('customization')} /></Field>
          <Field label="Quantity">{number('qty', { min: 1 })}</Field>
          <Field label="Unit price (Rs.)">{number('unitPrice', { min: 1, step: 'any' })}</Field>
          <Field label="Preparation time (days)">{number('days', { min: 1, max: 180 })}</Field>
          <Field label="Offer valid until"><input required type="date" min={today()} className="input" value={f.validUntil} onChange={set('validUntil')} /></Field>
          <Field label="Delivery"><select required className="input" value={f.delivery} onChange={(e) => setF((x) => ({ ...x, delivery: e.target.value, fee: options.find((o) => o.key === e.target.value).fee }))}>{options.map((o) => <option key={o.key} value={o.key}>{methodMeta[o.method].label}: {o.location?.label ?? o.label}</option>)}</select></Field>
          <Field label="Delivery charge (Rs.)">{number('fee', { min: 0, disabled: pickup, value: fee === 0 && pickup ? 0 : f.fee })}</Field>
        </div>
        <Field label="Note to the customer (optional)"><textarea rows={2} maxLength={500} className="input" value={f.note} onChange={set('note')} /></Field>
        {ready && <p role="status" className={`rounded-xl p-3 text-sm ${ready > r.needBy ? 'bg-rose-50 text-rose-700' : 'bg-brand-50 text-brand-800'}`}>If the customer pays today, it is ready on <b>{dayText(ready)}</b>. They need it by <b>{dayText(r.needBy)}</b>.{ready > r.needBy && ' This is too late.'}</p>}
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl bg-brand-50 p-3 text-sm"><div className="text-slate-600">Customer pays</div><div className="text-2xl font-extrabold text-brand-800">{money(subtotal + fee)}</div><div className="text-xs text-slate-500">Products {money(subtotal)} + delivery {money(fee)}</div></div>
          <Earnings subtotal={subtotal} />
        </div>
        <div className="flex justify-end gap-2"><button type="button" className="btn-ghost" onClick={onClose}>Cancel</button><button className="btn-primary">Send offer</button></div>
      </form>
    </Modal>
  )
}

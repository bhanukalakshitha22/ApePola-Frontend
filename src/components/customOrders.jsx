'use client'
// Shared pieces of custom order requests (customer and seller).
import { useState } from 'react'
import { Paperclip, PencilRuler, Send } from 'lucide-react'
import { Link, useNavigate } from '@/lib/router'
import { fmtDate, money, useApp } from '@/context/AppContext'
import { useCustomOrders } from '@/context/CustomOrdersContext'
import { dayText } from '@/data/availability'
import { effectivePrice, productById } from '@/data/catalog'
import { inDays, offerSubtotal, offerTotal } from '@/data/customOrders'
import { methodMeta } from '@/data/delivery'
import { Modal, Toggle } from '@/components/ui'

export const Field = ({ label, children, className = '' }) => <label className={`block ${className}`}><span className="label">{label}</span>{children}</label>
export const FactList = ({ rows }) => <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-1.5 text-sm">{rows.filter(([, v]) => v).map(([k, v]) => <div key={k} className="contents"><dt className="text-slate-500">{k}</dt><dd className="font-medium text-slate-800">{v}</dd></div>)}</dl>

/** Product page: shown only when the seller accepts custom orders for this product. */
export function CustomOrderBox({ product }) {
  const { t, user } = useApp()
  const s = useCustomOrders().settingsOf(product.id)
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  if (!s.on) return null
  return (
    <div className="mt-6 flex flex-wrap items-center gap-3 rounded-2xl border border-brand-200 bg-brand-50/60 p-4">
      <PencilRuler size={20} className="shrink-0 text-brand-700" />
      <div className="min-w-52 flex-1"><div className="font-bold text-slate-800">{t('customAvailable')}</div><div className="text-xs text-slate-600">From {s.minQty} units · usually {s.days} days to make</div></div>
      <button className="btn-outline bg-white" onClick={() => (user ? setOpen(true) : navigate('/login'))}>{t('customRequest')}</button>
      {open && <RequestModal productId={product.id} onClose={() => setOpen(false)} onSent={() => navigate('/account/custom-orders')} />}
    </div>
  )
}

/** New request, or a changed one when `request` is given. */
export function RequestModal({ productId, request, onClose, onSent }) {
  const { user, addresses } = useApp()
  const { settingsOf, submitRequest, reviseRequest } = useCustomOrders()
  const product = productById(productId)
  const s = settingsOf(productId)
  const [f, setF] = useState({ qty: request?.qty ?? s.minQty, options: request?.options ?? [], requirements: request?.requirements ?? '', needBy: request?.needBy ?? inDays(s.days + 3), addressId: (addresses.find((a) => a.id === request?.addressId) ?? addresses.find((a) => a.default) ?? addresses[0]).id, files: request?.files ?? [] })
  const set = (patch) => setF((x) => ({ ...x, ...patch }))
  const tight = f.needBy && f.needBy < inDays(s.days)
  const submit = (e) => {
    e.preventDefault()
    const address = addresses.find((a) => a.id === f.addressId)
    const form = { ...f, qty: +f.qty, requirements: f.requirements.trim(), address, town: address.town, district: address.district }
    if (request) { if (!reviseRequest(request.id, form)) return } else submitRequest({ ...form, productId, sellerId: product.sellerId, customer: user.name })
    onClose()
    onSent?.()
  }
  return (
    <Modal open onClose={onClose} title={request ? `Change request ${request.id}` : 'Request a custom order'} wide>
      <form className="space-y-4" onSubmit={submit}>
        <div className="flex items-center gap-3 rounded-xl bg-slate-50 p-3 text-sm"><span className="text-3xl">{product.emoji}</span><div><div className="font-bold text-slate-800">{product.name}</div><div className="text-slate-500">Standard price: {money(effectivePrice(product))}. The seller will offer you a price for your request.</div></div></div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={`Required quantity (at least ${s.minQty})`}><input required type="number" min={s.minQty} max="100000" className="input" value={f.qty} onChange={(e) => set({ qty: e.target.value })} /></Field>
          <Field label="Required delivery date"><input required type="date" min={inDays(1)} className="input" value={f.needBy} onChange={(e) => set({ needBy: e.target.value })} /></Field>
        </div>
        {tight && <p className="rounded-xl bg-sun-50 p-3 text-sm text-sun-600">The seller usually needs {s.days} days. You can still ask, but they may not be able to do it.</p>}
        {s.options.length > 0 && <fieldset><legend className="label">What would you like to change?</legend><div className="flex flex-wrap gap-2">{s.options.map((o) => <label key={o} className={`flex cursor-pointer items-center gap-2 rounded-xl border px-3 py-2 text-sm ${f.options.includes(o) ? 'border-brand-600 bg-brand-50' : 'border-slate-200'}`}><input type="checkbox" className="accent-brand-600" checked={f.options.includes(o)} onChange={() => set({ options: f.options.includes(o) ? f.options.filter((x) => x !== o) : [...f.options, o] })} /> {o}</label>)}</div></fieldset>}
        <Field label="Product requirements"><textarea required minLength={10} maxLength={1000} rows={3} className="input" placeholder="Handmade bags with customized wedding tags" value={f.requirements} onChange={(e) => set({ requirements: e.target.value })} /></Field>
        <Field label="Deliver to"><select className="input" value={f.addressId} onChange={(e) => set({ addressId: e.target.value })}>{addresses.map((a) => <option key={a.id} value={a.id}>{a.label}: {a.town}, {a.district}</option>)}</select></Field>
        <div>
          <label className="btn-outline cursor-pointer text-xs"><Paperclip size={14} /> Add reference photos or files<input type="file" multiple accept="image/*,.pdf" className="sr-only" onChange={(e) => set({ files: [...e.target.files].slice(0, 5).map((x) => x.name) })} /></label>
          <p className="mt-1.5 text-xs text-slate-500">{f.files.length ? f.files.join(', ') : 'Optional, up to 5 files.'} Demo: only the file names are saved.</p>
        </div>
        <div className="flex justify-end gap-2"><button type="button" className="btn-ghost" onClick={onClose}>Cancel</button><button className="btn-primary"><Send size={16} /> Send request</button></div>
      </form>
    </Modal>
  )
}

export function RequestFacts({ r }) {
  return <FactList rows={[['Quantity', `${r.qty.toLocaleString()} units`], ['Needed by', dayText(r.needBy)], ['Deliver to', `${r.town}, ${r.district}`], ['Changes', r.options.join(', ')], ['Requirements', r.requirements], ['Files', r.files.join(', ')]]} />
}

export function OfferCard({ r }) {
  const { offer: o } = r
  return (
    <div className="overflow-hidden rounded-2xl ring-2 ring-brand-200">
      <div className="bg-brand-600 px-4 py-2.5 text-sm font-bold text-white">Custom Order Offer: {r.id}</div>
      <div className="p-4">
        <FactList rows={[['Product', o.title], ['Quantity', `${o.qty.toLocaleString()} units`], ['Unit price', money(o.unitPrice)], ['Customization', o.customization], ['Preparation time', `${o.days} days after payment`], ['Delivery', `${methodMeta[o.delivery.method].label}${o.delivery.method === 'courier' ? ` (${o.delivery.label})` : ''}, ${o.delivery.eta}`], ['Valid until', dayText(o.validUntil)], ['Note', o.note]]} />
        <div className="mt-4 space-y-1.5 border-t border-dashed border-slate-200 pt-3 text-sm">
          <div className="flex justify-between"><span>Product subtotal</span><span>{money(offerSubtotal(o))}</span></div>
          <div className="flex justify-between"><span>Delivery charge</span><span>{o.delivery.fee ? money(o.delivery.fee) : 'Free'}</span></div>
          <div className="flex items-end justify-between pt-1 font-bold"><span>Total payable</span><span className="text-xl text-brand-800">{money(offerTotal(o))}</span></div>
        </div>
      </div>
    </div>
  )
}

export function RequestHistory({ r }) {
  return (
    <details className="text-sm">
      <summary className="cursor-pointer text-xs font-semibold text-slate-500">History ({r.history.length})</summary>
      <ol className="mt-2 space-y-1.5 border-l-2 border-slate-100 pl-3">{r.history.map((h, i) => <li key={i} className="text-slate-600"><b className="text-slate-800">{h.by === 'seller' ? 'Seller' : 'Customer'}</b> · {h.text} <span className="text-xs text-slate-400">{fmtDate(h.at, true)}</span></li>)}</ol>
    </details>
  )
}
/** The seller's latest question, while it is waiting for an answer. */
export const openQuestion = (r) => r.history.findLast((h) => h.text.startsWith('Question: '))?.text.slice(10)

export const OrderLink = ({ r }) => <Link to={`/account/orders/${r.orderId}`} className="btn-primary">View order {r.orderId}</Link>

/** Product form: the seller decides if and how this product can be customized. `value.options` is text here. */
export function CustomSettingsEditor({ value, onChange }) {
  const set = (k) => (e) => onChange({ ...value, [k]: e.target.value })
  return (
    <div className="rounded-2xl border border-brand-100 bg-brand-50/40 p-4 sm:col-span-2">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><div className="flex items-center gap-2 text-sm font-bold text-slate-800"><PencilRuler size={16} className="text-brand-600" /> Accept custom orders</div><p className="text-xs text-slate-500">Customers send you a request, and you answer with a price. Example: 100 bags with wedding tags.</p></div>
        <span className="flex items-center gap-2 text-xs font-semibold text-slate-600">{value.on ? 'Yes' : 'No'} <Toggle checked={value.on} onChange={(on) => onChange({ ...value, on })} /></span>
      </div>
      {value.on && (
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <Field label="Minimum quantity for a custom order"><input required type="number" min="1" className="input bg-white" value={value.minQty} onChange={set('minQty')} /></Field>
          <Field label="Usual preparation time (days)"><input required type="number" min="1" max="180" className="input bg-white" value={value.days} onChange={set('days')} /></Field>
          <Field label="What can be changed? Separate with commas" className="sm:col-span-2"><input className="input bg-white" placeholder="Printed name, Wedding tags, Colour, Size" value={value.options} onChange={set('options')} /></Field>
        </div>
      )}
    </div>
  )
}
export const customToForm = (s) => ({ ...s, options: s.options.join(', ') })
export const customFromForm = (f) => ({ on: f.on, minQty: +f.minQty || 1, days: +f.days || 1, options: [...new Set(f.options.split(',').map((x) => x.trim()).filter(Boolean))] })

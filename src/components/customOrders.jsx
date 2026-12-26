'use client'
// Parts of a custom order that the customer and the shop share.
import { useRef, useState } from 'react'
import { MapPin, Paperclip, PencilRuler, Plus, Send } from 'lucide-react'
import { AddressModal, useAddressText } from '@/components/address'
import { Fact } from '@/components/finance'
import { FilePicker } from '@/components/FilePicker'
import { useNewTab } from '@/components/order'
import { fmtDate, useApp } from '@/context/AppContext'
import { dayText } from '@/data/availability'
import { dayIn, deliveryWords, stepWords } from '@/lib/customOrders'
import { isFree, rs } from '@/lib/product'
import { Link } from '@/lib/router'
import { problemText, useAddressesQuery, usePrivateFileMutation } from '@/store/api'
import { useSessionStatus } from '@/store/hooks'

/** Product page: only when the shop takes custom orders for this product. */
export function CustomOrderBox({ product, settings: s }) {
  const { t } = useApp()
  const guest = useSessionStatus() !== 'user'
  const form = `/account/custom-orders/new?product=${encodeURIComponent(product.slug)}`
  return (
    <section className="mt-6 flex flex-wrap items-center gap-3 rounded-2xl border border-brand-200 bg-brand-50/60 p-4" data-custom>
      <PencilRuler size={20} className="shrink-0 text-brand-700" />
      <div className="min-w-52 flex-1">
        <h2 className="font-bold text-slate-800">{t('customAvailable')}</h2>
        <p className="text-xs text-slate-600">From {s.minQty.toLocaleString('en-LK')} · usually {s.usualDays} days to make{s.options.length > 0 && ` · ${s.options.join(', ')}`}</p>
      </div>
      <Link to={guest ? `/login?next=${encodeURIComponent(form)}` : form} rel="nofollow" className="btn-outline bg-white">{t('customRequest')}</Link>
    </section>
  )
}

/** A new request, or a changed one when `request` is given. Then the files stay as they are. */
export function RequestForm({ settings: s, request: old, busy, error, onSend, children }) {
  const where = useAddressText()
  const saved = useAddressesQuery()
  const [f, setF] = useState(() => ({ quantity: old?.quantity ?? s.minQty, options: old?.options ?? [], requirements: old?.requirements ?? '', neededBy: old?.neededBy ?? dayIn(s.usualDays + 3), addressId: '', files: [] }))
  const [adding, setAdding] = useState(false)
  const sent = useRef(false)
  const set = (patch) => setF((x) => ({ ...x, ...patch }))
  const list = saved.data ?? []
  const before = old && list.find((a) => a.line === old.to.line && a.town === old.to.town && a.receiverName === old.to.name)
  const address = list.find((a) => a.id === f.addressId) ?? before ?? list.find((a) => a.isDefault) ?? list[0]
  const options = [...new Set([...s.options, ...(old?.options ?? [])])]
  const submit = async (e) => {
    e.preventDefault()
    if (sent.current || !address || !f.requirements.trim()) return
    sent.current = true
    const { files, ...body } = f
    await onSend({ ...body, quantity: Number(f.quantity), requirements: f.requirements.trim(), addressId: address.id, ...(!old && { files }) })
    sent.current = false
  }
  return (
    <form onSubmit={submit} className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block"><span className="label">How many? (at least {s.minQty})</span><input required type="number" min={s.minQty} max="100000" className="input" value={f.quantity} onChange={(e) => set({ quantity: e.target.value })} /></label>
        <label className="block"><span className="label">When do you need it?</span><input required type="date" min={dayIn()} max={dayIn(365)} className="input" value={f.neededBy} onChange={(e) => set({ neededBy: e.target.value })} /></label>
      </div>
      {f.neededBy && f.neededBy < dayIn(s.usualDays) && <p role="status" className="rounded-xl bg-sun-50 p-3 text-sm">The shop usually needs {s.usualDays} days. You can still ask, but maybe it is too soon.</p>}
      {options.length > 0 && (
        <fieldset><legend className="label">What do you want to change?</legend>
          <div className="flex flex-wrap gap-2">{options.map((o) => <label key={o} className={`flex cursor-pointer items-center gap-2 rounded-xl border px-3 py-2 text-sm ${f.options.includes(o) ? 'border-brand-600 bg-brand-50' : 'border-slate-200'}`}><input type="checkbox" className="accent-brand-600" checked={f.options.includes(o)} onChange={(e) => set({ options: e.target.checked ? [...f.options, o] : f.options.filter((x) => x !== o) })} /> {o}</label>)}</div>
        </fieldset>
      )}
      <label className="block"><span className="label">Tell the shop what you need</span><textarea required maxLength={3000} rows={4} className="input" placeholder="For example: baskets with a wedding tag. The names are Nimal and Sunethra." value={f.requirements} onChange={(e) => set({ requirements: e.target.value })} /></label>
      <div>
        <span className="label">Where should it go?</span>
        {list.length > 0 && <select aria-label="Where should it go?" className="input" value={address?.id ?? ''} onChange={(e) => set({ addressId: e.target.value })}>{list.map((a) => <option key={a.id} value={a.id}>{a.label}: {where(a)}</option>)}</select>}
        {saved.error && !saved.data && <p role="alert" className="text-sm text-rose-700">{problemText(saved.error)}</p>}
        <button type="button" onClick={() => setAdding(true)} className="btn-ghost mt-1 px-2 text-xs"><Plus size={14} /> Add an address</button>
        <p className="text-xs text-slate-500">The shop sees only the town. It gets the full address after you pay.</p>
      </div>
      {!old && <FilePicker pdf label="Photos or files (if you have them)" hint="Up to 5, for example a logo or a photo of what you like. The shop sees them." value={f.files} onChange={(files) => set({ files })} />}
      {error && <p role="alert" className="text-sm text-rose-700">{problemText(error)}</p>}
      <div className="flex flex-wrap justify-end gap-2">{children}<button disabled={busy || !address} className="btn-primary"><Send size={16} /> {busy ? 'Sending…' : old ? 'Send the new request' : 'Ask the shop'}</button></div>
      {adding && <AddressModal onClose={() => setAdding(false)} onSaved={(a) => { if (a) set({ addressId: a.id }); setAdding(false) }} />}
    </form>
  )
}

/** `who` is customer or seller. */
export function RequestFacts({ r, who }) {
  const where = useAddressText()
  const [ask] = usePrivateFileMutation()
  const openTab = useNewTab()
  return (
    <div className="text-sm">
      <dl className="divide-y divide-slate-100">
        <Fact label="How many">{r.quantity.toLocaleString('en-LK')}</Fact>
        <Fact label="Needed by">{dayText(r.neededBy)}</Fact>
        {r.options.length > 0 && <Fact label="Changes">{r.options.join(', ')}</Fact>}
        <Fact label="Goes to">{who === 'customer' && <>{r.to.name}<br /></>}<span className={who === 'customer' ? 'font-normal' : ''}>{where(r.to)}</span></Fact>
      </dl>
      <p className="mt-2 whitespace-pre-line break-words rounded-xl bg-slate-50 p-3">{r.requirements}</p>
      {r.files.length > 0 && <div className="mt-3 flex flex-wrap gap-2">{r.files.map((x) => <button type="button" key={x.id} onClick={() => openTab(() => ask(`/${who === 'seller' ? 'seller' : 'me'}/custom-requests/${r.id}/files/${x.id}`))} className="btn-outline max-w-full px-3 py-1.5 text-xs"><Paperclip size={13} className="shrink-0" /> <span className="truncate">{x.name}</span></button>)}</div>}
    </div>
  )
}

export function OfferCard({ offer: o }) {
  const where = useAddressText()
  const line = (label, value, bold) => <div className={`flex justify-between gap-4 ${bold ? 'pt-1 text-base font-bold' : ''}`}><span>{label}</span><span className={bold ? 'text-brand-800' : ''}>{value}</span></div>
  return (
    <section className="overflow-hidden rounded-2xl bg-white ring-2 ring-brand-200" data-offer>
      <h2 className="break-words bg-brand-600 px-4 py-2.5 font-bold text-white">Offer: {o.name}</h2>
      <div className="p-4 text-sm">
        <p className="whitespace-pre-line break-words">{o.customization}</p>
        <dl className="mt-2 divide-y divide-slate-100">
          <Fact label="Ready">{o.preparationDays ? `${o.preparationDays} ${o.preparationDays === 1 ? 'day' : 'days'} after the payment` : 'On the day of the payment'}</Fact>
          <Fact label="Delivery">{deliveryWords(o.delivery)}{o.delivery.time && <><br /><span className="font-normal text-slate-500">{o.delivery.time}</span></>}{o.delivery.pickup && <><br /><span className="font-normal text-slate-500"><MapPin size={12} className="inline" /> {where({ line: o.delivery.pickup.address, districtId: o.delivery.pickup.districtId })}</span></>}</Fact>
          <Fact label="Offer ends after">{dayText(o.validUntil)}</Fact>
        </dl>
        {o.note && <p className="mt-2 whitespace-pre-line break-words rounded-xl bg-slate-50 p-3">{o.note}</p>}
        <div className="mt-3 space-y-1.5 border-t border-dashed border-slate-200 pt-3">
          {line(`${o.quantity.toLocaleString('en-LK')} × ${rs(o.unitPrice)}`, rs(o.productsTotal))}
          {line('Delivery', isFree(o.deliveryTotal) ? 'Free' : rs(o.deliveryTotal))}
          {line('Total', rs(o.total), true)}
        </div>
      </div>
    </section>
  )
}

export function RequestHistory({ r, who }) {
  return (
    <section className="card p-5">
      <h2 className="mb-3 font-bold">What happened</h2>
      <ol className="space-y-3 text-sm">{r.history.map((h, i) => (
        <li key={i} className="border-l-2 border-brand-200 pl-3">
          <div className="text-xs text-slate-500">{fmtDate(h.at, true)}</div>
          <div className="font-semibold">{stepWords(h, who)}</div>
          {h.text && h.step !== 'sent' && <p className="whitespace-pre-line break-words text-slate-600">{h.text}</p>}
        </li>
      ))}</ol>
    </section>
  )
}

/** Product form: the seller decides if and how customers can ask for changes (CUS-01). */
export function CustomSettings({ value, onChange }) {
  const set = (k) => (e) => onChange({ ...value, [k]: e.target.value })
  return (
    <section className="card space-y-4 p-5" data-custom-settings>
      <div className="flex items-center justify-between gap-4">
        <div><h2 className="font-bold">Custom orders</h2><p className="text-sm text-slate-500">Customers ask for a special product, such as 100 bags with wedding tags. You answer with a price.</p></div>
        <button type="button" role="switch" aria-checked={value.isEnabled} aria-label="Take custom orders" onClick={() => onChange({ ...value, isEnabled: !value.isEnabled })} className={`relative h-6 w-11 shrink-0 rounded-full transition ${value.isEnabled ? 'bg-brand-600' : 'bg-slate-300'}`}><span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${value.isEnabled ? 'left-[22px]' : 'left-0.5'}`} /></button>
      </div>
      {value.isEnabled && (
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block"><span className="label">Fewest in one custom order</span><input required type="number" min="1" max="100000" className="input" value={value.minQty} onChange={set('minQty')} /></label>
          <label className="block"><span className="label">Days you usually need</span><input required type="number" min="0" max="365" className="input" value={value.usualDays} onChange={set('usualDays')} /></label>
          <label className="block sm:col-span-2"><span className="label">What can be changed? Put a comma after each one.</span><input className="input" placeholder="Printed name, Wedding tags, Colour, Size" value={value.options} onChange={set('options')} /></label>
        </div>
      )}
    </section>
  )
}

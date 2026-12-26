'use client'
import { useRef, useState } from 'react'
import { MapPin, Pencil, Plus, Trash2 } from 'lucide-react'
import { NEWS, Wait } from '@/components/order'
import { ShopGate } from '@/components/ShopGate'
import { useSite } from '@/components/SiteData'
import { EmptyState, Modal } from '@/components/ui'
import { hoursProblem, WeekHours } from '@/components/WeekHours'
import { useApp } from '@/context/AppContext'
import { hoursText } from '@/lib/hours'
import { isFree, rs } from '@/lib/product'
import { pick } from '@/lib/site'
import { problemText, useCouriersQuery, useDeliveryPreviewQuery, useDeliverySettingsQuery, useRemovePickupMutation, useSaveDeliveryMutation, useSavePickupMutation, useSellerStoreQuery } from '@/store/api'

const cost = (charge) => (isFree(charge) ? 'Free' : rs(charge))
let count = 0
const toForm = (s) => ({
  own: { on: s.own.enabled, freeAbove: s.own.freeAbove == null ? '' : String(Number(s.own.freeAbove)), areas: s.own.areas.map((a) => ({ key: ++count, districtId: a.districtId, charge: String(Number(a.charge)), time: a.time })) },
  courier: { on: s.courier.enabled, ids: s.courier.courierIds }, pickup: s.pickup.enabled,
})
const toBody = (f) => ({
  own: { enabled: f.own.on, freeAbove: f.own.freeAbove === '' ? null : Number(f.own.freeAbove), areas: f.own.areas.map((a) => ({ districtId: Number(a.districtId), charge: Number(a.charge), time: a.time.trim() })) },
  courier: { enabled: f.courier.on, courierIds: [...f.courier.ids].sort() }, pickup: { enabled: f.pickup },
})

function DistrictSelect({ value, without = [], ...props }) {
  const { lang } = useApp()
  return (
    <select required value={value} {...props}>
      <option value="">Choose</option>
      {useSite().provinces.map((p) => { const left = p.districts.filter((d) => d.id === Number(value) || !without.includes(d.id)); return left.length > 0 && <optgroup key={p.id} label={pick(p.name, lang)}>{left.map((d) => <option key={d.id} value={d.id}>{pick(d.name, lang)}</option>)}</optgroup> })}
    </select>
  )
}

/** One way to get the products. What belongs to it opens when it is on. */
function Way({ icon, title, text, on, onToggle, children }) {
  return (
    <section data-way={title} className={`card p-5 ${on ? 'ring-2 ring-brand-400' : ''}`}>
      <div className="flex items-start gap-4">
        <span className="text-3xl" aria-hidden="true">{icon}</span>
        <div className="min-w-0 flex-1"><h2 className="font-bold">{title}</h2><p className="text-sm text-slate-500">{text}</p></div>
        <button type="button" role="switch" aria-checked={on} aria-label={title} onClick={onToggle} className={`relative h-6 w-11 shrink-0 rounded-full transition ${on ? 'bg-brand-600' : 'bg-slate-300'}`}><span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${on ? 'left-[22px]' : 'left-0.5'}`} /></button>
      </div>
      {on && children && <div className="mt-5 border-t border-slate-100 pt-5">{children}</div>}
    </section>
  )
}

function Areas({ own, onChange }) {
  const set = (key, patch) => onChange({ areas: own.areas.map((a) => (a.key === key ? { ...a, ...patch } : a)) })
  const used = own.areas.map((a) => Number(a.districtId))
  return (
    <div className="space-y-3">
      {own.areas.map((a, i) => (
        <div key={a.key} data-area className="grid grid-cols-2 items-end gap-3 rounded-xl bg-slate-50 p-3 sm:grid-cols-[2fr_1fr_1.5fr_auto]">
          <label className="col-span-2 block min-w-0 sm:col-span-1"><span className="label">District</span><DistrictSelect className="input bg-white" value={a.districtId} without={used} onChange={(e) => set(a.key, { districtId: e.target.value })} /></label>
          <label className="block min-w-0"><span className="label">Charge (Rs.)</span><input required type="number" min="0" max="1000000" step="0.01" className="input bg-white" placeholder="0 = free" value={a.charge} onChange={(e) => set(a.key, { charge: e.target.value })} /></label>
          <label className="block min-w-0"><span className="label">How long?</span><input required maxLength={60} list="times" className="input bg-white" placeholder="e.g. Next day" value={a.time} onChange={(e) => set(a.key, { time: e.target.value })} /></label>
          <button type="button" aria-label={`Remove district ${i + 1}`} className="btn-ghost col-span-2 justify-self-end p-2.5 hover:text-rose-600 sm:col-span-1" onClick={() => onChange({ areas: own.areas.filter((x) => x.key !== a.key) })}><Trash2 size={16} /></button>
        </div>
      ))}
      <datalist id="times">{['Same day', 'Next day', '1–2 days', '2–3 days'].map((t) => <option key={t} value={t} />)}</datalist>
      <button type="button" disabled={used.length >= 25} className="btn-outline px-3 py-1.5 text-xs" onClick={() => onChange({ areas: [...own.areas, { key: ++count, districtId: '', charge: '', time: own.areas.at(-1)?.time ?? '' }] })}><Plus size={14} /> Add a district</button>
      <label className="block sm:max-w-xs"><span className="label">Free when someone buys for (Rs.)</span><input type="number" min="1" max="1000000" step="0.01" className="input" placeholder="Never free" value={own.freeAbove} onChange={(e) => onChange({ freeAbove: e.target.value })} /></label>
    </div>
  )
}

function Couriers({ couriers, chosen, shop, onChange }) {
  const { lang } = useApp()
  const site = useSite()
  const mine = site.district(shop.districtId)?.provinceId
  if (!couriers.length) return <p className="text-sm text-slate-600">ApePola has no couriers yet. When we add one, you can choose it here.</p>
  return (
    <>
      <div className="grid gap-3 md:grid-cols-2">
        {couriers.map((c) => {
          const comes = !c.provinceIds || c.provinceIds.includes(mine)
          return (
            <label key={c.id} data-courier={c.name} className={`block rounded-xl p-4 text-sm ring-1 ${chosen.includes(c.id) ? 'bg-brand-50/60 ring-2 ring-brand-500' : 'ring-slate-200'} ${comes ? 'cursor-pointer' : 'opacity-60'}`}>
              <span className="flex items-start gap-3">
                <input type="checkbox" className="mt-1 accent-brand-600" disabled={!comes && !chosen.includes(c.id)} checked={chosen.includes(c.id)} onChange={(e) => onChange(e.target.checked ? [...chosen, c.id] : chosen.filter((x) => x !== c.id))} />
                <span className="min-w-0 break-words"><b>{c.name}</b><span className="block text-xs text-slate-500">{!comes ? 'Does not come to your province' : c.provinceIds ? `Only in ${site.provinces.filter((p) => c.provinceIds.includes(p.id)).map((p) => pick(p.name, lang)).join(', ')}` : 'All of Sri Lanka'}</span></span>
              </span>
              <span className="mt-3 block space-y-1">
                {[['Your district', c.sameDistrictCharge, c.sameDistrictTime], ['Your province', c.sameProvinceCharge, c.sameProvinceTime], ['Far away', c.islandwideCharge, c.islandwideTime]].map(([label, charge, time]) => <span key={label} className="flex justify-between gap-3 text-xs"><span className="text-slate-500">{label}</span><span className="text-right"><b>{charge == null ? 'Does not go' : cost(charge)}</b>{charge != null && time && ` · ${time}`}</span></span>)}
              </span>
            </label>
          )
        })}
      </div>
      <p className="mt-3 text-xs text-slate-500">ApePola sets these charges with the courier. The customer pays them.</p>
    </>
  )
}

function PlaceModal({ place, shop, onClose }) {
  const { toast } = useApp()
  const [save, { isLoading, error }] = useSavePickupMutation()
  const [f, setF] = useState({ name: place?.name ?? '', address: place?.address ?? '', districtId: place?.districtId ?? shop.districtId })
  const [hours, setHours] = useState(place?.openingHours ?? {})
  const [problem, setProblem] = useState('')
  const sent = useRef(false) // a fast double click must not make two places
  const submit = async (e) => {
    e.preventDefault()
    if (sent.current) return
    const bad = hoursProblem(hours)
    setProblem(bad)
    if (bad) return
    sent.current = true
    if ((await save({ id: place?.id, ...f, districtId: Number(f.districtId), ...(Object.keys(hours).length > 0 && { openingHours: hours }) })).error) { sent.current = false; return }
    toast('Saved')
    onClose()
  }
  return (
    <Modal open onClose={onClose} title={place ? 'Change the pickup place' : 'Add a pickup place'}>
      <form onSubmit={submit} className="space-y-4 text-sm">
        <label className="block"><span className="label">Name</span><input required maxLength={100} className="input" placeholder="e.g. Home workshop" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></label>
        <label className="block"><span className="label">Address with the town</span><textarea required rows={2} maxLength={300} className="input" value={f.address} onChange={(e) => setF({ ...f, address: e.target.value })} /></label>
        <label className="block"><span className="label">District</span><DistrictSelect className="input" value={f.districtId} onChange={(e) => setF({ ...f, districtId: e.target.value })} /></label>
        <WeekHours legend="When can people come?" value={hours} onChange={setHours} />
        {(problem || error) && <p role="alert" className="text-rose-700">{problem || problemText(error)}</p>}
        <button disabled={isLoading} className="btn-primary w-full">Save the place</button>
      </form>
    </Modal>
  )
}
function RemovePlace({ place, onClose }) {
  const { toast } = useApp()
  const [remove, { isLoading, error }] = useRemovePickupMutation()
  const yes = async () => { if (!(await remove(place.id)).error) { toast('Place removed'); onClose() } }
  return (
    <Modal open onClose={onClose} title="Remove this place?">
      <div className="space-y-4 text-sm">
        <p>New customers cannot choose <b>{place.name}</b> any more. For orders that you already have, customers still come here.</p>
        {error && <p role="alert" className="text-rose-700">{problemText(error)}</p>}
        <div className="flex gap-2"><button className="btn-ghost flex-1" onClick={onClose}>Keep it</button><button disabled={isLoading} className="btn-danger flex-1" onClick={yes}>Remove</button></div>
      </div>
    </Modal>
  )
}
/** Saved at once, without the button of the other settings. */
function Places({ shop }) {
  const { lang } = useApp()
  const site = useSite()
  const [open, setOpen] = useState(null) // { place } to add or change, { remove } to remove
  const places = shop.pickupLocations
  return (
    <section className="card">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4"><h2 className="font-bold">Pickup places</h2><button className="btn-outline px-3 py-1.5 text-xs" disabled={places.length >= 10} onClick={() => setOpen({})}><Plus size={14} /> Add a place</button></div>
      <ul className="divide-y divide-slate-100">
        {places.map((p) => (
          <li key={p.id} data-place={p.name} className="flex items-start gap-3 px-5 py-4 text-sm">
            <MapPin size={18} className="mt-0.5 shrink-0 text-brand-600" />
            <div className="min-w-0 flex-1 break-words"><b>{p.name}</b><div className="text-slate-600">{p.address}, {site.districtName(p.districtId, lang)}</div><div className="text-xs text-slate-500">{hoursText(p.openingHours) || 'No opening hours yet'}</div></div>
            <button aria-label={`Change ${p.name}`} className="btn-ghost p-2" onClick={() => setOpen({ place: p })}><Pencil size={15} /></button>
            {places.length > 1 && <button aria-label={`Remove ${p.name}`} className="btn-ghost p-2 hover:text-rose-600" onClick={() => setOpen({ remove: p })}><Trash2 size={15} /></button>}
          </li>
        ))}
      </ul>
      {open?.remove ? <RemovePlace place={open.remove} onClose={() => setOpen(null)} /> : open && <PlaceModal place={open.place} shop={shop} onClose={() => setOpen(null)} />}
    </section>
  )
}

const METHOD = { own: ['🛵', 'You bring it'], courier: ['🚚', 'Courier'], pickup: ['🏪', 'Pickup'] }
/** The backend's own answer, the same one that the cart uses. */
function Preview({ shop, dirty }) {
  const [district, setDistrict] = useState(shop.districtId)
  const { currentData: ways, error } = useDeliveryPreviewQuery(district, { skip: !district, ...NEWS })
  return (
    <section className="card p-5 text-sm">
      <h2 className="font-bold">What does a customer see?</h2>
      <label className="mt-3 block sm:max-w-xs"><span className="label">A customer who lives in</span><DistrictSelect className="input" value={district} onChange={(e) => setDistrict(Number(e.target.value))} /></label>
      {dirty && <p className="mt-3 text-xs text-sun-600">This shows your saved settings. Save first to see your changes.</p>}
      {error && <p role="alert" className="mt-3 text-rose-700">{problemText(error)}</p>}
      {ways && (ways.length ? <ul data-preview className="mt-3 divide-y divide-slate-100">{ways.map((w) => <li key={w.key} className="flex justify-between gap-4 py-2"><span className="min-w-0 break-words">{METHOD[w.method][0]} {METHOD[w.method][1]}{w.name && ` · ${w.name}`}{w.time && <span className="text-slate-500"> · {w.time}</span>}</span><b className="shrink-0">{cost(w.charge)}</b></li>)}</ul>
        : <p data-preview className="mt-3 rounded-xl bg-rose-50 p-3 text-rose-700">Nothing. This customer cannot order from you.</p>)}
      {ways?.length > 0 && ways.every((w) => w.method === 'pickup') && <p className="mt-2 text-xs text-slate-500">This customer must come to you to get the products.</p>}
    </section>
  )
}

function Settings({ start, couriers, shop }) {
  const { toast } = useApp()
  const [form, setForm] = useState(() => toForm(start))
  const [saved, setSaved] = useState(() => JSON.stringify(toBody(toForm(start))))
  const [save, { isLoading, error, reset }] = useSaveDeliveryMutation()
  const [problem, setProblem] = useState('')
  const set = (patch) => { setProblem(''); reset(); setForm((f) => ({ ...f, ...patch })) }
  const setOwn = (patch) => set({ own: { ...form.own, ...patch } })
  const dirty = JSON.stringify(toBody(form)) !== saved
  const submit = async (e) => {
    e.preventDefault()
    if (isLoading) return
    // A district without a charge or a time cannot be saved, also while "I deliver myself" is off.
    const areas = form.own.on ? form.own.areas : form.own.areas.filter((a) => a.districtId && a.charge !== '' && a.time.trim())
    const wrong = !form.own.on && !form.courier.on && !form.pickup ? 'Switch on at least one way, or customers cannot order.' : form.own.on && !areas.length ? 'Add at least one district where you deliver.' : form.courier.on && !couriers.some((c) => form.courier.ids.includes(c.id)) ? 'Choose at least one courier, or switch couriers off.' : ''
    setProblem(wrong)
    if (wrong) return
    const { data } = await save(toBody({ ...form, own: { ...form.own, areas } }))
    if (!data) return
    const next = toForm(data)
    setForm(next)
    setSaved(JSON.stringify(toBody(next)))
    toast('Saved. New orders use these settings.')
  }
  return (
    <div className="space-y-5">
      <div><h1 className="text-2xl font-extrabold">Delivery & pickup</h1><p className="text-sm text-slate-500">How do your products get to customers? Choose one way or more. The customer picks one and pays the charge.</p></div>
      <form onSubmit={submit} className="space-y-5">
        <Way icon="🛵" title="I deliver myself" text="With your own bike, three-wheeler or van, in the districts that you choose." on={form.own.on} onToggle={() => setOwn({ on: !form.own.on, ...(!form.own.on && !form.own.areas.length && { areas: [{ key: ++count, districtId: shop.districtId, charge: '', time: '' }] }) })}><Areas own={form.own} onChange={setOwn} /></Way>
        <Way icon="🚚" title="Courier" text="You give the parcel to a courier. Good for places that are too far for you." on={form.courier.on} onToggle={() => set({ courier: { ...form.courier, on: !form.courier.on } })}><Couriers couriers={couriers} chosen={form.courier.ids} shop={shop} onChange={(ids) => set({ courier: { ...form.courier, ids } })} /></Way>
        <Way icon="🏪" title="Pickup" text="Customers come to one of your pickup places. It is free." on={form.pickup} onToggle={() => set({ pickup: !form.pickup })} />
        <div className={`flex flex-wrap items-center justify-end gap-3 ${dirty ? 'card sticky bottom-4 z-10 p-4 shadow-lg' : ''}`}>
          {(problem || error) && <p role="alert" className="min-w-0 flex-1 basis-60 text-sm font-semibold text-rose-700">{problem || problemText(error)}</p>}
          {dirty && !problem && !error && <p className="flex-1 text-sm text-slate-600">Your changes are not saved yet.</p>}
          <button disabled={isLoading || !dirty} className="btn-primary">{isLoading ? 'One moment…' : dirty ? 'Save' : 'Saved'}</button>
        </div>
      </form>
      <Places shop={shop} />
      <Preview shop={shop} dirty={dirty} />
    </div>
  )
}
function Delivery() {
  const { data: shop } = useSellerStoreQuery()
  const settings = useDeliverySettingsQuery()
  const couriers = useCouriersQuery(undefined, { refetchOnMountOrArgChange: true })
  const error = settings.error ?? couriers.error
  if (shop && settings.data && couriers.data) return <Settings start={settings.data} couriers={couriers.data} shop={shop} />
  return error ? <EmptyState emoji="🌧️" title="We can’t show this now" text={problemText(error)} action={<button className="btn-primary" onClick={() => { settings.refetch(); couriers.refetch() }}>Try again</button>} /> : <Wait />
}
export const SellerDelivery = () => <ShopGate path="/seller/delivery" text="Log in to change how customers get your products."><Delivery /></ShopGate>

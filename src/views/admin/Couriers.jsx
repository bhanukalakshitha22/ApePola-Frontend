'use client'
import { useRef, useState } from 'react'
import { Plus } from 'lucide-react'
import { StaffGate } from '@/components/finance'
import { NEWS, Wait } from '@/components/order'
import { useSite } from '@/components/SiteData'
import { EmptyState, Modal } from '@/components/ui'
import { useApp } from '@/context/AppContext'
import { rs } from '@/lib/product'
import { pick } from '@/lib/site'
import { problemText, useAllCouriersQuery, useSaveCourierMutation } from '@/store/api'

/** From the shop to the customer: [key, title, what it means] */
const ZONES = [['sameDistrict', 'Same district', 'For example Ratnapura to Ratnapura'], ['sameProvince', 'Same province', 'For example Ratnapura to Kegalle'], ['islandwide', 'Rest of Sri Lanka', 'For example Ratnapura to Jaffna']]
const toForm = (c) => ({ name: c?.name ?? '', provinceIds: c?.provinceIds ?? null, ...Object.fromEntries(ZONES.flatMap(([z]) => [[`${z}Charge`, c?.[`${z}Charge`] == null ? '' : String(Number(c[`${z}Charge`]))], [`${z}Time`, c?.[`${z}Time`] ?? '']])) })
const toBody = (f, isActive) => ({ name: f.name.trim(), provinceIds: f.provinceIds, isActive, ...Object.fromEntries(ZONES.flatMap(([z]) => { const has = f[`${z}Charge`] !== ''; return [[`${z}Charge`, has ? Number(f[`${z}Charge`]) : null], [`${z}Time`, (has && f[`${z}Time`].trim()) || null]] })) })

function CourierModal({ courier, onClose }) {
  const { lang, toast } = useApp()
  const site = useSite()
  const [save, { isLoading, error }] = useSaveCourierMutation()
  const [f, setF] = useState(() => toForm(courier))
  const [problem, setProblem] = useState('')
  const sent = useRef(false) // a fast double click must not make two couriers
  const set = (patch) => { setProblem(''); setF((old) => ({ ...old, ...patch })) }
  const submit = async (e) => {
    e.preventDefault()
    if (sent.current) return
    if (ZONES.every(([z]) => f[`${z}Charge`] === '')) return setProblem('Write at least one charge.')
    if (f.provinceIds && !f.provinceIds.length) return setProblem('Choose at least one province.')
    sent.current = true
    const { error: no } = await save({ id: courier?.id, ...toBody(f, courier?.isActive ?? true) })
    sent.current = false
    if (no) return
    toast(courier ? 'Saved. New orders use the new charges.' : 'Added. Sellers can choose it now.')
    onClose()
  }
  return (
    <Modal open wide onClose={onClose} title={courier ? `Change ${courier.name}` : 'Add a courier'}>
      <form onSubmit={submit} className="space-y-5 text-sm">
        <label className="block"><span className="label">Name</span><input required maxLength={100} className="input" value={f.name} onChange={(e) => set({ name: e.target.value })} /></label>
        <fieldset className="space-y-3">
          <legend className="label">What does one parcel cost the customer?</legend>
          {ZONES.map(([z, title, hint]) => (
            <div key={z} className="grid items-center gap-2 sm:grid-cols-[1fr_9rem_11rem]">
              <div><b>{title}</b><div className="text-xs text-slate-500">{hint}</div></div>
              <input type="number" min="0" max="1000000" step="0.01" inputMode="decimal" aria-label={`${title}: charge in rupees`} placeholder="Rs." className="input" value={f[`${z}Charge`]} onChange={(e) => set({ [`${z}Charge`]: e.target.value })} />
              <input maxLength={60} list="courier-times" aria-label={`${title}: time`} placeholder="e.g. 1–2 days" disabled={f[`${z}Charge`] === ''} className="input disabled:opacity-50" value={f[`${z}Time`]} onChange={(e) => set({ [`${z}Time`]: e.target.value })} />
            </div>
          ))}
          <datalist id="courier-times">{['Same day', 'Next day', '1–2 days', '2–3 days', '3–5 days'].map((t) => <option key={t} value={t} />)}</datalist>
          <p className="text-xs text-slate-500">Leave a charge empty if the courier does not go there. 0 means free.</p>
        </fieldset>
        <fieldset className="space-y-2">
          <legend className="label">Where does it work?</legend>
          <label className="flex items-center gap-2"><input type="radio" name="where" className="accent-brand-600" checked={!f.provinceIds} onChange={() => set({ provinceIds: null })} /> All of Sri Lanka</label>
          <label className="flex items-center gap-2"><input type="radio" name="where" className="accent-brand-600" checked={!!f.provinceIds} onChange={() => set({ provinceIds: [] })} /> Only between these provinces</label>
          {f.provinceIds && <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-50 p-3 sm:grid-cols-3">{site.provinces.map((p) => <label key={p.id} className="flex items-center gap-2"><input type="checkbox" className="accent-brand-600" checked={f.provinceIds.includes(p.id)} onChange={(e) => set({ provinceIds: e.target.checked ? [...f.provinceIds, p.id].sort((a, b) => a - b) : f.provinceIds.filter((x) => x !== p.id) })} /> {pick(p.name, lang)}</label>)}</div>}
        </fieldset>
        {(problem || error) && <p role="alert" className="font-semibold text-rose-700">{problem || (error.data?.code === 'ALREADY_EXISTS' ? 'There is already a courier with this name.' : problemText(error))}</p>}
        <button disabled={isLoading} className="btn-primary w-full">{courier ? 'Save' : 'Add the courier'}</button>
      </form>
    </Modal>
  )
}

function OffModal({ courier: c, onClose }) {
  const { toast } = useApp()
  const [save, { isLoading, error }] = useSaveCourierMutation()
  const off = async () => { if (isLoading || (await save({ id: c.id, ...toBody(toForm(c), false) })).error) return; toast(`${c.name} is off`); onClose() }
  return (
    <Modal open onClose={onClose} title={`Switch off ${c.name}?`}>
      <div className="space-y-4 text-sm">
        <p>{c.shops ? `${c.shops} ${c.shops === 1 ? 'shop offers' : 'shops offer'} this courier.` : 'No shop offers this courier.'} Customers cannot choose it for new orders. Parcels that are already ordered still go with it.</p>
        {error && <p role="alert" className="font-semibold text-rose-700">{problemText(error)}</p>}
        <div className="flex gap-2"><button className="btn-ghost flex-1" onClick={onClose}>Back</button><button disabled={isLoading} className="btn-danger flex-1" onClick={off}>Switch off</button></div>
      </div>
    </Modal>
  )
}

function Courier({ courier: c, onChange, onOff }) {
  const { lang, toast } = useApp()
  const site = useSite()
  const [save, { isLoading, error }] = useSaveCourierMutation()
  const on = async () => { if (!isLoading && !(await save({ id: c.id, ...toBody(toForm(c), true) })).error) toast(`${c.name} is on`) }
  return (
    <li data-courier={c.name} className="card space-y-4 p-5 text-sm">
      <div className="flex flex-wrap items-start gap-2">
        <div className="min-w-0 flex-1 basis-40 break-words"><b className="text-base">{c.name}</b><div className="text-slate-500">{c.provinceIds ? site.provinces.filter((p) => c.provinceIds.includes(p.id)).map((p) => pick(p.name, lang)).join(', ') : 'All of Sri Lanka'} · {c.shops} {c.shops === 1 ? 'shop' : 'shops'}</div></div>
        <span className={`chip ${c.isActive ? 'bg-brand-50 text-brand-700' : 'bg-slate-100 text-slate-600'}`}>{c.isActive ? 'On' : 'Off'}</span>
      </div>
      <dl className="grid grid-cols-3 gap-2 text-center text-xs">{ZONES.map(([z, title]) => <div key={z} className="rounded-xl bg-slate-50 p-2"><dt className="text-slate-500">{title}</dt><dd className="font-bold">{c[`${z}Charge`] == null ? 'Does not go' : Number(c[`${z}Charge`]) ? rs(c[`${z}Charge`]) : 'Free'}</dd><dd className="text-slate-500">{c[`${z}Time`]}</dd></div>)}</dl>
      {error && <p role="alert" className="text-rose-700">{problemText(error)}</p>}
      <div className="flex gap-2"><button className="btn-outline flex-1" onClick={onChange}>Change</button><button disabled={isLoading} className="btn-ghost flex-1" onClick={c.isActive ? onOff : on}>{c.isActive ? 'Switch off…' : 'Switch on'}</button></div>
    </li>
  )
}

function List() {
  const { data, error, refetch } = useAllCouriersQuery(undefined, NEWS)
  const [open, setOpen] = useState(null) // { form: courier or null } or { off: courier }
  if (!data) return error ? <EmptyState emoji="🌧️" title="We can’t show this now" text={problemText(error)} action={<button className="btn-primary" onClick={refetch}>Try again</button>} /> : <Wait />
  const add = <button className="btn-primary" onClick={() => setOpen({ form: null })}><Plus size={16} /> Add a courier</button>
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3"><div><h1 className="text-2xl font-extrabold">Couriers</h1><p className="text-sm text-slate-500">Sellers choose from this list. The customer pays the charge that you write here.</p></div>{data.length > 0 && add}</div>
      {data.length ? <ul className="grid gap-4 lg:grid-cols-2">{data.map((c) => <Courier key={c.id} courier={c} onChange={() => setOpen({ form: c })} onOff={() => setOpen({ off: c })} />)}</ul>
        : <EmptyState emoji="🚚" title="No couriers yet" text="Add the first one, with the charges that you agreed with it." action={add} />}
      {open && ('form' in open ? <CourierModal courier={open.form} onClose={() => setOpen(null)} /> : <OffModal courier={open.off} onClose={() => setOpen(null)} />)}
    </div>
  )
}
export const AdminCouriers = () => <StaffGate role="admin" path="/admin/delivery"><List /></StaffGate>

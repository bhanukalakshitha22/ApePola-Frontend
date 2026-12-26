'use client'
import { useState } from 'react'
import { Gift } from 'lucide-react'
import { useApp } from '@/context/AppContext'
import { useSite } from '@/components/SiteData'
import { Modal } from '@/components/ui'
import { pick } from '@/lib/site'
import { problemText, useSaveAddressMutation } from '@/store/api'

const GIFT_MESSAGE_MAX = 200
const validPhone = (x) => /^(0|94)7\d{8}$/.test(x.replace(/\D/g, ''))
const Field = ({ label, className, children }) => <label className={`block ${className ?? ''}`}><span className="label">{label}</span>{children}</label>

/** "45/2 Temple Road, Kuruwita, Ratnapura" */
export function useAddressText() {
  const { lang } = useApp()
  const site = useSite()
  return (a) => [a.line, a.town, site.districtName(a.districtId, lang)].filter((x, i, all) => x && all.indexOf(x) === i).join(', ')
}

function AddressForm({ gift, start, busy, problem, onSubmit }) {
  const { lang } = useApp()
  const { provinces } = useSite()
  const [f, setF] = useState(start)
  const [wrong, setWrong] = useState('')
  const set = (patch) => setF((x) => ({ ...x, ...patch }))
  const text = (key, props) => <input required className="input" value={f[key]} onChange={(e) => set({ [key]: e.target.value })} {...props} />
  const submit = (e) => {
    e.preventDefault()
    const clean = Object.fromEntries(Object.entries(f).map(([k, v]) => [k, typeof v === 'string' ? v.trim() : v]))
    const missing = !clean.name || !clean.line || !clean.town || (!gift && !clean.label)
    const bad = missing ? 'Please fill in every field.' : !validPhone(clean.phone) ? 'Enter a Sri Lankan mobile number, like 077 123 4567.' : ''
    setWrong(bad)
    if (!bad && !busy) onSubmit({ ...clean, districtId: Number(clean.districtId) })
  }
  return (
    <form onSubmit={submit} className="grid gap-3 sm:grid-cols-2">
      {gift && <p className="text-sm text-slate-600 sm:col-span-2">You pay and get the order updates. The shop and courier contact the receiver about the delivery.</p>}
      {!gift && <Field label="Name of this address">{text('label', { maxLength: 40, placeholder: 'Home' })}</Field>}
      <Field label="Receiver’s name" className={gift ? 'sm:col-span-2' : ''}>{text('name', { maxLength: 100, autoComplete: gift ? 'off' : 'name' })}</Field>
      <Field label="Address" className="sm:col-span-2">{text('line', { maxLength: 300, placeholder: 'House number and street', autoComplete: gift ? 'off' : 'street-address' })}</Field>
      <Field label="Town / village">{text('town', { maxLength: 80 })}</Field>
      <Field label="District">
        <select required className="input" value={f.districtId} onChange={(e) => set({ districtId: e.target.value })}>
          <option value="">Choose a district</option>
          {provinces.map((p) => <optgroup key={p.id} label={pick(p.name, lang)}>{p.districts.map((d) => <option key={d.id} value={d.id}>{pick(d.name, lang)}</option>)}</optgroup>)}
        </select>
      </Field>
      <Field label={gift ? 'Receiver’s mobile number' : 'Mobile number'} className="sm:col-span-2">{text('phone', { type: 'tel', maxLength: 20, placeholder: '077 123 4567', autoComplete: gift ? 'off' : 'tel' })}</Field>
      {gift && <>
        <Field label="Gift message (optional)" className="sm:col-span-2">
          <textarea className="input" rows={2} maxLength={GIFT_MESSAGE_MAX} placeholder="Happy birthday!" value={f.message} onChange={(e) => set({ message: e.target.value })} />
          <span className="text-xs text-slate-500">{f.message.length}/{GIFT_MESSAGE_MAX}</span>
        </Field>
        <label className="flex items-center gap-2 text-sm sm:col-span-2"><input type="checkbox" className="accent-brand-600" checked={f.hidePrices} onChange={(e) => set({ hidePrices: e.target.checked })} /> Hide the price. The shop must not put a bill in the parcel.</label>
      </>}
      {(wrong || problem) && <p role="alert" className="text-sm text-rose-700 sm:col-span-2">{wrong || problem}</p>}
      <button disabled={busy} className="btn-primary sm:col-span-2">{gift ? 'Use this address' : 'Save address'}</button>
    </form>
  )
}

/** Adds or changes an address in the account. `onSaved` gets the saved address. */
export function AddressModal({ value, districtId, onClose, onSaved }) {
  const { user } = useApp()
  const [save, { isLoading, error }] = useSaveAddressMutation()
  const start = value ? { label: value.label, name: value.receiverName, phone: value.phone, line: value.line, town: value.town, districtId: value.districtId } : { label: '', name: user?.name ?? '', phone: user?.phone ?? '', line: '', town: '', districtId: districtId ?? '' }
  const submit = async ({ name, ...f }) => {
    const { data } = await save({ id: value?.id, receiverName: name, ...f })
    if (data) onSaved(value ? data.find((a) => a.id === value.id) : data.find((a) => a.label === f.label && a.line === f.line && a.receiverName === name))
  }
  return <Modal open onClose={onClose} title={value ? 'Change address' : 'Add delivery address'}><AddressForm start={start} busy={isLoading} problem={error && problemText(error)} onSubmit={submit} /></Modal>
}

/** The receiver of a gift order (CHK-08). It is only for this order, so it is not saved. */
export function GiftModal({ value, districtId, onClose, onSave }) {
  return <Modal open onClose={onClose} title="Send to someone else"><AddressForm gift start={value ?? { name: '', phone: '', line: '', town: '', districtId: districtId ?? '', message: '', hidePrices: true }} onSubmit={onSave} /></Modal>
}

/** Gift details on an order. `seller` words it for the shop that packs the parcel. */
export function GiftNote({ gift, seller = false, className = '' }) {
  if (!gift) return null
  return (
    <div className={`rounded-xl bg-sun-50 p-3 text-sm text-slate-700 ${className}`}>
      <div className="flex items-center gap-1.5 font-bold"><Gift size={15} className="shrink-0 text-sun-600" /> Gift for {gift.name}</div>
      {gift.message && <div className="mt-1 whitespace-pre-line break-words">Message: “{gift.message}”</div>}
      {gift.hidePrice && <div className="mt-1 text-xs font-semibold">{seller ? 'Do not put a bill or price in the parcel.' : 'The price is hidden from the receiver.'}</div>}
    </div>
  )
}

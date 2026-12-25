'use client'
import { useState } from 'react'
import { Gift } from 'lucide-react'
import { useApp } from '@/context/AppContext'
import { provinces, districtsOf } from '@/data/catalog'
import { Modal } from '@/components/ui'

export const GIFT_MESSAGE_MAX = 200
const validPhone = (x) => /^(0|94)\d{9}$/.test(x.replace(/\D/g, ''))
const provinceOf = (district) => provinces.find((p) => districtsOf(p).includes(district)) ?? provinces[0]
const Field = ({ label, className, children }) => <label className={`block ${className ?? ''}`}><span className="label">{label}</span>{children}</label>

/** Adds a saved address, or with `gift` takes the receiver of a gift order (CHK-08), which is not saved. */
export function AddressModal({ gift, value, district, onClose, onSave }) {
  const { toast } = useApp()
  const [f, setF] = useState(() => ({
    label: 'Office', name: '', phone: '', line: '', town: '', message: '', hidePrice: true,
    province: provinceOf(district), district: district ?? districtsOf(provinces[0])[0], ...value,
  }))
  const set = (patch) => setF((x) => ({ ...x, ...patch }))
  const text = (key, props) => <input required className="input" value={f[key]} onChange={(e) => set({ [key]: e.target.value })} {...props} />
  const submit = (e) => {
    e.preventDefault()
    const clean = Object.fromEntries(Object.entries(f).map(([k, v]) => [k, typeof v === 'string' ? v.trim() : v]))
    if (!clean.name || !clean.line || !clean.town || (!gift && !clean.label)) return toast('Please fill in every field', 'error')
    if (!validPhone(clean.phone)) return toast('Enter a Sri Lankan phone number, like 077 123 4567', 'error')
    onSave(clean)
  }
  return (
    <Modal open onClose={onClose} title={gift ? 'Send to someone else' : 'Add delivery address'}>
      <form onSubmit={submit} className="grid gap-3 sm:grid-cols-2">
        {gift && <p className="text-sm text-slate-600 sm:col-span-2">You pay and get the order updates. The shop and courier contact the receiver about the delivery.</p>}
        {!gift && <Field label="Label">{text('label', { maxLength: 30 })}</Field>}
        <Field label="Receiver’s name" className={gift ? 'sm:col-span-2' : ''}>{text('name', { maxLength: 80 })}</Field>
        <Field label="Address" className="sm:col-span-2">{text('line', { maxLength: 150, placeholder: 'House number and street' })}</Field>
        <Field label="Province"><select className="input" value={f.province} onChange={(e) => set({ province: e.target.value, district: districtsOf(e.target.value)[0] })}>{provinces.map((p) => <option key={p}>{p}</option>)}</select></Field>
        <Field label="District"><select className="input" value={f.district} onChange={(e) => set({ district: e.target.value })}>{districtsOf(f.province).map((d) => <option key={d}>{d}</option>)}</select></Field>
        <Field label="Town / village">{text('town', { maxLength: 60 })}</Field>
        <Field label={gift ? 'Receiver’s phone' : 'Mobile'}>{text('phone', { type: 'tel', maxLength: 20, placeholder: '077 123 4567' })}</Field>
        {gift && <>
          <Field label="Gift message (optional)" className="sm:col-span-2">
            <textarea className="input" rows={2} maxLength={GIFT_MESSAGE_MAX} placeholder="Happy birthday!" value={f.message} onChange={(e) => set({ message: e.target.value })} />
            <span className="text-xs text-slate-400">{f.message.length}/{GIFT_MESSAGE_MAX}</span>
          </Field>
          <label className="flex items-center gap-2 text-sm sm:col-span-2"><input type="checkbox" className="accent-brand-600" checked={f.hidePrice} onChange={(e) => set({ hidePrice: e.target.checked })} /> Hide the price. The shop must not put a bill in the parcel.</label>
        </>}
        <button className="btn-primary sm:col-span-2">{gift ? 'Use this address' : 'Save address'}</button>
      </form>
    </Modal>
  )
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

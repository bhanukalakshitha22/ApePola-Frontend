'use client'
// Parts of a return that the customer, the seller and staff share.
import { useState } from 'react'
import { useAddressText } from '@/components/address'
import { Fact, FileView } from '@/components/finance'
import { Chip } from '@/components/order'
import { fmtDate, useApp } from '@/context/AppContext'
import { isFree, rs } from '@/lib/product'
import { byName, FAULTS, moneyLook, REASONS, returnLook, stepText } from '@/lib/returns'
import { pick } from '@/lib/site'
import { usePrivateFileMutation } from '@/store/api'

const HOME = { customer: '/me', seller: '/seller', staff: '/admin' }
function Files({ r, who }) {
  const [open, setOpen] = useState(null)
  if (!r.files.length) return null
  return (
    <div>
      <h3 className="mb-2 font-bold">Photos and files</h3>
      <div className="flex flex-wrap gap-2">
        {r.files.map((f, i) => <button type="button" key={f.id} aria-pressed={open === f.id} onClick={() => setOpen(open === f.id ? null : f.id)} className={`${open === f.id ? 'btn-primary' : 'btn-outline'} px-3 py-1.5 text-xs`}>File {i + 1} · {byName({ by: f.from }, who)}</button>)}
      </div>
      {open && <div className="mt-3"><FileView key={open} useLink={usePrivateFileMutation} id={`${HOME[who]}/returns/${r.id}/files/${open}`} alt="From this return" /></div>}
    </div>
  )
}

/** The facts, the files and everything that happened. `who` is customer, seller or staff. */
export function ReturnFacts({ r, who }) {
  const { lang } = useApp()
  const where = useAddressText()
  const money = r.refund
  return (
    <div className="space-y-5 text-sm">
      <dl className="divide-y divide-slate-100">
        <Fact label="Status"><Chip look={returnLook(r, who)} /></Fact>
        <Fact label="Product">{pick(r.item.name, lang)} × {r.quantity}{r.item.optionName && <><br /><span className="font-normal text-slate-500">{r.item.optionName}</span></>}</Fact>
        <Fact label="Parcel">{r.parcel.number}</Fact>
        {who !== 'seller' && <Fact label="Shop">{r.shop.name}</Fact>}
        <Fact label="Problem">{REASONS[r.reason]}</Fact>
        {money && <Fact label={r.needsAgreement || r.waitingFor === 'support' ? 'The shop offered' : 'Money back'}>{rs(Number(money.products) + Number(money.delivery))}{!isFree(money.delivery) && <><br /><span className="font-normal text-slate-500">with {rs(money.delivery)} for the delivery</span></>}</Fact>}
        {money?.state && <Fact label="The money"><Chip look={moneyLook(money.state.status, who)} /></Fact>}
        {who !== 'customer' && r.fault && <Fact label="Caused by">{FAULTS[r.fault]}</Fact>}
        {who === 'customer' && !r.closedAt && r.sendBackTo && r.status === 'approved' && !r.needsAgreement && <Fact label="Give it back at">{r.sendBackTo.name}<br /><span className="font-normal">{where({ line: r.sendBackTo.address, districtId: r.sendBackTo.districtId })}</span></Fact>}
      </dl>
      <Files r={r} who={who} />
      <div>
        <h3 className="mb-2 font-bold">What happened</h3>
        <ol className="space-y-3">{r.history.map((h, i) => (
          <li key={i} className="border-l-2 border-brand-200 pl-3">
            <div className="text-xs text-slate-500">{fmtDate(h.at, true)}</div>
            <div className="font-semibold">{stepText(h, who)}</div>
            {h.text && <p className="whitespace-pre-line break-words text-slate-600">{h.step === 'replacement_sent' ? `Tracking number: ${h.text}` : h.text}</p>}
          </li>
        ))}</ol>
      </div>
    </div>
  )
}

/** One of a few big buttons. `options` is a list of [value, title, text]. */
export function Choice({ name, label, options, value, onChange }) {
  return (
    <fieldset>
      <legend className="label">{label}</legend>
      <div className="grid gap-2 sm:grid-cols-3">
        {options.map(([x, title, text]) => (
          <label key={x} className={`cursor-pointer rounded-xl border-2 p-3 text-sm focus-within:ring-2 focus-within:ring-brand-300 ${value === x ? 'border-brand-500 bg-brand-50' : 'border-slate-200'}`}>
            <input required type="radio" name={name} value={x} checked={value === x} onChange={() => onChange(x)} className="sr-only" />
            <b className="block">{title}</b>{text && <span className="text-xs text-slate-500">{text}</span>}
          </label>
        ))}
      </div>
    </fieldset>
  )
}

const Tick = ({ checked, onChange, children }) => <label className="flex items-start gap-2 text-sm"><input type="checkbox" className="mt-1 accent-brand-600" checked={checked} onChange={(e) => onChange(e.target.checked)} /><span>{children}</span></label>

/** How much money goes back, and if the product comes back first. The backend checks the amount again. */
export function RefundFields({ r, f, set, canSendBack }) {
  const delivery = Number(r.most.delivery)
  const amount = Number(f.amount)
  return (
    <div className="space-y-3">
      <label className="block"><span className="label">Money for the product (up to {rs(r.most.products)})</span><input required type="number" inputMode="decimal" min="0.01" step="0.01" max={r.most.products} className="input" value={f.amount} onChange={(e) => set({ amount: e.target.value })} /></label>
      {delivery > 0 && <Tick checked={f.withDelivery} onChange={(withDelivery) => set({ withDelivery })}>Also give the delivery money back ({rs(delivery)})</Tick>}
      {canSendBack && <Tick checked={f.sendBack} onChange={(sendBack) => set({ sendBack })}>The customer must give the product back first</Tick>}
      {amount > 0 && <p className="rounded-xl bg-slate-50 p-3 text-sm">The customer gets <b>{rs(amount + (f.withDelivery ? delivery : 0))}</b>.</p>}
    </div>
  )
}
/** The start of an answer form, and what the backend needs from it. */
export const emptyAnswer = (r) => ({ decision: '', amount: r.most.products, withDelivery: false, sendBack: false, fault: '', text: '', files: [] })
export function answerBody(r, f) {
  const refund = f.decision === 'refund'
  return {
    decision: f.decision, text: f.text.trim() || undefined, fault: f.fault || undefined,
    ...(refund && { withDelivery: f.withDelivery, amount: Number(f.amount) === Number(r.most.products) ? undefined : Number(f.amount) }),
    ...(f.decision !== 'refuse' && { sendBack: f.sendBack }),
  }
}

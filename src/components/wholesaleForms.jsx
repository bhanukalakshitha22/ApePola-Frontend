'use client'
// The inquiry of a buyer and the quotation of a supplier. Both are a list of products with quantities and prices.
import { useState } from 'react'
import { Plus, Receipt, Send, X } from 'lucide-react'
import { Problem } from '@/components/finance'
import { Modal } from '@/components/ui'
import { DistrictSelect, useOnce } from '@/components/wholesale'
import { useApp } from '@/context/AppContext'
import { dayIn } from '@/lib/customOrders'
import { newKey } from '@/lib/myProduct'
import { rs } from '@/lib/product'
import { useNavigate } from '@/lib/router'
import { pick } from '@/lib/site'
import { amount, DELIVERY_TERMS, numberOrNothing, offerPrice, orNothing, PAYMENT_TERMS, quoteTotal, UNITS } from '@/lib/wholesale'
import { useSellerApplicationQuery } from '@/store/api'
import { useSendInquiryMutation, useSendQuotationMutation } from '@/store/wholesale'

const OTHER = 'other'
const lineOf = (offer, quantity) => ({ key: newKey(), offerId: offer?.id ?? OTHER, name: '', unit: offer?.unit ?? 'piece', quantity: quantity ?? offer?.minQty ?? '', price: '' })
/** The backend takes the name and unit from the offer. For something else, it needs both. */
const itemOf = ({ offerId, name, unit, quantity }) => ({ ...(offerId === OTHER ? { name: name.trim(), unit: unit.trim() } : { offerId }), quantity: Number(quantity) })

function Lines({ lines, setLines, offers, priceLabel, needPrice = false }) {
  const { lang } = useApp()
  const set = (key, patch) => setLines(lines.map((x) => (x.key === key ? { ...x, ...patch } : x)))
  const choose = (x, id) => {
    const o = offers.find((y) => y.id === id)
    const quantity = x.quantity || (o?.minQty ?? '')
    set(x.key, { offerId: id, unit: o?.unit ?? x.unit, quantity, ...(needPrice && o && { price: Number(offerPrice(o, quantity) ?? o.tiers[0].unitPrice) }) })
  }
  return (
    <div className="space-y-3">
      {lines.map((x, i) => {
        const o = offers.find((y) => y.id === x.offerId)
        const list = offerPrice(o, x.quantity)
        return (
          <fieldset key={x.key} className="rounded-xl bg-slate-50 p-3">
            <legend className="sr-only">Product {i + 1}</legend>
            <div className="flex gap-2">
              <select aria-label={`Product ${i + 1}`} className="input" value={x.offerId} onChange={(e) => choose(x, e.target.value)}>
                {offers.map((y) => <option key={y.id} value={y.id}>{pick(y.name, lang)}</option>)}
                <option value={OTHER}>Something else…</option>
              </select>
              {lines.length > 1 && <button type="button" aria-label={`Remove product ${i + 1}`} className="btn-ghost p-2" onClick={() => setLines(lines.filter((y) => y !== x))}><X size={16} /></button>}
            </div>
            {!o && <input required pattern=".*\S.*" maxLength={200} aria-label={`Name of product ${i + 1}`} placeholder="What is it?" className="input mt-2" value={x.name} onChange={(e) => set(x.key, { name: e.target.value })} />}
            <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
              <label><span className="label">Quantity</span><input required type="number" min="0.001" max="10000000" step="0.001" className="input" value={x.quantity} onChange={(e) => set(x.key, { quantity: e.target.value })} /></label>
              <label><span className="label">Unit</span>{o ? <input readOnly className="input bg-slate-100" value={o.unit} /> : <select className="input" value={x.unit} onChange={(e) => set(x.key, { unit: e.target.value })}>{[...new Set([...UNITS, x.unit])].map((u) => <option key={u}>{u}</option>)}</select>}</label>
              <label className="col-span-2 sm:col-span-1"><span className="label">{priceLabel}</span><input required={needPrice} type="number" min="0.01" max="10000000" step="0.01" placeholder="Rs." className="input" value={x.price} onChange={(e) => set(x.key, { price: e.target.value })} /></label>
            </div>
            {o && x.quantity !== '' && <p className={`mt-1 text-xs ${list ? 'text-slate-500' : 'text-rose-700'}`}>{list ? `Price in the offer for this quantity: ${rs(list)} for 1 ${o.unit}` : `The smallest order in the offer is ${amount(o.minQty, o.unit)}.`}</p>}
          </fieldset>
        )
      })}
      {lines.length < 30 && <button type="button" className="btn-outline px-3 py-1.5 text-xs" onClick={() => setLines([...lines, lineOf()])}><Plus size={14} /> Add a product</button>}
    </div>
  )
}

/** The buyer asks for a price (B2B-10). It opens the chat, or continues it. */
export function InquiryForm({ supplier, offers, first, onClose }) {
  const { toast } = useApp()
  const navigate = useNavigate()
  const once = useOnce()
  const { data: app } = useSellerApplicationQuery()
  const [send, { isLoading, error }] = useSendInquiryMutation()
  const [lines, setLines] = useState(() => [lineOf(first ?? offers[0])])
  const [f, setF] = useState({ customisation: '', neededBy: '', district: null, notes: '' })
  const set = (key) => (e) => setF({ ...f, [key]: e.target.value })
  const district = f.district ?? app?.districtId ?? ''
  const submit = once(async () => {
    const { data } = await send({ supplierId: supplier.id, items: lines.map((x) => ({ ...itemOf(x), targetPrice: numberOrNothing(x.price) })), customisation: orNothing(f.customisation), neededBy: orNothing(f.neededBy), deliveryDistrictId: Number(district), notes: orNothing(f.notes) })
    if (!data) return
    toast(`We sent your inquiry to ${supplier.name}`)
    onClose()
    navigate(`/seller/b2b/messages/${data.conversationId}`)
  })
  return (
    <Modal open onClose={onClose} title={`Ask ${supplier.name} for a price`} wide>
      <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); submit() }}>
        <Lines lines={lines} setLines={setLines} offers={offers} priceLabel="Price you want (optional)" />
        <div className="grid gap-4 sm:grid-cols-2">
          <DistrictSelect required label="Deliver to (district)" value={district} onChange={set('district')} />
          <label><span className="label">Needed by (optional)</span><input type="date" min={dayIn(0)} className="input" value={f.neededBy} onChange={set('neededBy')} /></label>
          <label className="sm:col-span-2"><span className="label">Changes (optional)</span><input maxLength={1000} className="input" placeholder="Size, colour, your logo, packing…" value={f.customisation} onChange={set('customisation')} /></label>
          <label className="sm:col-span-2"><span className="label">Anything else (optional)</span><textarea rows={2} maxLength={2000} className="input" value={f.notes} onChange={set('notes')} /></label>
        </div>
        <Problem error={error} />
        <div className="flex justify-end gap-2"><button type="button" className="btn-ghost" onClick={onClose}>Cancel</button><button disabled={isLoading} className="btn-primary"><Send size={15} /> {isLoading ? 'Sending…' : 'Send inquiry'}</button></div>
      </form>
    </Modal>
  )
}

/** The supplier's answer (B2B-11). `inquiry` or `request` fills the products in. */
export function QuotationForm({ chat, inquiry, request, last, offers, onClose }) {
  const { toast } = useApp()
  const once = useOnce()
  const [send, { isLoading, error }] = useSendQuotationMutation()
  const [lines, setLines] = useState(() => {
    const from = last?.items ?? inquiry?.items ?? (request ? [{ name: request.item, unit: request.unit, quantity: request.quantity, targetPrice: request.targetPrice }] : [])
    if (!from.length) return [lineOf(offers[0])]
    return from.map((i) => {
      const o = offers.find((x) => x.id === i.offerId)
      return { key: newKey(), offerId: o?.id ?? OTHER, name: o ? '' : i.name, unit: o?.unit ?? i.unit, quantity: i.quantity, price: Number(i.unitPrice ?? i.targetPrice ?? offerPrice(o, i.quantity) ?? 0) || '' }
    })
  })
  const [f, setF] = useState({
    delivery: Number(last?.deliveryCharge ?? 0), days: last?.productionDays ?? offers.find((o) => o.id === lines[0].offerId)?.productionDays ?? '', payment: last?.paymentTerms ?? PAYMENT_TERMS[1], terms: last?.deliveryTerms ?? DELIVERY_TERMS[0], notes: last?.notes ?? '', until: dayIn(14),
  })
  const set = (key) => (e) => setF({ ...f, [key]: e.target.value })
  const total = quoteTotal(lines.map((x) => ({ unitPrice: x.price, quantity: x.quantity })), f.delivery)
  const submit = once(async () => {
    const { error: no } = await send({
      id: chat.id, inquiryId: inquiry?.id, items: lines.map((x) => ({ ...itemOf(x), unitPrice: Number(x.price) })), deliveryCharge: Number(f.delivery) || 0, productionDays: Number(f.days),
      paymentTerms: f.payment.trim(), deliveryTerms: f.terms.trim(), notes: orNothing(f.notes), validUntil: f.until,
    })
    if (no) return
    toast('Your quotation is sent')
    onClose()
  })
  return (
    <Modal open onClose={onClose} title={`Quotation for ${chat.with.name}`} wide>
      <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); submit() }}>
        {last?.status === 'open' && <p className="rounded-xl bg-sun-50 p-3 text-sm">This replaces quotation {last.number}.</p>}
        <Lines lines={lines} setLines={setLines} offers={offers} priceLabel="Price for one (Rs.)" needPrice />
        <div className="grid gap-4 sm:grid-cols-3">
          <label><span className="label">Delivery (Rs.)</span><input required type="number" min="0" max="10000000" step="0.01" className="input" value={f.delivery} onChange={set('delivery')} /></label>
          <label><span className="label">Days to make it</span><input required type="number" min="0" max="365" className="input" value={f.days} onChange={set('days')} /></label>
          <label><span className="label">Last day to accept</span><input required type="date" min={dayIn(0)} className="input" value={f.until} onChange={set('until')} /></label>
          <label className="sm:col-span-3"><span className="label">How the buyer pays you</span><input required pattern=".*\S.*" maxLength={300} list="payment-terms" className="input" value={f.payment} onChange={set('payment')} /></label>
          <label className="sm:col-span-3"><span className="label">How it is delivered</span><input required pattern=".*\S.*" maxLength={300} list="delivery-terms" className="input" value={f.terms} onChange={set('terms')} /></label>
          <label className="sm:col-span-3"><span className="label">Notes (optional)</span><textarea rows={2} maxLength={2000} className="input" value={f.notes} onChange={set('notes')} /></label>
        </div>
        <datalist id="payment-terms">{PAYMENT_TERMS.map((x) => <option key={x} value={x} />)}</datalist>
        <datalist id="delivery-terms">{DELIVERY_TERMS.map((x) => <option key={x} value={x} />)}</datalist>
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-brand-50 p-4"><span className="text-sm text-slate-600">Total, with delivery<span className="block text-xs text-brand-700">ApePola takes no commission. The buyer pays you directly.</span></span><b className="text-2xl font-extrabold text-brand-800">{rs(total)}</b></div>
        <Problem error={error} />
        <div className="flex justify-end gap-2"><button type="button" className="btn-ghost" onClick={onClose}>Cancel</button><button disabled={isLoading || !total} className="btn-primary"><Receipt size={15} /> {isLoading ? 'Sending…' : 'Send quotation'}</button></div>
      </form>
    </Modal>
  )
}

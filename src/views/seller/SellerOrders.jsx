'use client'
import { useState } from 'react'
import { CalendarClock, Check, Clock, Eye, Image, KeyRound, Phone, Printer, Search, Send, Store, Truck, X } from 'lucide-react'
import { GiftNote, useAddressText } from '@/components/address'
import { Chip, NEWS, useNewTab, Wait } from '@/components/order'
import { Pages } from '@/components/Pages'
import { ShopGate } from '@/components/ShopGate'
import { ProductPicture } from '@/components/shop'
import { EmptyState, Modal } from '@/components/ui'
import { fmtDate, useApp } from '@/context/AppContext'
import { dayText } from '@/data/availability'
import { canSellerCancel, isDone, saleDelivery, saleLook, saleReason, SALE_TABS } from '@/lib/order'
import { isFree, rs } from '@/lib/product'
import { pick } from '@/lib/site'
import { useSearchParams } from '@/lib/router'
import { problemText, useMoveSaleMutation, usePackingSlipMutation, useSaleProofMutation, useSalesQuery } from '@/store/api'

const small = 'px-3 py-1.5 text-xs'
const problem = (error) => (error.data?.code === 'STATUS' ? 'This order has just changed. Please look at it again.' : problemText(error))
const lastReason = (p, status) => p.history.findLast((h) => h.status === status)?.reason

/** The windows that ask for something before a step. `body` is sent to the backend. */
const ASK = {
  reject: { title: 'Reject this order?', text: 'The customer gets all the money back. This cannot be undone.', label: 'Why? The customer sees this.', field: 'reason', button: 'Reject the order', danger: true, done: 'The order is rejected' },
  cancel: { title: 'Cancel this order?', text: 'The customer gets the money back. This cannot be undone.', label: 'Why? The customer sees this.', field: 'reason', button: 'Cancel the order', danger: true, done: 'The order is cancelled' },
  'refuse-cancel': { title: 'Keep this order?', text: 'The customer asked to cancel. Tell them why you can’t.', label: 'Why? The customer sees this.', field: 'reason', button: 'Keep the order', done: 'We told the customer' },
  failed: { title: 'The delivery did not work', text: 'You can try again. After 2 failed deliveries, you can cancel the order.', label: 'What happened? The customer sees this.', field: 'reason', button: 'Save', done: 'Saved. You can send it again.' },
  send: { title: 'Hand over to the courier', text: 'Give the parcel to the courier, then enter the number from the receipt. The customer sees it.', label: 'Tracking number', field: 'trackingNumber', button: 'It is on the way', done: 'We told the customer' },
}

function AskModal({ step, parcel: p, onClose }) {
  const a = ASK[step]
  const { toast } = useApp()
  const [move, { isLoading, error }] = useMoveSaleMutation()
  const [value, setValue] = useState((step === 'send' && p.delivery.trackingNumber) || '')
  const submit = async (e) => {
    e.preventDefault()
    if (isLoading || !value.trim()) return
    if ((await move({ id: p.id, step, [a.field]: value.trim() })).error) return
    toast(a.done)
    onClose()
  }
  const input = { required: true, className: 'input', value, onChange: (e) => setValue(e.target.value) }
  return (
    <Modal open onClose={onClose} title={a.title}>
      <form className="space-y-4" onSubmit={submit}>
        <p className="text-sm text-slate-600">{step === 'send' && p.delivery.courier && <b>{p.delivery.courier}. </b>}{a.text}</p>
        <label className="block"><span className="label">{a.label}</span>{a.field === 'reason' ? <textarea {...input} rows={3} maxLength={500} /> : <input {...input} maxLength={60} />}</label>
        {error && <p role="alert" className="text-sm text-rose-700">{problem(error)}</p>}
        <button disabled={isLoading} className={`${a.danger ? 'btn-danger' : 'btn-primary'} w-full`}>{a.button}</button>
      </form>
    </Modal>
  )
}

/** Proof that the customer has the parcel (DEL-06, DEL-07). A pickup always needs the code. */
function DeliveredModal({ parcel: p, onClose }) {
  const pickup = p.delivery.method === 'pickup'
  const { toast } = useApp()
  const [move, { isLoading, error }] = useMoveSaleMutation()
  const [proof, setProof] = useState('code')
  const [value, setValue] = useState('')
  const [file, setFile] = useState(null)
  const choose = (x) => { setProof(x); setValue('') }
  const submit = async (e) => {
    e.preventDefault()
    if (isLoading) return
    const body = { code: { code: value }, photo: { file }, name: { receivedBy: value.trim() } }[proof]
    if (!Object.values(body)[0]) return
    if ((await move({ id: p.id, step: 'delivered', ...body })).error) return
    toast(pickup ? 'Picked up. Well done!' : 'Delivered. Well done!')
    onClose()
  }
  return (
    <Modal open onClose={onClose} title={pickup ? 'Customer pickup' : 'Delivered'}>
      <form className="space-y-4" onSubmit={submit}>
        {!pickup && (
          <fieldset className="grid grid-cols-3 gap-2">
            <legend className="label">How can you show that it arrived?</legend>
            {[['code', 'Customer’s code'], ['photo', 'Photo'], ['name', 'Receiver’s name']].map(([x, label]) => (
              <label key={x} className={`cursor-pointer rounded-xl border p-3 text-center text-sm font-semibold ${proof === x ? 'border-brand-500 bg-brand-50 text-brand-800' : 'border-slate-200 text-slate-600'}`}><input type="radio" name="proof" value={x} checked={proof === x} onChange={() => choose(x)} className="sr-only" />{label}</label>
            ))}
          </fieldset>
        )}
        {proof === 'code' && <label className="block"><span className="label">4-digit code</span><input required autoFocus inputMode="numeric" autoComplete="off" pattern="\d{4}" maxLength={4} title="4 digits" value={value} onChange={(e) => setValue(e.target.value.replace(/\D/g, ''))} className="input text-center font-mono text-2xl tracking-[0.5em]" /><span className="mt-1 block text-xs text-slate-500">Ask the {p.gift ? 'receiver' : 'customer'} for it. It is in their order on ApePola.</span></label>}
        {proof === 'photo' && <label className="block"><span className="label">Photo of the parcel at the door</span><input required type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => setFile(e.target.files[0] ?? null)} className="input" /><span className="mt-1 block text-xs text-slate-500">Up to 5 MB. The customer can see it.</span></label>}
        {proof === 'name' && <label className="block"><span className="label">Who took the parcel?</span><input required maxLength={100} value={value} onChange={(e) => setValue(e.target.value)} className="input" /></label>}
        {error && <p role="alert" className="text-sm text-rose-700">{problem(error)}</p>}
        <button disabled={isLoading} className="btn-primary w-full">{isLoading ? 'Saving…' : pickup ? 'Hand it over' : 'Confirm delivered'}</button>
      </form>
    </Modal>
  )
}

const Line = ({ label, value, className = '' }) => <div className={`flex justify-between gap-4 ${className}`}><span>{label}</span><span>{value}</span></div>

function DetailsModal({ parcel: p, onClose }) {
  return (
    <Modal open onClose={onClose} title={`Order ${p.number}`}>
      <div className="space-y-5 text-sm">
        <div className="space-y-1 rounded-xl border border-slate-100 p-4">
          <Line label="Products" value={rs(p.productsTotal)} />
          <Line label="Delivery, paid to you" value={isFree(p.deliveryCharge) ? 'Free' : `+ ${rs(p.deliveryCharge)}`} />
          <Line label={`ApePola commission (${Number(p.commissionRate)}%)`} value={`− ${rs(p.commission)}`} className="text-rose-600" />
          <Line label={p.status === 'cancelled' ? 'You would have earned' : 'You earn'} value={rs(p.earnings)} className="border-t border-slate-100 pt-1 font-bold text-brand-700" />
          {p.delivery.method === 'courier' && <p className="pt-1 text-xs text-slate-500">You pay the courier from the delivery money.</p>}
        </div>
        <div>
          <h4 className="mb-2 font-bold">What happened</h4>
          <ol className="space-y-2">{p.history.map((h, i) => <li key={i} className="flex gap-3"><span className="w-36 shrink-0 text-xs text-slate-500">{fmtDate(h.at, true)}</span><span className="min-w-0 break-words"><b>{saleLook({ ...p, status: h.status }).label}</b>{h.reason && <><br />{saleReason(h.reason)}</>}</span></li>)}</ol>
        </div>
      </div>
    </Modal>
  )
}

function Sale({ parcel: p, onAsk }) {
  const { lang, toast } = useApp()
  const where = useAddressText()
  const openTab = useNewTab()
  const [move, moving] = useMoveSaleMutation()
  const [getSlip, slip] = usePackingSlipMutation()
  const [getPhoto, photo] = useSaleProofMutation()
  const d = p.delivery
  const pickup = d.method === 'pickup'
  const open = !isDone(p) && p.status !== 'cancelled'
  const go = async (step, message, body) => {
    const { error } = await move({ id: p.id, step, ...body })
    toast(error ? problem(error) : message, error ? 'error' : 'success')
  }
  const why = p.status === 'cancelled' && lastReason(p, 'cancelled')
  const failed = p.status === 'delivery_failed' && lastReason(p, 'delivery_failed')
  const busy = moving.isLoading
  const step = (label, Icon, onClick, look = 'btn-primary') => <button disabled={busy} className={`${look} ${small}`} onClick={onClick}><Icon size={14} /> {label}</button>
  return (
    <article className="card p-5" data-sale={p.number}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2"><h2 className="font-bold">{p.number}</h2><Chip look={saleLook(p)} /></div>
          <p className="mt-1 text-xs text-slate-500">{fmtDate(p.placedAt, true)} · {saleDelivery(d)}</p>
        </div>
        <div className="sm:text-right"><div className="text-lg font-extrabold text-brand-800">{rs(p.productsTotal)}</div>{p.status !== 'cancelled' && <div className="text-xs text-slate-500">You earn {rs(p.earnings)}{!isFree(p.deliveryCharge) && ' with delivery'}</div>}</div>
      </div>

      <ul className="mt-4 flex flex-wrap gap-2">
        {p.items.map((i) => <li key={i.id} className="flex items-center gap-2 rounded-xl bg-slate-50 py-1.5 pl-1.5 pr-3 text-sm"><ProductPicture src={i.imageUrl} className="h-10 w-10 shrink-0 rounded-lg" size="text-base" /><span>{pick(i.name, lang)}{i.optionName && <span className="text-slate-500"> ({i.optionName})</span>} <b>× {i.quantity}</b></span></li>)}
      </ul>

      <div className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
        <div className="min-w-0 break-words"><div className="text-xs text-slate-500">{pickup ? 'Who picks it up' : 'Send to'}</div><div className="font-semibold">{p.customer.name}</div>{p.customer.line && <div>{where(p.customer)}</div>}{p.customer.phone && <a href={`tel:+${p.customer.phone}`} className="inline-flex items-center gap-1 text-brand-700 hover:underline"><Phone size={13} /> +{p.customer.phone}</a>}</div>
        <div className="min-w-0 break-words">
          {pickup && d.pickup && <><div className="text-xs text-slate-500">Pickup place</div><div className="font-semibold">{d.pickup.name}</div><div>{d.pickup.address}</div></>}
          {d.trackingNumber && <><div className="text-xs text-slate-500">Tracking number</div><div className="font-mono font-semibold">{d.trackingNumber}</div></>}
          {isDone(p) && <div className="text-slate-600">{fmtDate(p.deliveredAt, true)}{d.receivedBy && ` · Received by ${d.receivedBy}`}</div>}
          {p.status === 'delivered' && p.returnUntil && <div className="text-xs text-slate-500">The customer can ask for a return until {fmtDate(p.returnUntil, true)}.</div>}
        </div>
      </div>

      {p.gift && <><GiftNote gift={{ name: p.customer.name, message: p.gift.message, hidePrice: p.gift.hidePrices }} seller className="mt-3" /><p className="mt-1 text-xs text-slate-500">Bought by {p.gift.buyerName}</p></>}
      {p.note && <p className="mt-3 break-words rounded-xl bg-slate-50 p-3 text-sm">Customer’s note: {p.note}</p>}
      {p.answerBefore && <p className="mt-3 flex items-center gap-2 text-sm font-semibold text-sun-600"><Clock size={14} className="shrink-0" /> Answer before {fmtDate(p.answerBefore, true)}. After that, the order is cancelled.</p>}
      {p.readyBy && ['placed', 'preparing'].includes(p.status) && <p className="mt-3 flex items-center gap-2 text-sm text-slate-700"><CalendarClock size={14} className="shrink-0" /> The customer expects it ready from <b>{dayText(p.readyBy, lang)}</b></p>}
      {failed && <p className="mt-3 rounded-xl bg-rose-50 p-3 text-sm text-rose-700">Delivery failed {d.failedAttempts === 1 ? 'once' : `${d.failedAttempts} times`}: {failed}</p>}
      {why && <p className="mt-3 break-words text-sm text-slate-600">{saleReason(why)}</p>}
      {p.cancelRequest && open && (
        <div className="mt-3 rounded-xl bg-sun-50 p-3 text-sm text-slate-700" data-cancel-request>
          <p className="break-words"><b>The customer asks to cancel:</b> {p.cancelRequest.reason}</p>
          {p.status === 'out_for_delivery' && <p className="mt-1">It is already on the way, so you can’t cancel it now.</p>}
          <div className="mt-2 flex flex-wrap gap-2">
            {canSellerCancel(p) && step('Agree and cancel', X, () => window.confirm('Cancel this order? The customer gets the money back.') && go('cancel', 'The order is cancelled', { reason: 'BY_CUSTOMER' }), 'btn-danger')}
            {step('Keep the order', Check, () => onAsk('refuse-cancel', p), 'btn-outline')}
          </div>
        </div>
      )}

      <div className="mt-4 flex flex-wrap justify-end gap-2 border-t border-slate-100 pt-4">
        <button className={`btn-ghost ${small}`} onClick={() => onAsk('details', p)}><Eye size={14} /> Details</button>
        {p.status !== 'cancelled' && <button disabled={slip.isLoading} className={`btn-ghost ${small}`} onClick={() => openTab(() => getSlip({ id: p.id, language: lang }))}><Printer size={14} /> Packing slip</button>}
        {d.proof === 'photo' && <button disabled={photo.isLoading} className={`btn-ghost ${small}`} onClick={() => openTab(() => getPhoto(p.id))}><Image size={14} /> See the photo</button>}
        {p.status === 'placed' && <>{step('Reject', X, () => onAsk('reject', p), 'btn-danger')}{step('Accept order', Check, () => go('accept', 'Accepted. You can prepare it now.'))}</>}
        {open && !p.cancelRequest && canSellerCancel(p) && step('Cancel', X, () => onAsk('cancel', p), 'btn-ghost text-rose-600')}
        {p.status === 'preparing' && pickup && step('Ready to pick up', Store, () => go('ready', 'We told the customer that it is ready'))}
        {['preparing', 'delivery_failed'].includes(p.status) && !pickup && (d.method === 'courier'
          ? step(failed ? 'Send again' : 'Hand to courier', Truck, () => onAsk('send', p))
          : step(failed ? 'Send again' : 'Send it out', Send, () => go('send', 'We told the customer that it is on the way')))}
        {p.status === 'ready_for_pickup' && step('Hand over with code', KeyRound, () => onAsk('delivered', p))}
        {p.status === 'out_for_delivery' && <>{step('Delivery failed', X, () => onAsk('failed', p), 'btn-ghost text-rose-600')}{step('Delivered', Check, () => onAsk('delivered', p))}</>}
      </div>
    </article>
  )
}

function Sales() {
  const [params, setParams] = useSearchParams()
  const status = params.get('status') ?? ''
  const q = params.get('q') ?? ''
  const page = Math.max(1, Number(params.get('page')) || 1)
  const [text, setText] = useState(q)
  const [ask, setAsk] = useState(null) // { step, parcel }
  const { data, currentData, error, refetch } = useSalesQuery({ page, size: 10, ...(status && { status }), ...(q && { q }) }, { ...NEWS, pollingInterval: 30_000 })
  const show = (next) => setParams(Object.fromEntries(Object.entries({ status, q, ...next }).filter(([, v]) => v)))
  if (!data) return error ? <EmptyState emoji="🌧️" title="We can’t show this now" text={problemText(error)} action={<button className="btn-primary" onClick={refetch}>Try again</button>} /> : <Wait />
  const all = Object.values(data.counts).reduce((n, x) => n + x, 0)
  const Window = ask && (ask.step === 'details' ? DetailsModal : ask.step === 'delivered' ? DeliveredModal : AskModal)
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold">Orders</h1>
        <form className="relative w-full sm:w-64" onSubmit={(e) => { e.preventDefault(); show({ q: text.trim().toUpperCase().replace(/[^A-Z0-9-]/g, '') }) }}>
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input type="search" aria-label="Order number" placeholder="Order number, like ORD-10001" maxLength={30} value={text} onChange={(e) => { setText(e.target.value); if (!e.target.value) show({ q: '' }) }} className="input py-2 pl-9" />
        </form>
      </div>
      <div className="no-scrollbar flex gap-2 overflow-x-auto" role="group" aria-label="Show orders">
        {[['', 'All'], ...SALE_TABS].map(([key, label]) => (
          <button key={key} aria-pressed={status === key} onClick={() => show({ status: key })} className={`shrink-0 rounded-full px-4 py-2 text-sm font-semibold ${status === key ? 'bg-brand-600 text-white' : 'bg-white text-slate-600 ring-1 ring-slate-200'}`}>{label} <span className="ml-1 opacity-70">{key ? data.counts[key] ?? 0 : all}</span></button>
        ))}
      </div>
      <div className={`grid gap-4 ${currentData ? '' : 'opacity-60'}`} aria-busy={!currentData}>
        {data.items.map((p) => <Sale key={p.id} parcel={p} onAsk={(step, parcel) => setAsk({ step, parcel })} />)}
        {!data.items.length && <EmptyState emoji="📦" title={all ? 'No orders here' : 'No orders yet'} text={all ? '' : 'When a customer pays, the order comes here and we send you a message.'} />}
      </div>
      <Pages list={data} />
      {ask && <Window step={ask.step} parcel={ask.parcel} onClose={() => setAsk(null)} />}
    </div>
  )
}

export function SellerOrders() {
  return <ShopGate path="/seller/orders" text="Log in to see the orders of your shop."><Sales /></ShopGate>
}

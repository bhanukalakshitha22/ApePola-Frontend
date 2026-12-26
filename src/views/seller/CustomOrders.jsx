'use client'
// Seller: answer custom order requests with an offer, a question, or a no.
import { useEffect, useRef, useState } from 'react'
import { skipToken } from '@reduxjs/toolkit/query/react'
import { OfferCard, RequestFacts, RequestHistory } from '@/components/customOrders'
import { Fact, Tabs } from '@/components/finance'
import { Chip, NEWS, Wait } from '@/components/order'
import { Pages } from '@/components/Pages'
import { ProductPicture } from '@/components/shop'
import { ShopGate } from '@/components/ShopGate'
import { EmptyState, Modal } from '@/components/ui'
import { fmtDate, useApp } from '@/context/AppContext'
import { dayText } from '@/data/availability'
import { dayIn, requestLook, SHOP_REASONS } from '@/lib/customOrders'
import { rs } from '@/lib/product'
import { Link, useParams, useSearchParams } from '@/lib/router'
import { pick } from '@/lib/site'
import {
  problemText, useCouriersQuery, useCustomRequestQuery, useCustomRequestsQuery, useDeliveryPreviewQuery, useMoveCustomRequestMutation, useMyCustomSettingsQuery, useMyProductQuery, useOfferPreviewQuery, useSellerStoreQuery,
} from '@/store/api'

const HOME = '/seller/custom-orders'
const TABS = [['seller', 'To answer'], ['customer', 'Waiting for the customer'], ['nobody', 'Closed']]
const Trouble = ({ error, retry }) => ([400, 404].includes(error.status)
  ? <EmptyState emoji="🔎" title="We can’t find this request" action={<Link to={HOME} className="btn-primary">All custom orders</Link>} />
  : <EmptyState emoji="🌧️" title="We can’t show this now" text={problemText(error)} action={<button className="btn-primary" onClick={retry}>Try again</button>} />)

function List() {
  const { lang } = useApp()
  const [params, setParams] = useSearchParams()
  const tab = TABS.some(([x]) => x === params.get('show')) ? params.get('show') : 'seller'
  const page = Math.max(1, Number(params.get('page')) || 1)
  const { data, currentData, error, refetch } = useCustomRequestsQuery({ who: 'seller', waitingFor: tab, page, size: 20 }, { ...NEWS, pollingInterval: 30_000 })
  if (!data) return error ? <Trouble error={error} retry={refetch} /> : <Wait />
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3"><div><h1 className="text-2xl font-extrabold">Custom orders</h1><p className="text-sm text-slate-600">Customers ask for special products. You choose the products in “Products”.</p></div><Link to="/seller/products" className="btn-outline">My products</Link></div>
      <Tabs label="Show requests" tabs={TABS} value={tab} counts={data.counts} onChange={(x) => setParams(x === 'seller' ? {} : { show: x })} />
      <div className={currentData ? '' : 'opacity-60'} aria-busy={!currentData}>
        {data.items.length ? (
          <ul className="card divide-y divide-slate-100">
            {data.items.map((r) => (
              <li key={r.id} data-request={r.number}>
                <Link to={`${HOME}/${r.id}`} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-4 hover:bg-slate-50">
                  <ProductPicture src={r.product.imageUrl} className="h-12 w-12 shrink-0 rounded-xl" size="text-2xl" />
                  <span className="min-w-0 flex-1 basis-48"><b className="block break-words">{pick(r.product.name, lang)} × {r.quantity.toLocaleString('en-LK')}</b><span className="text-xs text-slate-500">{r.number} · {r.customer.name} · needed by {dayText(r.neededBy)}</span></span>
                  <Chip look={requestLook(r, 'seller')} />
                </Link>
              </li>
            ))}
          </ul>
        ) : <EmptyState emoji="📭" title={tab === 'seller' ? 'Nothing to answer' : 'Nothing here'} />}
      </div>
      <Pages list={data} />
    </div>
  )
}

/** The value, but only after nobody typed for a moment. */
function useCalm(value, ms = 400) {
  const [calm, setCalm] = useState(value)
  useEffect(() => { const t = setTimeout(() => setCalm(value), ms); return () => clearTimeout(t) }, [value, ms])
  return calm
}

/** Every way to deliver. The charge for this district comes from the shop's delivery settings, and can be changed. */
function useWays(districtId) {
  const { data: usual, isLoading } = useDeliveryPreviewQuery(districtId)
  const { data: couriers } = useCouriersQuery()
  const { data: store } = useSellerStoreQuery()
  if (isLoading || !couriers || !store) return null
  const find = (key) => usual?.find((o) => o.key === key)
  const way = (key, label) => ({ key, label, charge: find(key) ? String(Number(find(key).charge)) : '', time: find(key)?.time ?? '', usual: !!find(key) })
  return [way('own', 'We deliver it'), ...couriers.map((c) => way(`courier:${c.id}`, `Courier: ${c.name}`)), ...store.pickupLocations.map((p) => ({ ...way(`pickup:${p.id}`, `Customer picks it up: ${p.name}`), charge: '0' }))]
}

function OfferForm({ r, first, ways, busy, onSend, onClose }) {
  const o = r.offer
  const oldWay = o && (o.delivery.method === 'own' ? 'own' : ways.find((w) => (o.delivery.pickup ? w.key === `pickup:${o.delivery.pickup.id}` : w.label === `Courier: ${o.delivery.courier}`))?.key)
  const [f, setF] = useState(() => {
    const way = ways.find((w) => w.key === oldWay) ?? ways.find((w) => w.usual) ?? ways[0]
    const same = way.key === oldWay
    return {
      name: o?.name ?? first.name, customization: o?.customization ?? r.options.join(', '), quantity: r.quantity, unitPrice: o ? String(Number(o.unitPrice)) : first.price, preparationDays: o?.preparationDays ?? first.days,
      way: way.key, deliveryCharge: same ? String(Number(o.delivery.charge)) : way.charge, deliveryTime: same ? o.delivery.time ?? '' : way.time, validUntil: dayIn(7), note: o?.note ?? '',
    }
  })
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }))
  const [method, place] = f.way.split(':')
  const pickup = method === 'pickup'
  const body = {
    name: f.name.trim(), customization: f.customization.trim(), quantity: Number(f.quantity), unitPrice: Number(f.unitPrice), preparationDays: Number(f.preparationDays), deliveryMethod: method, ...(method === 'courier' && { courierId: place }), ...(pickup && { pickupLocationId: place }),
    deliveryCharge: pickup ? 0 : Number(f.deliveryCharge), validUntil: f.validUntil, deliveryTime: f.deliveryTime.trim() || undefined, note: f.note.trim() || undefined,
  }
  const full = f.unitPrice !== '' && body.unitPrice > 0 && body.quantity >= 1 && f.preparationDays !== '' && (pickup || f.deliveryCharge !== '') && !!f.validUntil
  // The texts change no price, so they don't start a new question.
  const calm = useCalm(full ? JSON.stringify({ id: r.id, ...body, name: '-', customization: '-', note: undefined, deliveryTime: undefined }) : '')
  const { currentData: sum, error } = useOfferPreviewQuery(calm ? JSON.parse(calm) : skipToken)
  const ready = f.preparationDays !== '' && dayIn(body.preparationDays)
  const text = (k, label, props, className = '') => <label className={`block ${className}`}><span className="label">{label}</span><input className="input" value={f[k]} onChange={set(k)} {...props} /></label>
  const submit = (e) => { e.preventDefault(); if (body.name && body.customization) onSend(body) }
  return (
    <form onSubmit={submit} className="card space-y-4 p-5" data-offer-form>
      <h2 className="text-lg font-bold">{o ? 'Make a new offer' : 'Make an offer'}</h2>
      <div className="grid gap-4 sm:grid-cols-2">
        {text('name', 'Name of the product', { required: true, maxLength: 120 })}
        {text('customization', 'What do you change?', { required: true, maxLength: 2000, placeholder: 'e.g. Wedding tags with two names' })}
        {text('quantity', 'How many', { required: true, type: 'number', min: 1, max: 100000 })}
        {text('unitPrice', 'Price for one (Rs.)', { required: true, type: 'number', min: 0.01, max: 10000000, step: 0.01, inputMode: 'decimal' })}
        {text('preparationDays', 'Days you need after the payment', { required: true, type: 'number', min: 0, max: 365 })}
        {text('validUntil', 'Last day to accept and pay', { required: true, type: 'date', min: dayIn(), max: dayIn(90) })}
        <label className="block"><span className="label">Delivery</span><select className="input" value={f.way} onChange={(e) => { const w = ways.find((x) => x.key === e.target.value); setF((x) => ({ ...x, way: w.key, deliveryCharge: w.charge, deliveryTime: w.time })) }}>{ways.map((w) => <option key={w.key} value={w.key}>{w.label}</option>)}</select></label>
        {pickup ? <p className="self-end rounded-xl bg-slate-50 p-3 text-sm">Pickup is free.</p> : text('deliveryCharge', 'Delivery charge (Rs.)', { required: true, type: 'number', min: 0, max: 1000000, step: 0.01, inputMode: 'decimal' })}
        {!pickup && text('deliveryTime', 'Delivery time (if you want)', { maxLength: 100, placeholder: 'e.g. 1 to 2 days' })}
        <label className="block sm:col-span-2"><span className="label">A message for the customer (if you want)</span><textarea rows={2} maxLength={1000} className="input" value={f.note} onChange={set('note')} /></label>
      </div>
      {ready && <p role="status" className={`rounded-xl p-3 text-sm ${ready > r.neededBy ? 'bg-rose-50 text-rose-700' : 'bg-brand-50 text-brand-800'}`}>If the customer pays today, it is ready on <b>{dayText(ready)}</b>. They need it by <b>{dayText(r.neededBy)}</b>.{ready > r.neededBy && ' That is too late.'}</p>}
      <div className="rounded-xl bg-slate-50 px-4 py-2 text-sm" aria-live="polite" data-earnings>
        {error ? <p role="alert" className="py-2 text-rose-700">{problemText(error)}</p> : !sum ? <p className="py-2 text-slate-500">{full ? 'Counting…' : 'Fill in the price and the delivery. Then you see what you earn.'}</p> : (
          <>
            <dl className="divide-y divide-slate-200"><Fact label="The customer pays">{rs(sum.total)}</Fact><Fact label={`ApePola commission (${Number(sum.commissionRate)}% of the products)`}>− {rs(sum.commission)}</Fact><Fact label="You earn"><span className="text-brand-800">{rs(sum.earnings)}</span></Fact></dl>
            <p className="pb-2 text-xs text-slate-500">The fee of the payment company also comes off, after the customer pays.</p>
          </>
        )}
      </div>
      <div className="flex justify-end gap-2">{onClose && <button type="button" className="btn-ghost" onClick={onClose}>Back</button>}<button disabled={busy || !!error} className="btn-primary">{busy ? 'Sending…' : 'Send the offer'}</button></div>
    </form>
  )
}
/** Waits for everything that the form starts with. */
function Offer({ r, ...rest }) {
  const { lang } = useApp()
  const ways = useWays(r.to.districtId)
  const product = useMyProductQuery(r.product.id)
  const settings = useMyCustomSettingsQuery(r.product.id)
  if (!ways || product.isLoading || settings.isLoading) return <Wait />
  const p = product.data
  return <OfferForm r={r} ways={ways} first={{ name: pick(r.product.name, lang), price: p ? String(Number(p.discountPrice ?? p.price)) : '', days: settings.data?.usualDays ?? 7 }} {...rest} />
}

function Request({ id }) {
  const { lang, toast } = useApp()
  const { data: r, error, refetch } = useCustomRequestQuery({ who: 'seller', id }, { ...NEWS, pollingInterval: 20_000 })
  const [move, { isLoading: busy, error: no }] = useMoveCustomRequestMutation()
  const [mode, setMode] = useState('') // offer | question | reject
  const [text, setText] = useState('')
  const working = useRef(false)
  if (!r) return error ? <Trouble error={error} retry={refetch} /> : <Wait />
  const run = async (step, body, done) => {
    if (working.current) return
    working.current = true
    const x = await move({ who: 'seller', id, step, ...body })
    working.current = false
    if (x.error) return
    setMode('')
    setText('')
    toast(done)
  }
  const s = r.status
  const words = {
    question: 'We wait for the customer’s answer. You can also send an offer now.', awaiting_customer: 'The customer looks at your offer. You can still send a better one.', offer_expired: 'The customer did not take your offer in time. You can send a new one.',
    waiting_payment: 'The customer accepted. Please wait for the payment before you start.', order_created: 'The customer paid. You find it in your orders.', offer_rejected: 'The customer did not want this offer.', cancelled: 'The customer cancelled this request.', rejected: 'You said no to this request.',
  }[s]
  const canOffer = ['waiting_seller', 'question', 'awaiting_customer', 'offer_expired'].includes(s)
  const open = (m) => { setText(''); setMode(m) }
  return (
    <div className="space-y-5">
      <div>
        <Link to={HOME} className="text-xs font-semibold text-brand-700">← All custom orders</Link>
        <div className="mt-1 flex flex-wrap items-start justify-between gap-3"><h1 className="min-w-0 break-words text-2xl font-extrabold">{pick(r.product.name, lang)} × {r.quantity.toLocaleString('en-LK')}</h1><Chip look={requestLook(r, 'seller')} /></div>
        <p className="text-sm text-slate-500">{r.number} · {r.customer.name} · {fmtDate(r.createdAt, true)}</p>
      </div>
      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
        <div className="min-w-0 space-y-5">
          <section className="card p-5"><h2 className="mb-1 font-bold">What the customer needs</h2><RequestFacts r={r} who="seller" />{!r.orderNumber && <p className="mt-3 text-xs text-slate-500">You get the full address after the customer pays.</p>}</section>
          <RequestHistory r={r} who="seller" />
        </div>
        <div className="min-w-0 space-y-5 max-xl:order-first">
          {(words || mode !== 'offer') && (
            <section className="card space-y-4 p-5" data-now>
              <p className="text-sm">{words ?? 'Can you make this in time? Then send an offer. The customer waits for your answer.'}</p>
              <div className="flex flex-wrap gap-2 empty:hidden">
                {canOffer && mode !== 'offer' && <button className={s === 'awaiting_customer' ? 'btn-outline' : 'btn-primary'} onClick={() => open('offer')}>{r.offer ? 'Make a new offer' : 'Make an offer'}</button>}
                {s === 'waiting_seller' && <button className="btn-outline" onClick={() => open('question')}>Ask a question</button>}
                {['waiting_seller', 'question'].includes(s) && <button className="btn-ghost" onClick={() => open('reject')}>I can’t do it</button>}
                {s === 'order_created' && <Link to={`/seller/orders?q=${r.orderNumber}`} className="btn-primary">See the order</Link>}
              </div>
            </section>
          )}
          {no && <p role="alert" className="rounded-xl bg-rose-50 p-3 text-sm text-rose-700">{no.data?.code === 'STATUS' ? 'This request has just changed. Please look at it again.' : problemText(no)}</p>}
          {canOffer && mode === 'offer' && <Offer key={s} r={r} busy={busy} onSend={(body) => run('offer', body, 'We sent your offer')} onClose={() => setMode('')} />}
          {r.offer && mode !== 'offer' && <><OfferCard offer={r.offer} /><dl className="card divide-y divide-slate-100 px-5 py-2 text-sm"><Fact label={`ApePola commission (${Number(r.offer.commissionRate)}%)`}>− {rs(r.offer.commission)}</Fact><Fact label="You earn">{rs(r.offer.earnings)}</Fact></dl></>}
        </div>
      </div>
      <Modal open={mode === 'question'} onClose={() => setMode('')} title={`Ask ${r.customer.name}`}>
        <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); if (text.trim()) run('question', { text: text.trim() }, 'We sent your question') }}>
          <label className="block"><span className="label">What do you need to know?</span><textarea required rows={3} maxLength={1000} className="input" placeholder="e.g. Which names should be on the tags?" value={text} onChange={(e) => setText(e.target.value)} /></label>
          <p className="text-xs text-slate-500">You can ask one question at a time. Then wait for the answer.</p>
          <button disabled={busy} className="btn-primary w-full">{busy ? 'Sending…' : 'Send the question'}</button>
        </form>
      </Modal>
      <Modal open={mode === 'reject'} onClose={() => setMode('')} title="You can’t do it?">
        <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); if (text.trim()) run('reject', { reason: text.trim() }, 'We told the customer') }}>
          <label className="block"><span className="label">Why? The customer reads this.</span><input required maxLength={500} className="input" value={text} onChange={(e) => setText(e.target.value)} /></label>
          <div className="flex flex-wrap gap-1.5">{SHOP_REASONS.map((x) => <button type="button" key={x} onClick={() => setText(x)} className="chip bg-slate-100 text-slate-700 hover:bg-brand-50">{x}</button>)}</div>
          <button disabled={busy} className="btn-danger w-full">{busy ? 'Sending…' : 'Say no'}</button>
        </form>
      </Modal>
    </div>
  )
}

export const SellerCustomOrders = () => <ShopGate path={HOME} text="Log in to see the custom orders of your shop."><List /></ShopGate>
export function SellerCustomOrder() {
  const { id } = useParams()
  return <ShopGate path={`${HOME}/${id}`} text="Log in to see the custom orders of your shop."><Request id={id} /></ShopGate>
}

'use client'
import { useEffect, useState } from 'react'
import { ArrowRight, Check, CheckCircle2, Clock, FileText, Image, LifeBuoy, Package, RotateCcw, Star, XCircle } from 'lucide-react'
import { GiftNote, useAddressText } from '@/components/address'
import LoginGate, { Loading } from '@/components/LoginGate'
import { Chip, NEWS, useNewTab, Wait } from '@/components/order'
import { Pages } from '@/components/Pages'
import { PayOrder } from '@/components/payment'
import { WriteReviewModal } from '@/components/reviews'
import { ProductPicture } from '@/components/shop'
import { EmptyState, Modal } from '@/components/ui'
import { fmtDate, useApp } from '@/context/AppContext'
import { hoursText } from '@/lib/hours'
import { dayText } from '@/data/availability'
import { deliveryName, isDone, METHODS, parcelLook, paymentLook, reasonText, refundLook, stepsOf } from '@/lib/order'
import { isFree, rs } from '@/lib/product'
import { pick } from '@/lib/site'
import { Link, useParams, useSearchParams } from '@/lib/router'
import { problemText, useCancelOrderMutation, useCancelParcelMutation, useInvoiceMutation, useOrderQuery, useOrdersQuery, useProofMutation, useRefundsQuery, useReviewsToWriteQuery, useSetRefundAccountMutation } from '@/store/api'
import { parcelLabel } from '@/views/Cart'

const Trouble = ({ error, retry }) => (error.status === 404 || error.status === 400
  ? <EmptyState emoji="🔎" title="We can’t find this order" action={<Link to="/account/orders" className="btn-primary">My orders</Link>} />
  : <EmptyState emoji="🌧️" title="We can’t show this now" text={problemText(error)} action={<button className="btn-primary" onClick={retry}>Try again</button>} />)
const itemsText = (p, lang) => p.items.map((i) => `${pick(i.name, lang)} × ${i.quantity}`).join(', ')

export function Orders() {
  const { lang } = useApp()
  const page = Math.max(1, Number(useSearchParams()[0].get('page')) || 1)
  const { data, error, refetch } = useOrdersQuery(page, { ...NEWS, pollingInterval: 60_000 })
  if (!data) return error ? <Trouble error={error} retry={refetch} /> : <Wait />
  return (
    <div>
      <h1 className="mb-5 text-2xl font-extrabold">My orders</h1>
      {!data.items.length && <EmptyState emoji="📦" title="No orders here yet" action={<Link to="/shop" className="btn-primary">Start shopping</Link>} />}
      <div className="space-y-4">
        {data.items.map((o) => (
          <div key={o.id} className="card overflow-hidden" data-order={o.number}>
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 bg-slate-50/70 px-5 py-3 text-sm">
              <div className="flex flex-wrap items-center gap-x-5 gap-y-1"><b>{o.number}</b><span className="text-slate-500">{fmtDate(o.createdAt)}</span><b>{rs(o.total)}</b>{o.payment.status !== 'paid' && <Chip look={paymentLook(o.payment.status)} />}</div>
              <Link to={`/account/orders/${o.number}`} className={`${o.payment.status === 'waiting' ? 'btn-primary' : 'btn-outline'} px-3 py-1.5 text-xs`}>{o.payment.status === 'waiting' ? 'Pay now' : 'View order'}</Link>
            </div>
            <div className="divide-y divide-slate-100">
              {o.parcels.map((p) => (
                <div key={p.id} className="flex flex-wrap items-center gap-4 px-5 py-4">
                  <div className="flex -space-x-3">{p.items.slice(0, 3).map((i) => <ProductPicture key={i.id} src={i.imageUrl} className="h-12 w-12 rounded-xl ring-2 ring-white" size="text-xl" />)}</div>
                  <div className="min-w-0 flex-1"><div className="text-sm font-semibold text-slate-800">{p.store.name}</div><div className="truncate text-xs text-slate-500">{itemsText(p, lang)}</div></div>
                  {o.payment.status === 'paid' && <Chip look={parcelLook(p)} />}
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
      <Pages list={data} />
    </div>
  )
}

function Steps({ parcel }) {
  const { labels, at } = stepsOf(parcel)
  return (
    <ol className="isolate flex items-start px-4 py-6 sm:px-6" aria-label="Where is my parcel">
      {labels.map((label, i) => (
        <li key={label} aria-current={i === at ? 'step' : undefined} className="relative flex flex-1 flex-col items-center text-center">
          {i > 0 && <span className={`absolute right-1/2 top-4 -z-10 h-1 w-full ${i <= at ? 'bg-brand-500' : 'bg-slate-100'}`} />}
          <span className={`relative grid h-9 w-9 place-items-center rounded-full text-xs font-bold ${i <= at ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-500'} ${i === at ? 'ring-4 ring-brand-100' : ''}`}>{i < at || (i === at && isDone(parcel)) ? <Check size={16} /> : i + 1}</span>
          <span className={`mt-2 px-1 text-[11px] font-semibold ${i <= at ? 'text-brand-700' : 'text-slate-500'}`}>{label}</span>
        </li>
      ))}
    </ol>
  )
}

function Parcel({ order, p, label, onCancel }) {
  const { lang } = useApp()
  const openTab = useNewTab()
  const [askProof, { isLoading }] = useProofMutation()
  const { data: toReview = [] } = useReviewsToWriteQuery(undefined, { skip: !isDone(p) })
  const [reviewing, setReviewing] = useState(null)
  const d = p.delivery
  const why = p.status === 'cancelled' && p.history.findLast((h) => h.status === 'cancelled')?.reason
  const failed = p.status === 'delivery_failed' && p.history.findLast((h) => h.status === 'delivery_failed')?.reason
  const paid = order.payment.status === 'paid'
  const photo = () => openTab(() => askProof({ number: order.number, id: p.id }))
  return (
    <section className="card overflow-hidden" data-parcel={p.number}>
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-6 py-4">
        <div><h2 className="font-bold">{label ?? p.number}{label && <span className="font-normal text-slate-500"> · {p.number}</span>}</h2><Link to={`/stores/${p.store.slug}`} className="text-xs text-brand-700 hover:underline">{p.store.name}</Link></div>
        <Chip look={parcelLook(p)} />
      </div>
      {p.status === 'cancelled'
        ? <div className="px-6 py-4 text-sm text-slate-700">{why && <p>{reasonText(why)}</p>}{Number(p.refundDue) > 0 && <p className="mt-1">You get <b>{rs(p.refundDue)}</b> back.</p>}</div>
        : paid && <Steps parcel={p} />}
      {failed && <p className="mx-6 mb-4 rounded-xl bg-rose-50 p-3 text-sm text-rose-700">The delivery did not work: {failed} The shop will try again.</p>}
      {p.cancelRequest && p.status !== 'cancelled' && <p className="mx-6 mb-4 rounded-xl bg-sun-50 p-3 text-sm text-slate-700">You asked to cancel this parcel. We wait for the shop’s answer.</p>}
      {p.readyBy && paid && ['placed', 'preparing'].includes(p.status) && <p className="flex items-center gap-2 border-t border-slate-100 bg-sun-50 px-6 py-2.5 text-sm text-slate-700"><Clock size={14} /> Ready from <b>{dayText(p.readyBy, lang)}</b></p>}
      <div className="grid gap-3 border-t border-slate-100 bg-slate-50/60 px-6 py-4 text-sm sm:grid-cols-3">
        <div><div className="text-xs text-slate-500">{d.method === 'pickup' ? 'Pick up at' : 'Delivery'}</div><div className="font-semibold">{d.method === 'pickup' && d.pickup ? d.pickup.name : deliveryName(d)}</div><div className="text-xs text-slate-500">{d.method === 'pickup' ? d.pickup?.address : d.time}</div></div>
        <div>
          {d.trackingNumber && <><div className="text-xs text-slate-500">Tracking number</div><div className="break-all font-mono font-semibold">{d.trackingNumber}</div></>}
          {d.method === 'pickup' && d.pickup?.openingHours && <><div className="text-xs text-slate-500">Open</div><div className="font-semibold">{hoursText(d.pickup.openingHours)}</div></>}
        </div>
        <div className="sm:text-right">
          {p.code && <><div className="text-xs text-slate-500">{d.method === 'pickup' ? 'Show this code at the shop' : 'Give this code when you get the parcel'}</div><div className="font-mono text-2xl font-extrabold tracking-[0.3em] text-brand-700" data-code>{p.code}</div>{order.gift && <div className="text-xs text-slate-500">Send it to {order.receiver.name}.</div>}</>}
          {isDone(p) && <div className="text-xs text-slate-600">{fmtDate(p.deliveredAt, true)}{d.receivedBy && <> · Received by {d.receivedBy}</>}</div>}
          {d.proof === 'photo' && <button disabled={isLoading} onClick={photo} className="btn-ghost mt-1 px-2 py-1 text-xs"><Image size={14} /> See the photo</button>}
        </div>
      </div>
      <div className="divide-y divide-slate-100 border-t border-slate-100">
        {p.items.map((i) => {
          const name = pick(i.name, lang)
          return (
            <div key={i.id} className="flex items-center gap-4 px-6 py-3">
              <ProductPicture src={i.imageUrl} className="h-14 w-14 shrink-0 rounded-xl" size="text-2xl" />
              <div className="min-w-0 flex-1"><div className="text-sm font-semibold">{i.slug ? <Link to={`/products/${i.slug}`} className="hover:text-brand-700">{name}</Link> : name}</div><div className="text-xs text-slate-500">{i.optionName && `${i.optionName} · `}{rs(i.unitPrice)} × {i.quantity}</div>{toReview.some((x) => x.parcelId === p.id && x.productId === i.productId) && <button onClick={() => setReviewing({ parcelId: p.id, productId: i.productId, name: i.name })} className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-brand-700 hover:underline"><Star size={13} /> Write a review</button>}</div>
              <div className="font-semibold">{rs(i.lineTotal)}</div>
            </div>
          )
        })}
      </div>
      {isDone(p) && (p.openReturns > 0 || (p.status === 'delivered' && new Date(p.returnUntil) > new Date())) && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 bg-slate-50/60 px-6 py-3 text-sm">
          <span className="text-slate-600">{p.openReturns > 0 ? <Link to="/account/returns" className="font-semibold text-brand-700 underline">You asked for a return. See it.</Link> : 'Damaged, wrong or missing?'}</span>
          {new Date(p.returnUntil) > new Date() && <Link to={`/account/returns/new?parcel=${p.id}`} className="btn-outline px-3 py-1.5 text-xs"><RotateCcw size={14} /> Return a product</Link>}
        </div>
      )}
      {(paid || p.cancel) && <div className="flex flex-wrap justify-end gap-2 border-t border-slate-100 bg-slate-50/60 px-6 py-3">{paid && <Link to={`/account/support/new?parcel=${p.id}&number=${p.number}`} className="btn-ghost px-3 py-1.5 text-xs"><LifeBuoy size={14} /> Get help</Link>}{p.cancel && <button onClick={() => onCancel(p)} className="btn-danger px-3 py-1.5 text-xs"><XCircle size={14} /> {p.cancel === 'now' ? 'Cancel this parcel' : 'Ask to cancel'}</button>}</div>}
      {reviewing && <WriteReviewModal item={reviewing} onClose={() => setReviewing(null)} />}
    </section>
  )
}

function CancelModal({ order, parcel, onClose }) {
  const { toast } = useApp()
  const [cancel, { isLoading, error }] = useCancelParcelMutation()
  const [reason, setReason] = useState('')
  const now = parcel.cancel === 'now'
  const submit = async (e) => {
    e.preventDefault()
    if (isLoading || !reason.trim()) return
    if ((await cancel({ number: order.number, id: parcel.id, reason: reason.trim() })).error) return
    toast(now ? 'The parcel is cancelled' : 'We asked the shop')
    onClose()
  }
  return (
    <Modal open onClose={onClose} title={now ? 'Cancel this parcel?' : 'Ask to cancel'}>
      <form className="space-y-4" onSubmit={submit}>
        <p className="text-sm text-slate-600">{now ? 'The shop has not started yet, so you can cancel at once and get your money back.' : `${parcel.store.name} already started. The shop must agree before we can cancel.`}</p>
        <label className="block"><span className="label">Why do you want to cancel?</span><textarea required maxLength={500} rows={3} className="input" value={reason} onChange={(e) => setReason(e.target.value)} /></label>
        {error && <p role="alert" className="text-sm text-rose-700">{problemText(error)}</p>}
        <button disabled={isLoading} className="btn-danger w-full">{now ? 'Cancel the parcel' : 'Ask the shop'}</button>
      </form>
    </Modal>
  )
}

/** Money that comes back. After a bank transfer, we need an account to send it to. */
function Refund({ refund: r }) {
  const { toast } = useApp()
  const [save, { isLoading, error }] = useSetRefundAccountMutation()
  const [f, setF] = useState({ bank: '', branch: '', accountName: '', accountNumber: '' })
  const submit = async (e) => { e.preventDefault(); if (!(await save({ id: r.id, ...f })).error) toast('Your bank account is saved') }
  const field = (key, label, props) => <label className="block"><span className="label">{label}</span><input required maxLength={100} className="input" value={f[key]} onChange={(e) => setF({ ...f, [key]: e.target.value })} {...props} /></label>
  return (
    <div className="border-t border-slate-100 py-4 first:border-0 first:pt-0 last:pb-0">
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm"><span><b>{rs(r.amount)}</b>{r.last4 && <span className="text-slate-500"> to account ending {r.last4}</span>}</span><Chip look={refundLook(r.status)} /></div>
      {r.status === 'account_needed' && (
        <form onSubmit={submit} className="mt-3 grid gap-3 sm:grid-cols-2">
          <p className="text-sm text-slate-600 sm:col-span-2">We send this money to your bank account. Please check the numbers well.</p>
          {field('bank', 'Bank')}{field('branch', 'Branch')}{field('accountName', 'Name on the account')}{field('accountNumber', 'Account number', { inputMode: 'numeric', maxLength: 30 })}
          {error && <p role="alert" className="text-sm text-rose-700 sm:col-span-2">{problemText(error)}</p>}
          <button disabled={isLoading} className="btn-primary sm:w-fit">Save my account</button>
        </form>
      )}
    </div>
  )
}

const OrderMoney = ({ order: o }) => (
  <div className="space-y-1">
    <div className="flex justify-between"><span className="text-slate-500">Products</span><span>{rs(o.productsTotal)}</span></div>
    <div className="flex justify-between"><span className="text-slate-500">Delivery</span><span>{isFree(o.deliveryTotal) ? 'Free' : rs(o.deliveryTotal)}</span></div>
    {!isFree(o.discount) && <div className="flex justify-between text-brand-700"><span>Discount</span><span>− {rs(o.discount)}</span></div>}
    <div className="flex justify-between border-t border-slate-100 pt-1 font-bold"><span>Total</span><span>{rs(o.total)}</span></div>
  </div>
)

export function OrderDetail() {
  const { id: number } = useParams()
  const { lang, toast } = useApp()
  const where = useAddressText()
  const { data: order, error, refetch } = useOrderQuery(number, { ...NEWS, pollingInterval: 30_000 })
  const { data: refunds } = useRefundsQuery(undefined, NEWS)
  const [cancelAll, cancelling] = useCancelOrderMutation()
  const openTab = useNewTab()
  const [getInvoice, invoicing] = useInvoiceMutation()
  const [parcel, setParcel] = useState(null)
  if (!order) return error ? <Trouble error={error} retry={refetch} /> : <Wait />

  const { payment, receiver } = order
  const many = order.parcels.length
  const mine = refunds?.filter((r) => r.orderId === order.id) ?? []
  const cancel = async () => {
    if (!window.confirm('Cancel this order?')) return
    const r = await cancelAll(order.number)
    toast(r.error ? problemText(r.error) : 'Your order is cancelled', r.error ? 'error' : 'success')
  }
  const invoice = () => openTab(() => getInvoice({ number: order.number, language: lang }))
  return (
    <div className="space-y-5">
      <div className="card p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <Link to="/account/orders" className="text-xs font-semibold text-brand-700">← All orders</Link>
            <h1 className="mt-1 text-2xl font-extrabold">Order {order.number}</h1>
            <p className="text-sm text-slate-500">{fmtDate(order.createdAt, true)} · {many === 1 ? '1 parcel' : `${many} parcels`}</p>
          </div>
          <div className="flex gap-2">
            {payment.paidAt && <button disabled={invoicing.isLoading} className="btn-outline" onClick={invoice}><FileText size={16} /> Invoice</button>}
            {payment.status === 'waiting' && <button disabled={cancelling.isLoading} className="btn-ghost text-rose-600" onClick={cancel}><XCircle size={16} /> Cancel order</button>}
          </div>
        </div>
        <div className="mt-5 grid gap-4 border-t border-slate-100 pt-5 text-sm sm:grid-cols-3">
          <div className="min-w-0"><div className="text-xs text-slate-500">{receiver.line ? 'Deliver to' : 'You pick it up'}</div><div className="mt-1 break-words font-medium">{receiver.name}{receiver.line && <><br />{where(receiver)}</>}{receiver.phone && <><br />+{receiver.phone}</>}</div></div>
          <div><div className="text-xs text-slate-500">Payment</div><div className="mt-1 font-medium">{METHODS[payment.method]}</div><Chip look={paymentLook(payment.status)} /></div>
          <OrderMoney order={order} />
        </div>
        {order.gift && <GiftNote gift={{ name: receiver.name, message: order.gift.message, hidePrice: order.gift.hidePrices }} className="mt-5" />}
        {order.note && <p className="mt-4 break-words text-sm text-slate-600">Your note: {order.note}</p>}
      </div>
      {payment.status === 'waiting' && <PayOrder key={payment.method} order={order} />}
      {payment.status === 'checking' && <p className="rounded-xl bg-sky-50 p-4 text-sm text-sky-900">We have your bank slip and are checking it. We tell you when it is done. Your products stay reserved.</p>}
      {mine.length > 0 && <section className="card p-6"><h2 className="mb-4 text-lg font-bold">Money back</h2>{mine.map((r) => <Refund key={r.id} refund={r} />)}</section>}
      {order.parcels.map((p, i) => <Parcel key={p.id} order={order} p={p} label={parcelLabel(i, many)} onCancel={setParcel} />)}
      {parcel && <CancelModal order={order} parcel={parcel} onClose={() => setParcel(null)} />}
    </div>
  )
}

const PATIENCE = 60 // seconds. PayHere's message normally needs only a few.

/** After the payment. Coming back from PayHere is not proof, so we wait for the backend to say "paid" (PAY-02). */
function Success({ number }) {
  const { lang } = useApp()
  const [late, setLate] = useState(false)
  const [done, setDone] = useState(false)
  const { data: order, error, refetch } = useOrderQuery(number, { ...NEWS, pollingInterval: done ? 0 : late ? 20_000 : 3_000 })
  const status = order?.payment.status
  useEffect(() => { setDone(status === 'paid' || status === 'cancelled') }, [status])
  useEffect(() => { const timer = setTimeout(() => setLate(true), PATIENCE * 1000); return () => clearTimeout(timer) }, [])
  if (!order) return error ? <div className="container-x py-16"><Trouble error={error} retry={refetch} /></div> : <Loading />

  const bank = order.payment.method === 'bank'
  const waiting = status === 'waiting' && !bank
  const [title, text] = {
    paid: ['Thank you! Your order is paid 🎉', 'The shops got your order. They answer within 24 hours.'],
    checking: ['Thank you! We have your slip', 'We check it and send you a message. Your products stay reserved.'],
    cancelled: ['This order is cancelled', 'If you paid, you get your money back. You see it in your order.'],
    waiting: bank ? ['Your order is saved', 'One more step: transfer the money and send us the slip.'] : late ? ['We don’t see your payment yet', 'Did you pay? Then please wait, we keep looking. If not, you can pay again.'] : ['We are checking your payment…', 'This takes a few seconds. Please don’t pay again.'],
  }[status]
  return (
    <div className="container-x max-w-3xl py-14">
      <div className="text-center" role="status">
        <div className={`mx-auto grid h-20 w-20 place-items-center rounded-full ${status === 'cancelled' ? 'bg-rose-50 text-rose-600' : 'bg-brand-100 text-brand-600'}`}>{waiting ? <Clock size={40} className={late ? '' : 'animate-pulse'} /> : status === 'cancelled' ? <XCircle size={44} /> : status === 'waiting' ? <Package size={40} /> : <CheckCircle2 size={44} />}</div>
        <h1 className="mt-6 text-3xl font-extrabold text-slate-900">{title}</h1>
        <p className="mt-2 text-slate-500">{text}</p>
        <p className="mt-2 text-sm text-slate-500">Order <b className="text-slate-800">{order.number}</b> · {rs(order.total)}</p>
      </div>
      {status === 'waiting' && bank && <div className="mt-8"><PayOrder order={order} /></div>}
      <div className="card mt-8 divide-y divide-slate-100 overflow-hidden">
        {order.parcels.map((p, i) => (
          <div key={p.id} className="flex flex-wrap items-center gap-4 px-6 py-4">
            <div className="min-w-0 flex-1">
              <div className="font-semibold text-slate-800">{[parcelLabel(i, order.parcels.length), p.store.name].filter(Boolean).join(' · ')}</div>
              <div className="truncate text-xs text-slate-500">{itemsText(p, lang)}</div>
              <div className="mt-1 text-xs text-slate-500">{deliveryName(p.delivery)} · {isFree(p.deliveryCharge) ? 'Free' : rs(p.deliveryCharge)}{p.readyBy && ` · Ready from ${dayText(p.readyBy, lang)}`}</div>
            </div>
            {status === 'paid' && <Chip look={parcelLook(p)} />}
          </div>
        ))}
      </div>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link to={`/account/orders/${order.number}`} className="btn-primary"><Package size={16} /> {waiting && late ? 'Open my order to pay again' : 'Open my order'}</Link>
        <Link to="/shop" className="btn-outline">Continue shopping <ArrowRight size={16} /></Link>
      </div>
    </div>
  )
}
export function OrderSuccess() {
  const { id } = useParams()
  return <LoginGate path={`/order-success/${id}`} text="Log in to see your order."><Success number={id} /></LoginGate>
}

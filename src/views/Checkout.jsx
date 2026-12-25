'use client'
import { useState, useEffect, useMemo } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from '@/lib/router'
import { CreditCard, QrCode, Landmark, Check, Upload, Plus, CheckCircle2, Copy, ArrowRight, Package, FileText, Info, Gift } from 'lucide-react'
import { useApp, money, fmtDate } from '@/context/AppContext'
import { paymentMethods, sellerById, productById } from '@/data/catalog'
import { useCustomOrders } from '@/context/CustomOrdersContext'
import { offerSummary } from '@/data/customOrders'
import { OrderSummary, parcelLabel } from '@/views/Cart'
import { Thumb, EmptyState, StatusChip } from '@/components/ui'
import { ReadyBy } from '@/components/availability'
import { methodMeta } from '@/data/delivery'
import { dayText } from '@/data/availability'
import { AddressModal, GiftNote } from '@/components/address'
import { DeliveryChooser, ShippingBadge, DeliveryLegend } from '@/components/delivery'

const icons = { CreditCard, QrCode, Landmark }

function Step({ n, title, done, children, aside }) {
  return (
    <div className="card overflow-hidden">
      <div className="flex items-center gap-3 border-b border-slate-100 px-6 py-4">
        <span className={`grid h-8 w-8 place-items-center rounded-full text-sm font-bold ${done ? 'bg-brand-600 text-white' : 'bg-sun-400 text-brand-950'}`}>{done ? <Check size={16} /> : n}</span>
        <h3 className="flex-1 font-bold text-slate-900">{title}</h3>
        {aside}
      </div>
      <div className="p-6">{children}</div>
    </div>
  )
}

/** What was agreed in the offer, instead of the delivery choice. */
const CustomTerms = ({ r }) => (
  <div className="rounded-xl bg-brand-50 p-4 text-sm text-slate-700">
    <b>{r.offer.title}</b> × {r.offer.qty}, {r.offer.customization}. {methodMeta[r.offer.delivery.method].label} for {r.offer.delivery.fee ? money(r.offer.delivery.fee) : 'free'}, as agreed in offer {r.id}.
  </div>
)

export default function Checkout() {
  const { requests, completeRequest } = useCustomOrders()
  const customId = useSearchParams()[0].get('custom')
  const request = customId && requests.find((r) => r.id === customId && r.mine && r.status === 'accepted')
  const { cartSummary: cart, hydrated, placeOrder, toast, setDeliveryDistrict, deliveryDistrict, addresses, setAddresses } = useApp()
  const navigate = useNavigate()
  const cartSummary = useMemo(() => (request ? offerSummary(request) : cart), [request, cart])
  const [addressChoice, setAddressId] = useState(null)
  const [receiver, setReceiver] = useState(null) // a gift for someone else, only for this order
  const [adding, setAdding] = useState(null)
  const [payment, setPayment] = useState('card')
  const [slip, setSlip] = useState(null)
  const [placed, setPlaced] = useState(false)
  const [note, setNote] = useState('')

  const isGift = !request && !!receiver && addressChoice === 'gift'
  // The delivery price in an offer is for one address. Without a choice, use the address in the basket's district.
  const address = request ? request.address ?? addresses.find((a) => a.id === request.addressId)
    : isGift ? receiver
      : addresses.find((a) => a.id === addressChoice) ?? addresses.find((a) => a.district === deliveryDistrict) ?? addresses.find((a) => a.default) ?? addresses[0]
  const addressId = address?.id
  useEffect(() => { if (hydrated && address && !customId) setDeliveryDistrict(address.district) }, [hydrated, address, customId, setDeliveryDistrict])
  const saveAddress = (f) => {
    const id = adding === 'gift' ? 'gift' : `a${Date.now()}`
    const saved = { id, label: adding === 'gift' ? 'Gift' : f.label, name: f.name, line: f.line, town: f.town, district: f.district, province: f.province, phone: f.phone }
    if (adding === 'gift') setReceiver({ ...saved, message: f.message, hidePrice: f.hidePrice })
    else setAddresses((l) => [...l, { ...saved, default: false }])
    setAddressId(id)
    setAdding(null)
  }

  if (customId && (!hydrated || placed)) return <div className="container-x py-16" />
  if (customId && !request) return <div className="container-x py-16"><EmptyState emoji="📄" title="This offer is not waiting for payment" action={<Link to="/account/custom-orders" className="btn-primary">My custom orders</Link>} /></div>
  if (!cartSummary.groups.length) return <div className="container-x py-16"><EmptyState emoji="🧺" title="Nothing to check out" action={<Link to="/shop" className="btn-primary">Go shopping</Link>} /></div>

  const blocked = cartSummary.blocked.length > 0 || cartSummary.unavailable.length > 0

  const submit = () => {
    if (cartSummary.unavailable.length) return toast('Some products can’t be ordered now. Please check your basket.', 'error')
    if (blocked) return toast('Some stores cannot deliver to this address', 'error')
    if (payment === 'bank' && !slip) return toast('Please upload your bank transfer slip', 'error')
    const order = placeOrder({ payment, note, address: address && { name: address.name, line: address.line, town: address.town, district: address.district, province: address.province, phone: address.phone }, gift: isGift ? { name: receiver.name, phone: receiver.phone, message: receiver.message, hidePrice: receiver.hidePrice } : null }, request && { summary: cartSummary, info: { requestId: request.id, title: request.offer.title, customization: request.offer.customization, customer: request.customer, town: request.town, district: request.district } })
    if (request) { setPlaced(true); completeRequest(request.id, order.id) }
    navigate(`/order-success/${order.id}`)
  }

  return (
    <div className="bg-slate-50/60">
      <div className="container-x py-8">
        <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">Checkout</h1>
        <p className="mt-1 text-slate-500">{cartSummary.groups.length === 1 ? 'Everything comes from one shop.' : `You pay once. ${cartSummary.groups.length} shops send ${cartSummary.groups.length} parcels, each with its own delivery charge.`}</p>

        <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_380px]">
          <div className="space-y-5">
            <Step n={1} title="Delivery address" done>
              <div className="grid gap-3 sm:grid-cols-2">
                {(request ? [address] : [...addresses, receiver]).filter(Boolean).map((a) => (
                  <button key={a.id} onClick={() => setAddressId(a.id)} className={`rounded-xl border-2 p-4 text-left transition ${addressId === a.id ? 'border-brand-500 bg-brand-50' : 'border-slate-200 hover:border-brand-200'}`}>
                    <div className="flex items-center justify-between">
                      <span className="chip bg-white text-brand-700 ring-1 ring-brand-200">{a.label}</span>
                      {addressId === a.id && <CheckCircle2 size={18} className="text-brand-600" />}
                    </div>
                    <div className="mt-2 font-semibold text-slate-800">{a.name}</div>
                    <div className="text-sm text-slate-500">{a.line}, {a.town}<br />{a.district}, {a.province} · {a.phone}</div>
                  </button>
                ))}
                {!request && [['new', Plus, 'Add new address'], ['gift', Gift, receiver ? 'Change the receiver' : 'Send to someone else']].map(([id, Icon, label]) => (
                  <button key={id} type="button" onClick={() => setAdding(id)} className="grid min-h-16 place-items-center rounded-xl border-2 border-dashed border-slate-200 p-4 text-sm font-semibold text-slate-500 hover:border-brand-300 hover:text-brand-700"><span className="flex items-center gap-2"><Icon size={16} /> {label}</span></button>
                ))}
              </div>
              {isGift && <GiftNote gift={receiver} className="mt-4" />}
              {adding && <AddressModal gift={adding === 'gift'} value={adding === 'gift' ? receiver : null} district={address?.district} onClose={() => setAdding(null)} onSave={saveAddress} />}
              <p className="mt-3 flex items-center gap-1.5 text-xs text-slate-500"><Info size={13} className="shrink-0" /><span>Delivery options and charges below are based on <b>{address?.district}</b>. Not needed for self-pickup.{isGift && ' For pickup, give the receiver your pickup code.'}</span></p>
            </Step>

            <Step n={2} title={cartSummary.groups.length === 1 ? 'Delivery method' : 'Delivery method for each parcel'} done={!blocked} aside={<DeliveryLegend />}>
              <div className="space-y-6">
                {cartSummary.groups.map((g, i) => {
                  const s = sellerById(g.sellerId)
                  return (
                    <div key={g.sellerId}>
                      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2 text-sm font-semibold text-slate-800">
                          <span className="text-lg">{s.emoji}</span> {[parcelLabel(i, cartSummary.groups.length), s.name].filter(Boolean).join(' · ')}
                          <span className="text-xs font-normal text-slate-400">ships from {s.town}, {s.district}</span>
                        </div>
                        <div className="flex -space-x-2">{g.items.slice(0, 4).map((it) => <Thumb key={it.key} emoji={it.product.emoji} bg={it.product.bg} className="h-8 w-8 rounded-lg ring-2 ring-white" size="text-sm" />)}</div>
                      </div>
                      <ReadyBy group={g} className="mb-2" />
                      {request ? <CustomTerms r={request} /> : <DeliveryChooser group={g} />}
                    </div>
                  )
                })}
              </div>
              <textarea value={note} onChange={(e) => setNote(e.target.value)} placeholder="Notes for sellers / courier (optional)" className="input mt-5" rows={2} />
            </Step>

            <Step n={3} title="Payment method">
              <div className="grid gap-3 sm:grid-cols-2">
                {paymentMethods.map((m) => {
                  const Icon = icons[m.icon]
                  return (
                    <button key={m.id} onClick={() => setPayment(m.id)} className={`flex items-start gap-3 rounded-xl border-2 p-4 text-left transition ${payment === m.id ? 'border-brand-500 bg-brand-50' : 'border-slate-200 hover:border-brand-200'}`}>
                      <div className={`grid h-10 w-10 shrink-0 place-items-center rounded-lg ${payment === m.id ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-500'}`}><Icon size={19} /></div>
                      <div><div className="font-semibold text-slate-800">{m.name}</div><div className="text-xs text-slate-500">{m.desc}</div></div>
                    </button>
                  )
                })}
              </div>
              {request && <p className="mt-3 text-xs text-slate-500">Custom products are paid before the seller starts to make them.</p>}

              {payment === 'card' && <div className="mt-5 rounded-xl bg-slate-50 p-4 text-xs text-slate-500">You'll be redirected to the secure payment gateway to enter your card details. (Demo — no real payment is taken.)</div>}
              {payment === 'qr' && (
                <div className="mt-5 flex items-center gap-5 rounded-xl bg-slate-50 p-4">
                  <div className="grid h-28 w-28 grid-cols-7 gap-0.5 rounded-lg bg-white p-2 ring-1 ring-slate-200">
                    {Array.from({ length: 49 }).map((_, i) => <span key={i} className={`${(i * 7 + (i % 5)) % 3 === 0 || [0, 1, 7, 8, 5, 6, 12, 13, 35, 36, 42, 43].includes(i) ? 'bg-slate-900' : 'bg-white'} rounded-[1px]`} />)}
                  </div>
                  <div className="text-sm text-slate-600"><div className="font-semibold text-slate-800">Scan with any LankaQR app</div>Amount: <b>{money(cartSummary.total)}</b><br />Merchant: ApePola (Pvt) Ltd</div>
                </div>
              )}
              {payment === 'bank' && (
                <div className="mt-5 grid gap-4 rounded-xl bg-slate-50 p-4 md:grid-cols-2">
                  <div className="space-y-1 text-sm">
                    <div className="font-semibold text-slate-800">Transfer to</div>
                    <div>Bank of Ceylon · Colombo Main</div>
                    <div className="flex items-center gap-2">A/C <b>0081 2345 6789</b> <button onClick={() => { navigator.clipboard?.writeText('008123456789'); toast('Account number copied') }}><Copy size={13} className="text-brand-600" /></button></div>
                    <div>Name: ApePola (Pvt) Ltd</div>
                    <div className="text-xs text-slate-500">Use your order number as the reference. A finance officer verifies slips within 4 working hours.</div>
                  </div>
                  <label className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed p-4 text-center text-sm transition ${slip ? 'border-brand-400 bg-brand-50' : 'border-slate-300 hover:border-brand-300'}`}>
                    {slip ? <><FileText className="text-brand-600" /><span className="mt-1 font-semibold text-brand-700">{slip}</span><span className="text-xs text-slate-500">Click to replace</span></> : <><Upload className="text-slate-400" /><span className="mt-1 font-semibold text-slate-700">Upload payment slip</span><span className="text-xs text-slate-500">JPG, PNG or PDF · max 5 MB</span></>}
                    <input type="file" accept="image/*,.pdf" className="hidden" onChange={(e) => setSlip(e.target.files[0]?.name || null)} />
                  </label>
                </div>
              )}
            </Step>
          </div>

          <div>
            <OrderSummary compact summary={cartSummary}>
              <button disabled={blocked} onClick={submit} className="btn-primary mt-5 w-full py-3.5 text-base">Place order · {money(cartSummary.total)}</button>
              <p className="mt-3 text-center text-xs text-slate-400">By placing your order you agree to the ApePola terms & return policy.</p>
            </OrderSummary>
          </div>
        </div>
      </div>
    </div>
  )
}

export function OrderSuccess() {
  const { id } = useParams()
  const { orders, hydrated } = useApp()
  const order = orders.find((o) => o.id === id)
  if (!order && !hydrated) return <div className="container-x py-16" />
  if (!order) return <div className="container-x py-16"><EmptyState title="Order not found" /></div>
  return (
    <div className="container-x max-w-3xl py-14">
      <div className="text-center animate-fade-up">
        <div className="mx-auto grid h-20 w-20 place-items-center rounded-full bg-brand-100"><CheckCircle2 size={44} className="text-brand-600" /></div>
        <h1 className="mt-6 text-3xl font-extrabold text-slate-900">Thank you! Your order is placed 🎉</h1>
        <p className="mt-2 text-slate-500">Order <b className="text-slate-800">{order.id}</b> · {fmtDate(order.date, true)} · Confirmation sent by SMS & email</p>
      </div>
      <div className="card mt-10 overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 bg-brand-50 px-6 py-4">
          <div><div className="text-xs text-slate-500">Total</div><div className="text-2xl font-extrabold text-brand-800">{money(order.total)}</div></div>
          <div className="text-right text-sm"><div className="text-xs text-slate-500">Payment</div><StatusChip status={order.paymentStatus} /></div>
        </div>
        {order.gift && <div className="border-b border-slate-100 px-6 py-4"><GiftNote gift={order.gift} />{order.address && <div className="mt-2 text-xs text-slate-500">Going to {order.address.line}, {order.address.town}, {order.address.district} · {order.address.phone}</div>}</div>}
        <div className="divide-y divide-slate-100">
          {order.suborders.map((so, i) => {
            const s = sellerById(so.sellerId)
            return (
              <div key={so.id} className="flex flex-wrap items-center gap-4 px-6 py-4">
                <span className="grid h-11 w-11 place-items-center rounded-xl bg-sun-100 text-xl">{s.emoji}</span>
                <div className="min-w-0 flex-1">
                  <div className="font-semibold text-slate-800">{[parcelLabel(i, order.suborders.length), so.id].filter(Boolean).join(' · ')}</div>
                  <div className="truncate text-xs text-slate-500">{s.name} · {so.items.map((i) => `${productById(i.productId).name} × ${i.qty}`).join(', ')}</div>
                  <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <ShippingBadge shipping={so.shipping} />
                    {so.shipping.method === 'pickup' && <span>Pickup code <b className="font-mono text-slate-800">{so.shipping.pickupCode}</b> · {so.shipping.location.label}, {so.shipping.location.town}</span>}
                    {so.shipping.method !== 'pickup' && <span>{so.shipping.fee ? money(so.shipping.fee) : 'Free'} · {so.shipping.eta}</span>}
                    {so.readyBy && <span>· Ready from {dayText(so.readyBy)}</span>}
                  </div>
                </div>
                <StatusChip status={so.status} />
              </div>
            )
          })}
        </div>
      </div>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link to={`/account/orders/${order.id}`} className="btn-primary"><Package size={16} /> Track order</Link>
        <Link to="/shop" className="btn-outline">Continue shopping <ArrowRight size={16} /></Link>
      </div>
    </div>
  )
}

'use client'
import { useEffect, useMemo, useState } from 'react'
import { Check, Clock, Gift, MapPin, Package, Pencil, Plus } from 'lucide-react'
import { AddressModal, GiftModal, GiftNote, useAddressText } from '@/components/address'
import LoginGate, { Loading } from '@/components/LoginGate'
import { PaymentChoice, usePaymentChoice } from '@/components/payment'
import { EmptyState } from '@/components/ui'
import { useApp } from '@/context/AppContext'
import { readyText } from '@/data/availability'
import { isFree, rs } from '@/lib/product'
import { pick } from '@/lib/site'
import { PolicyLink } from '@/components/PolicyLink'
import { Link, useNavigate } from '@/lib/router'
import { problemText, useAddressesQuery, usePlaceOrderMutation } from '@/store/api'
import { useCart, usePay } from '@/store/hooks'
import { cartBroken, Delivery, parcelLabel, SummaryLines } from '@/views/Cart'

function Step({ n, title, done, children }) {
  return (
    <section className="card overflow-hidden">
      <div className="flex items-center gap-3 border-b border-slate-100 px-6 py-4">
        <span className={`grid h-8 w-8 place-items-center rounded-full text-sm font-bold ${done ? 'bg-brand-600 text-white' : 'bg-sun-400 text-brand-950'}`}>{done ? <Check size={16} /> : n}</span>
        <h2 className="flex-1 font-bold text-slate-900">{title}</h2>
      </div>
      <div className="p-6">{children}</div>
    </section>
  )
}

/** Saved addresses, a new one, or a receiver for a gift (CHK-08). One order goes to one address (CHK-09). */
function AddressStep({ list, chosen, onChoose, gift, setGift, districtId }) {
  const where = useAddressText()
  const [open, setOpen] = useState(null) // new | gift
  const box = (on) => `rounded-xl border-2 p-4 text-left text-sm transition ${on ? 'border-brand-500 bg-brand-50' : 'border-slate-200 hover:border-brand-200'}`
  return (
    <>
      <div className="grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label="Delivery address">
        {list.map((a) => {
          const on = !gift && chosen?.id === a.id
          return (
            <button key={a.id} type="button" role="radio" aria-checked={on} onClick={() => { setGift(null); onChoose(a.id) }} className={box(on)}>
              <span className="chip bg-white text-brand-700 ring-1 ring-brand-200"><MapPin size={12} /> {a.label}</span>
              <span className="mt-2 block break-words font-semibold text-slate-800">{a.receiverName}</span>
              <span className="block break-words text-slate-500">{where(a)}<br />+{a.phone}</span>
            </button>
          )
        })}
        {gift && (
          <div role="radio" aria-checked className={box(true)}>
            <GiftNote gift={{ name: gift.name, message: gift.message, hidePrice: gift.hidePrices }} className="bg-white" />
            <div className="mt-2 break-words text-slate-500">{where(gift)}<br />{gift.phone}</div>
            <div className="mt-2 flex gap-2"><button type="button" className="btn-ghost px-2 py-1 text-xs" onClick={() => setOpen('gift')}><Pencil size={13} /> Change</button><button type="button" className="btn-ghost px-2 py-1 text-xs" onClick={() => setGift(null)}>Not a gift</button></div>
          </div>
        )}
        <button type="button" onClick={() => setOpen('new')} className="flex min-h-24 items-center justify-center gap-2 rounded-xl border-2 border-dashed border-slate-300 p-4 text-sm font-semibold text-slate-600 hover:border-brand-300"><Plus size={16} /> Add an address</button>
        {!gift && <button type="button" onClick={() => setOpen('gift')} className="flex min-h-24 items-center justify-center gap-2 rounded-xl border-2 border-dashed border-slate-300 p-4 text-sm font-semibold text-slate-600 hover:border-brand-300"><Gift size={16} /> Send to someone else</button>}
      </div>
      {open === 'new' && <AddressModal districtId={districtId} onClose={() => setOpen(null)} onSaved={(a) => { setGift(null); if (a) onChoose(a.id); setOpen(null) }} />}
      {open === 'gift' && <GiftModal value={gift} districtId={districtId} onClose={() => setOpen(null)} onSave={(g) => { setGift(g); setOpen(null) }} />}
    </>
  )
}

function CheckoutForm() {
  const { t, lang, toast } = useApp()
  const navigate = useNavigate()
  const cart = useCart()
  const { quote, districtId, chooseDistrict } = cart
  const saved = useAddressesQuery()
  const [placeOrder, { isLoading: placing }] = usePlaceOrderMutation()
  const { pay } = usePay()
  const choice = usePaymentChoice('card')
  const [addressId, setAddressId] = useState(null)
  const [gift, setGift] = useState(null)
  const [note, setNote] = useState('')
  const [problem, setProblem] = useState('')
  const [placed, setPlaced] = useState(false)
  // Sending the same key again never makes a second order (CHK-07), so it stays the same until this page closes.
  const [requestKey] = useState(() => crypto.randomUUID())

  const list = useMemo(() => saved.data ?? [], [saved.data])
  // First the address in the district that the customer chose in the cart, so the prices stay the same.
  const address = list.find((a) => a.id === addressId) ?? list.find((a) => a.districtId === districtId && a.isDefault) ?? list.find((a) => a.districtId === districtId) ?? list.find((a) => a.isDefault)
  const to = gift ?? address
  // Delivery prices follow the address.
  useEffect(() => { if (cart.ready && to && to.districtId !== districtId) chooseDistrict(to.districtId) }, [cart.ready, to, districtId]) // eslint-disable-line react-hooks/exhaustive-deps

  if (placed) return <div className="container-x py-24 text-center" role="status"><div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-brand-100 border-t-brand-600" /><p className="mt-4 font-semibold text-slate-700">Your order is saved. Taking you to the payment…</p></div>
  if (cart.loading || saved.isLoading) return <Loading />
  const failed = (cart.error && !quote && cart.error) || (saved.error && !saved.data && saved.error)
  if (failed) return <div className="container-x py-16"><EmptyState emoji="🌧️" title="We can’t open the checkout now" text={problemText(failed)} action={<button className="btn-primary" onClick={() => { cart.refetch(); saved.refetch() }}>Try again</button>} /></div>
  if (!quote?.parcels.length) return <div className="container-x py-16"><EmptyState emoji="🧺" title="Your basket is empty" text="Did you order already? Then you find it in “My orders”." action={<div className="flex flex-wrap justify-center gap-3"><Link to="/account/orders" className="btn-outline">My orders</Link><Link to="/shop" className="btn-primary">Start shopping</Link></div>} /></div>
  if (cartBroken(quote)) return <div className="container-x py-16"><EmptyState emoji="🧺" title="Please check your cart" text="Something in your cart can’t be ordered now." action={<Link to="/cart" className="btn-primary">Open my cart</Link>} /></div>

  const many = quote.parcels.length
  const onlyPickup = quote.parcels.every((p) => p.delivery?.method === 'pickup')
  const needsAddress = !to && !onlyPickup
  const free = isFree(quote.total)
  const ready = quote.canOrder && !needsAddress && (choice.ready || free) && !cart.updating && !placing

  const todo = needsAddress ? 'Please add your delivery address first.' : !quote.canOrder ? 'Please check the delivery of each parcel.' : !free && choice.method && !choice.ready ? `Please fill in your ${choice.asks[0] === 'email' ? 'email' : 'mobile number'} for the payment.` : null

  const submit = async (e) => {
    e.preventDefault()
    if (!ready) return
    setProblem('')
    const { data: order, error } = await placeOrder({
      requestKey, version: quote.version, paymentMethod: choice.method ?? 'card', note: note.trim() || undefined,
      ...(quote.promo && !quote.promo.problem && { promoCode: quote.promo.code }), delivery: quote.parcels.map((p) => ({ storeId: p.store.id, key: p.delivery.key })),
      ...(gift ? { gift } : !onlyPickup && { addressId: address.id }),
    })
    if (error) return setProblem(problemText(error))
    setPlaced(true)
    if (order.payment.status === 'paid' || order.payment.method === 'bank') return navigate(`/order-success/${order.number}`)
    const wrong = await pay(order.number, order.payment.method, choice.body)
    if (wrong) { toast(wrong, 'error'); navigate(`/account/orders/${order.number}`) } // the order is saved, and can be paid there
  }

  return (
    <div className="bg-slate-50/60">
      <form className="container-x py-8" onSubmit={submit}>
        <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">Checkout</h1>
        <p className="mt-1 text-slate-500">{many === 1 ? 'Everything comes from one shop.' : `You pay once. ${many} shops send ${many} parcels, each with its own delivery charge.`}</p>
        <div className="mt-8 grid grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-[minmax(0,1fr)_380px]">
          <div className="space-y-5">
            <Step n={1} title="Where should it go?" done={!needsAddress}>
              <AddressStep list={list} chosen={address} onChoose={setAddressId} gift={gift} setGift={setGift} districtId={districtId} />
              {onlyPickup && !gift && <p className="mt-3 text-xs text-slate-500">You pick up everything yourself, so the shops don’t get your address.</p>}
            </Step>

            <Step n={2} title={many === 1 ? 'Delivery' : 'Delivery for each parcel'} done={quote.canOrder}>
              <div className={`space-y-6 transition ${cart.updating ? 'opacity-60' : ''}`} aria-busy={cart.updating}>
                {quote.parcels.map((p, i) => (
                  <div key={p.store.id}>
                    <div className="mb-2 text-sm font-semibold text-slate-800">{[parcelLabel(i, many), p.store.name].filter(Boolean).join(' · ')}</div>
                    <div className="mb-2 text-xs text-slate-500">{p.items.map((it) => `${pick(it.name, lang)} × ${it.quantity}`).join(', ')}</div>
                    {p.readyDate && <div className="mb-2 flex items-center gap-1.5 text-xs text-slate-600"><Clock size={13} className="text-brand-600" /> {readyText(p.readyDate, t, lang)}</div>}
                    <Delivery parcel={p} cart={cart} />
                  </div>
                ))}
              </div>
              <label className="mt-5 block"><span className="label">Note for the shops (optional)</span><textarea value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} className="input" rows={2} /></label>
            </Step>

            {!free && <Step n={3} title="How do you want to pay?" done={choice.ready}><PaymentChoice choice={choice} /></Step>}
          </div>

          <div>
            <div className="card sticky top-44 p-6">
              <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900"><Package size={18} className="text-brand-600" /> Order summary</h2>
              <SummaryLines quote={quote} />
              {quote.promo?.problem && <p className="mt-3 text-xs text-rose-700">The code {quote.promo.code} can’t be used for this order.</p>}
              <div className="mt-5 flex items-end justify-between border-t border-dashed border-slate-200 pt-4">
                <span className="font-semibold text-slate-700">Total payable</span>
                <span className="text-2xl font-extrabold text-brand-800" data-total>{rs(quote.total)}</span>
              </div>
              {(problem || cart.error) && <p role="alert" className="mt-4 rounded-xl bg-rose-50 p-3 text-sm text-rose-700">{problem || problemText(cart.error)}</p>}
              <button disabled={!ready} className="btn-primary mt-5 w-full py-3.5 text-base">{placing ? 'One moment…' : `Place order · ${rs(quote.total)}`}</button>
              {todo && <p className="mt-2 text-center text-xs font-medium text-rose-600">{todo}</p>}
              <p className="mt-3 text-center text-xs text-slate-500">By placing your order you agree to the ApePola <PolicyLink slug="terms">terms</PolicyLink> and <PolicyLink slug="returns">return policy</PolicyLink>.</p>
              <Link to="/cart" className="btn-ghost mt-2 w-full">Back to the cart</Link>
            </div>
          </div>
        </div>
      </form>
    </div>
  )
}

export default function Checkout() {
  return <LoginGate path="/checkout" text="Your cart is saved. After you log in, you come back here."><CheckoutForm /></LoginGate>
}

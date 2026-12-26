'use client'
import { useEffect, useRef, useState } from 'react'
import { ArrowRight, Clock, Package, ShieldCheck, Tag, Trash2, Truck } from 'lucide-react'
import { Link } from '@/lib/router'
import { useApp } from '@/context/AppContext'
import { DistrictPicker, ProductPicture } from '@/components/shop'
import { useSite } from '@/components/SiteData'
import { NextTierHint, QtyStepper } from '@/components/tiers'
import { EmptyState, PageHeader } from '@/components/ui'
import { readyText } from '@/data/availability'
import { isFree, rs } from '@/lib/product'
import { pick } from '@/lib/site'
import { problemText } from '@/store/api'
import { useCart } from '@/store/hooks'

export const parcelLabel = (i, total) => (total > 1 ? `Parcel ${i + 1} of ${total}` : null)
const ITEM_PROBLEMS = {
  SHOP_CLOSED: () => 'This shop is closed for now.', OFF_SEASON: () => 'Not in season now.', SOLD_OUT: () => 'Out of stock.', NOT_ENOUGH: () => 'The shop doesn’t have this many. Please choose a smaller quantity.',
  BELOW_MINIMUM: (i) => `Please order ${i.minQty} or more.`, ABOVE_MAXIMUM: (i) => `You can order ${i.maxQty} at most.`,
}
const PARCEL_PROBLEMS = { ADDRESS_NEEDED: 'Choose your district to see the delivery price.', NO_DELIVERY: 'This shop can’t deliver to your district.', CHOOSE_DELIVERY: 'Choose how you want to get this parcel.' }
const PROMO_PROBLEMS = {
  PROMO_NOT_FOUND: 'This code doesn’t exist.', PROMO_ENDED: 'This code has ended.', PROMO_USED_UP: 'This code has been used too many times.', PROMO_ALREADY_USED: 'You already used this code.',
}
const promoProblem = (p) => (p.problem === 'PROMO_MIN_ORDER' ? `This code needs products for ${rs(p.minOrder)} or more.` : PROMO_PROBLEMS[p.problem] ?? 'This code can’t be used now.')
/** Something in the cart cannot be ordered. The customer must change the cart first. */
export const cartBroken = (quote) => quote.unavailable.length > 0 || quote.parcels.some((p) => p.items.some((i) => i.problem))
export const free = (amount) => (isFree(amount) ? 'Free' : rs(amount))

/** One product. The quantity changes at once on the screen, and goes to the backend after the last click. */
function Line({ item, cart }) {
  const { lang, toast } = useApp()
  const [wanted, setWanted] = useState(null)
  const timer = useRef(null)
  useEffect(() => () => clearTimeout(timer.current), [])
  useEffect(() => { setWanted(null) }, [item.quantity])
  const change = (n) => {
    setWanted(n)
    clearTimeout(timer.current)
    timer.current = setTimeout(async () => {
      try { await cart.set(item.variantId, n) } catch (e) { setWanted(null); toast(problemText(e), 'error') }
    }, 400)
  }
  const remove = async () => { clearTimeout(timer.current); try { await cart.remove(item.variantId) } catch (e) { toast(problemText(e), 'error') } }
  const quantity = wanted ?? item.quantity
  const name = pick(item.name, lang)
  const cheaper = Number(item.normalPrice) > Number(item.unitPrice)
  return (
    <div className="flex gap-4 p-5" data-line={item.variantId}>
      <Link to={`/products/${item.slug}`}><ProductPicture src={item.imageUrl} category={item.category} alt="" className="h-24 w-24 shrink-0 rounded-xl" size="text-4xl" /></Link>
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex justify-between gap-4">
          <div>
            <Link to={`/products/${item.slug}`} className="font-semibold text-slate-800 hover:text-brand-700">{name}</Link>
            <div className="text-xs text-slate-500">{item.optionName && <span className="mr-2">{item.optionName} ·</span>}{cheaper && <span className="mr-1 line-through">{rs(item.normalPrice)}</span>}<span className={cheaper ? 'font-bold text-brand-700' : ''}>{rs(item.unitPrice)}</span> / {item.unit}</div>
            {item.nextLevel && !item.problem && <NextTierHint more={item.nextLevel.more} price={item.nextLevel.unitPrice} off={item.nextLevel.percentOff} className="mt-1" />}
            {item.problem && <div role="alert" className="mt-1 text-xs font-semibold text-rose-600">{ITEM_PROBLEMS[item.problem]?.(item) ?? 'This product can’t be ordered now.'}</div>}
          </div>
          <div className="text-right font-bold text-slate-900">{rs(item.lineTotal)}</div>
        </div>
        <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-3">
          <QtyStepper small value={quantity} min={item.minQty} max={Math.max(quantity, item.maxQty)} onChange={change} onRemove={remove} />
          <button onClick={remove} className="btn-ghost px-2.5 py-1.5 text-xs hover:text-rose-600"><Trash2 size={14} /> Remove</button>
        </div>
      </div>
    </div>
  )
}

/** The backend gives only the options that this shop really has for this district. */
export function Delivery({ parcel, cart }) {
  const chosen = parcel.delivery?.key
  return (
    <div className="space-y-2">
      {parcel.deliveryOptions.map((o) => (
        <label key={o.key} className={`flex cursor-pointer items-center gap-3 rounded-xl border bg-white px-3 py-2.5 text-sm ${chosen === o.key ? 'border-brand-500 ring-1 ring-brand-500' : 'border-slate-200 hover:border-brand-300'}`}>
          <input type="radio" name={`delivery-${parcel.store.id}`} className="accent-brand-600" checked={chosen === o.key} onChange={() => cart.chooseDelivery(parcel.store.id, o.key)} />
          <span className="flex-1">
            <span className="font-semibold text-slate-800">{o.method === 'pickup' ? `Pick up yourself · ${o.pickup?.name ?? o.name}` : o.method === 'own' ? 'Delivered by the shop' : o.name}</span>
            <span className="block text-xs text-slate-500">{o.method === 'pickup' ? o.pickup?.address : o.time}</span>
          </span>
          <span>{Number(o.normalCharge) > Number(o.charge) && <span className="mr-1 text-xs text-slate-400 line-through">{rs(o.normalCharge)}</span>}<b className={isFree(o.charge) ? 'text-brand-700' : ''}>{free(o.charge)}</b></span>
        </label>
      ))}
      {parcel.problem && <p className={`text-sm font-medium ${parcel.problem === 'ADDRESS_NEEDED' ? 'text-slate-600' : 'text-rose-600'}`}>{PARCEL_PROBLEMS[parcel.problem] ?? 'Please check this parcel.'}</p>}
    </div>
  )
}

/** What each shop's parcel costs, and what is taken off. */
export function SummaryLines({ quote }) {
  const { lang } = useApp()
  const many = quote.parcels.length
  const deliveryOff = quote.parcels.reduce((n, p) => n + Number(p.deliveryDiscount ?? 0), 0)
  return (
    <div className="mt-4 space-y-2.5 text-sm">
      {quote.parcels.map((p, i) => (
        <div key={p.store.id} className="rounded-xl border border-slate-200 p-3" data-parcel>
          {many > 1 && <div className="flex items-center gap-1.5 font-bold text-slate-800"><Package size={14} className="text-brand-600" /> {parcelLabel(i, many)}</div>}
          <div className={many > 1 ? 'text-xs text-slate-500' : 'font-semibold text-slate-800'}>{p.store.name}</div>
          <div className="mt-2 space-y-1.5 text-slate-600">
            {p.items.map((it) => <div key={it.variantId} className="flex justify-between gap-3"><span className="min-w-0 break-words">{pick(it.name, lang)}{it.optionName && ` (${it.optionName})`} × {it.quantity}</span><span className="shrink-0">{rs(it.lineTotal)}</span></div>)}
            <div className="flex justify-between gap-3"><span>{p.delivery?.method === 'pickup' ? 'Pickup' : 'Delivery'}</span><span className="shrink-0">{p.delivery ? free(p.deliveryCharge) : '—'}</span></div>
          </div>
        </div>
      ))}
      {Number(quote.saved) > 0 && <div className="text-xs font-semibold text-brand-700">You save {rs(quote.saved)}. It is already taken off.</div>}
      {Number(quote.discount) > 0 && <div className="flex justify-between text-brand-700"><span>{deliveryOff > 0 ? 'Free delivery' : 'Discount'} ({quote.promo?.code})</span><span>− {rs(quote.discount)}</span></div>}
    </div>
  )
}

function Summary({ cart }) {
  const { quote } = cart
  const [code, setCode] = useState('')
  const broken = cartBroken(quote)
  const promoOk = quote.promo && !quote.promo.problem
  return (
    <div className="card sticky top-44 p-6">
      <h2 className="text-lg font-bold text-slate-900">Order summary</h2>
      <SummaryLines quote={quote} />
      {cart.promo ? (
        <div className={`mt-4 rounded-xl px-3 py-2 text-sm ${promoOk ? 'bg-brand-50' : 'bg-rose-50'}`}>
          <div className="flex items-center justify-between"><span className={`flex items-center gap-2 font-semibold ${promoOk ? 'text-brand-700' : 'text-rose-700'}`}><Tag size={14} /> {cart.promo}</span><button onClick={() => cart.setPromo(null)} className="text-xs text-slate-500 hover:text-rose-600">Remove</button></div>
          {quote.promo?.problem && <p className="mt-1 text-xs text-rose-700">{promoProblem(quote.promo)}</p>}
        </div>
      ) : (
        <form onSubmit={(e) => { e.preventDefault(); if (code.trim()) { cart.setPromo(code.trim().toUpperCase()); setCode('') } }} className="mt-4 flex gap-2">
          <input value={code} maxLength={20} onChange={(e) => setCode(e.target.value)} aria-label="Promo code" placeholder="Promo code" className="input" />
          <button className="btn-outline shrink-0">Apply</button>
        </form>
      )}
      <div className="mt-5 flex items-end justify-between border-t border-dashed border-slate-200 pt-4">
        <span className="font-semibold text-slate-700">Total payable</span>
        <span className="text-2xl font-extrabold text-brand-800" data-total>{rs(quote.total)}</span>
      </div>
      {quote.parcels.some((p) => !p.delivery) && <p className="mt-1 text-right text-xs text-slate-500">Without delivery. Choose your district first.</p>}
      {broken ? (
        <>
          <button disabled className="btn-primary mt-5 w-full py-3.5 text-base">Proceed to checkout <ArrowRight size={17} /></button>
          <p className="mt-2 text-center text-xs text-rose-600">Please check the products marked in red first.</p>
        </>
      ) : <Link to={cart.mine ? '/checkout' : '/login?next=%2Fcheckout'} className="btn-primary mt-5 w-full py-3.5 text-base">{cart.mine ? 'Proceed to checkout' : 'Log in and check out'} <ArrowRight size={17} /></Link>}
      <Link to="/shop" className="btn-ghost mt-2 w-full">Continue shopping</Link>
      <div className="mt-5 space-y-2 text-xs text-slate-500">
        <div className="flex items-center gap-2"><ShieldCheck size={14} className="text-brand-600" /> Secure payments · Buyer protection</div>
        <div className="flex items-center gap-2"><Truck size={14} className="text-brand-600" /> Seller delivery, courier or free self-pickup per store</div>
      </div>
    </div>
  )
}

export default function Cart() {
  const cart = useCart({ prices: true })
  const { t, lang, toast } = useApp()
  const site = useSite()
  const { quote } = cart

  if (cart.loading) return <div className="container-x py-16" aria-busy="true"><div className="card h-64 animate-pulse bg-slate-50" /></div>
  if (cart.error && !quote) return <div className="container-x py-16"><EmptyState emoji="🌧️" title="We can’t show your cart now" text={problemText(cart.error)} action={<button className="btn-primary" onClick={cart.refetch}>Try again</button>} /></div>
  const gone = quote?.unavailable ?? []
  const clean = async () => { try { for (const id of gone) await cart.remove(id) } catch (e) { toast(problemText(e), 'error') } }
  const goneNote = gone.length > 0 && <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-rose-50 p-4 text-sm text-rose-700"><span>{gone.length === 1 ? 'One product is' : `${gone.length} products are`} no longer on ApePola.</span><button className="btn-outline bg-white px-3 py-1.5 text-xs" onClick={clean}>Remove from cart</button></div>

  if (!quote?.parcels.length)
    return <div className="container-x space-y-4 py-16">{goneNote}<EmptyState emoji="🧺" title="Your basket is empty" text="Discover fresh produce and handmade goods from local entrepreneurs." action={<Link to="/shop" className="btn-primary">Start shopping</Link>} /></div>

  const many = quote.parcels.length
  return (
    <>
      <PageHeader title="Your basket" subtitle={many === 1 ? 'Everything comes from one shop.' : `${many} shops = ${many} parcels. Each shop sends its own parcel, with its own delivery charge.`} crumbs={[{ label: 'Cart' }]}>
        <DistrictPicker value={cart.districtId} onChange={cart.chooseDistrict} />
      </PageHeader>
      <div className={`container-x grid grid-cols-[minmax(0,1fr)] gap-8 py-8 transition lg:grid-cols-[minmax(0,1fr)_380px] ${cart.updating ? 'opacity-70' : ''}`} aria-busy={cart.updating}>
        <div className="space-y-5">
          {goneNote}
          {cart.error && <p role="alert" className="rounded-xl bg-rose-50 p-3 text-sm text-rose-700">{problemText(cart.error)} These prices may be old.</p>}
          {quote.parcels.map((p, i) => (
            <div key={p.store.id} className="card overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 bg-gradient-to-r from-brand-50 to-white px-5 py-3">
                <Link to={`/stores/${p.store.slug}`} className="font-bold text-slate-800 hover:text-brand-700">{p.store.name} <span className="text-xs font-normal text-slate-500">· {site.districtName(p.store.districtId, lang)}</span></Link>
                {many > 1 && <span className="chip bg-white text-slate-500 ring-1 ring-slate-200"><Package size={12} /> {parcelLabel(i, many)}</span>}
              </div>
              <div className="divide-y divide-slate-100">{p.items.map((it) => <Line key={it.variantId} item={it} cart={cart} />)}</div>
              <div className="space-y-3 border-t border-slate-100 bg-slate-50/60 px-5 py-4">
                <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                  <span className="font-semibold text-slate-700">Delivery for this store</span>
                  <span className="text-slate-600">Products <b className="text-slate-900">{rs(p.productsTotal)}</b> · Delivery <b className="text-slate-900">{p.delivery ? free(p.deliveryCharge) : '—'}</b></span>
                </div>
                {p.readyDate && <div className="flex items-center gap-1.5 text-xs text-slate-600"><Clock size={13} className="text-brand-600" /> {readyText(p.readyDate, t, lang)}</div>}
                <Delivery parcel={p} cart={cart} />
              </div>
            </div>
          ))}
        </div>
        <div><Summary cart={cart} /></div>
      </div>
    </>
  )
}

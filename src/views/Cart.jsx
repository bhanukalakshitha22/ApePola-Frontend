'use client'
import { useState } from 'react'
import { Link, useNavigate } from '@/lib/router'
import { Trash2, Tag, Truck, ShieldCheck, Bookmark, ArrowRight, Package } from 'lucide-react'
import { AvailabilityInfo, ReadyBy } from '@/components/availability'
import { isLimited } from '@/data/availability'
import { VerifiedTick } from '@/components/verification'
import { useApp, money } from '@/context/AppContext'
import { DeliveryChooser, DistrictPicker } from '@/components/delivery'
import { sellerById, productById, promoCodes, effectivePrice, maxOrder, productPath } from '@/data/catalog'
import { QtyStepper, NextTierHint } from '@/components/tiers'
import { Thumb, EmptyState, PageHeader } from '@/components/ui'

/** "Parcel 1 of 2". Nothing when there is only one shop. */
export const parcelLabel = (i, total) => (total > 1 ? `Parcel ${i + 1} of ${total}` : null)
const deliveryLabel = (o) => (!o ? 'Delivery' : o.method === 'pickup' ? `Pickup, ${o.location?.town ?? 'from the shop'}` : o.method === 'seller' ? 'Delivery by the shop' : ['Delivery', o.label ?? 'courier'].join(', '))

/** What one shop's parcel costs: its products and its own delivery charge. */
function ParcelLines({ group, label }) {
  const s = sellerById(group.sellerId)
  return (
    <div className="rounded-xl border border-slate-200 p-3" data-parcel>
      {label && <div className="flex items-center gap-1.5 font-bold text-slate-800"><Package size={14} className="text-brand-600" /> {label}</div>}
      <div className={label ? 'text-xs text-slate-500' : 'font-semibold text-slate-800'}>{s.name}, {s.district}</div>
      <div className="mt-2 space-y-1.5">
        {group.items.map((it) => (
          <div key={it.key} className="flex justify-between gap-3 text-slate-600"><span className="min-w-0 break-words">{it.product.name}{it.variant && ` (${it.variant})`} × {it.qty}</span><span className="shrink-0">{money(it.line)}</span></div>
        ))}
        <div className="flex justify-between gap-3 text-slate-600"><span>{deliveryLabel(group.chosen)}</span><span className="shrink-0">{!group.chosen ? '—' : group.delivery ? money(group.delivery) : 'Free'}</span></div>
      </div>
    </div>
  )
}

export function OrderSummary({ children, compact = false, summary }) {
  const { cartSummary: cart, promo, setPromo, toast, t } = useApp()
  const cartSummary = summary ?? cart
  const [code, setCode] = useState('')
  // A free delivery code removes the charges shown in the parcels.
  const freeDelivery = cartSummary.groups.reduce((a, g) => a + g.delivery, 0) - cartSummary.delivery
  const apply = (e) => {
    e.preventDefault()
    const c = code.trim().toUpperCase()
    if (promoCodes[c]) { setPromo(c); toast(`Promo applied: ${promoCodes[c].label}`); setCode('') }
    else toast('Invalid promo code', 'error')
  }
  return (
    <div className="card sticky top-44 p-6">
      <h3 className="text-lg font-bold text-slate-900">Order summary</h3>
      <div className="mt-4 space-y-2.5 text-sm">
        {cartSummary.groups.map((g, i) => <ParcelLines key={g.sellerId} group={g} label={parcelLabel(i, cartSummary.groups.length)} />)}
        {cartSummary.tierSavings > 0 && <div className="text-xs font-semibold text-brand-700">{t('tierDiscount')}: {money(cartSummary.tierSavings)} already taken off</div>}
        {freeDelivery > 0 && <div className="flex justify-between text-brand-700"><span>Free delivery ({promo})</span><span>− {money(freeDelivery)}</span></div>}
        {cartSummary.discount > 0 && <div className="flex justify-between text-brand-700"><span>Discount ({promo})</span><span>− {money(cartSummary.discount)}</span></div>}
      </div>
      {!compact && (
        promo ? (
          <div className="mt-4 flex items-center justify-between rounded-xl bg-brand-50 px-3 py-2 text-sm">
            <span className="flex items-center gap-2 font-semibold text-brand-700"><Tag size={14} /> {promo} · {promoCodes[promo].label}</span>
            <button onClick={() => setPromo(null)} className="text-xs text-slate-500 hover:text-rose-600">Remove</button>
          </div>
        ) : (
          <form onSubmit={apply} className="mt-4 flex gap-2">
            <input value={code} onChange={(e) => setCode(e.target.value)} placeholder="Promo code (try LOCAL10)" className="input" />
            <button className="btn-outline shrink-0">Apply</button>
          </form>
        )
      )}
      <div className="mt-5 flex items-end justify-between border-t border-dashed border-slate-200 pt-4">
        <span className="font-semibold text-slate-700">Total payable</span>
        <span className="text-2xl font-extrabold text-brand-800">{money(cartSummary.total)}</span>
      </div>
      {children}
      <div className="mt-5 space-y-2 text-xs text-slate-500">
        <div className="flex items-center gap-2"><ShieldCheck size={14} className="text-brand-600" /> Secure payments · Buyer protection</div>
        <div className="flex items-center gap-2"><Truck size={14} className="text-brand-600" /> Seller delivery, courier or free self-pickup per store</div>
      </div>
    </div>
  )
}

export default function Cart() {
  const { cartSummary, updateQty, removeFromCart, saveForLater, saved, moveToCart } = useApp()
  const navigate = useNavigate()

  if (!cartSummary.groups.length)
    return (
      <div className="container-x py-16">
        <EmptyState emoji="🧺" title="Your basket is empty" text="Discover fresh produce and handmade goods from local entrepreneurs." action={<Link to="/shop" className="btn-primary">Start shopping</Link>} />
        {saved.length > 0 && <SavedItems saved={saved} moveToCart={moveToCart} />}
      </div>
    )

  return (
    <>
      <PageHeader title="Your basket" subtitle={cartSummary.groups.length === 1 ? 'Everything comes from one shop.' : `${cartSummary.groups.length} shops = ${cartSummary.groups.length} parcels. Each shop sends its own parcel, with its own delivery charge.`} crumbs={[{ label: 'Cart' }]}>
        <DistrictPicker />
      </PageHeader>
      <div className="container-x grid grid-cols-[minmax(0,1fr)] gap-8 py-8 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="space-y-5">
          {cartSummary.groups.map((g, gi) => {
            const s = sellerById(g.sellerId)
            return (
              <div key={g.sellerId} className="card overflow-hidden">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 bg-gradient-to-r from-brand-50 to-white px-5 py-3">
                  <Link to={`/stores/${s.slug}`} className="flex items-center gap-2 font-bold text-slate-800 hover:text-brand-700">
                    <span className="text-xl">{s.emoji}</span> {s.name} <VerifiedTick id={s.id} size={15} />
                    <span className="text-xs font-normal text-slate-500">· {s.town}, {s.district}</span>
                  </Link>
                  {cartSummary.groups.length > 1 && <span className="chip bg-white text-slate-500 ring-1 ring-slate-200"><Package size={12} /> {parcelLabel(gi, cartSummary.groups.length)}</span>}
                </div>
                <div className="divide-y divide-slate-100">
                  {g.items.map((it) => (
                    <div key={it.key} className="flex gap-4 p-5">
                      <Link to={productPath(it.productId)}><Thumb emoji={it.product.emoji} bg={it.product.bg} className="h-24 w-24 shrink-0 rounded-xl" size="text-4xl" /></Link>
                      <div className="flex min-w-0 flex-1 flex-col">
                        <div className="flex justify-between gap-4">
                          <div>
                            <Link to={productPath(it.productId)} className="font-semibold text-slate-800 hover:text-brand-700">{it.product.name}</Link>
                            <div className="text-xs text-slate-500">{it.variant && <span className="mr-2">{it.variant} ·</span>}{it.saved > 0 && <span className="mr-1 line-through">{money(effectivePrice(it.product))}</span>}<span className={it.saved > 0 ? 'font-bold text-brand-700' : ''}>{money(it.unitPrice)}</span> / {it.product.unit}</div>
                            <NextTierHint product={it.product} qty={it.units} className="mt-1" />
                            <div className="mt-1 flex flex-wrap gap-1"><AvailabilityInfo product={it.product} /></div>
                            {isLimited(it.product) && it.qty > it.product.stock && <div className="mt-1 text-xs font-semibold text-rose-600">{it.product.stock > 0 ? `Only ${it.product.stock} available` : 'Out of stock'}</div>}
                          </div>
                          <div className="text-right">
                            <div className="font-bold text-slate-900">{money(it.line)}</div>
                            {it.saved > 0 && <div className="text-xs font-semibold text-brand-700">− {money(it.saved)}</div>}
                          </div>
                        </div>
                        <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-3">
                          <QtyStepper small value={it.qty} min={it.product.minQty} max={Math.max(it.qty, maxOrder(it.product))} onChange={(n) => updateQty(it.key, n)} onRemove={() => removeFromCart(it.key)} />
                          <div className="flex gap-1">
                            <button onClick={() => saveForLater(it.key)} className="btn-ghost px-2.5 py-1.5 text-xs"><Bookmark size={14} /> Save for later</button>
                            <button onClick={() => removeFromCart(it.key)} className="btn-ghost px-2.5 py-1.5 text-xs hover:text-rose-600"><Trash2 size={14} /> Remove</button>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="space-y-3 border-t border-slate-100 bg-slate-50/60 px-5 py-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                    <span className="font-semibold text-slate-700">Delivery for this store</span>
                    <span className="text-slate-600">Store subtotal <b className="text-slate-900">{money(g.subtotal)}</b> · Delivery <b className="text-slate-900">{g.chosen ? (g.delivery ? money(g.delivery) : 'Free') : '—'}</b></span>
                  </div>
                  <ReadyBy group={g} />
                  <DeliveryChooser group={g} compact />
                </div>
              </div>
            )
          })}
          {saved.length > 0 && <SavedItems saved={saved} moveToCart={moveToCart} />}
        </div>
        <div>
          <OrderSummary>
            <button disabled={cartSummary.blocked.length > 0 || cartSummary.unavailable.length > 0} onClick={() => navigate('/checkout')} className="btn-primary mt-5 w-full py-3.5 text-base">Proceed to checkout <ArrowRight size={17} /></button>
            {cartSummary.blocked.length > 0 && <p className="mt-2 text-center text-xs text-rose-600">Some stores can't deliver to your district.</p>}
            {cartSummary.unavailable.length > 0 && <p className="mt-2 text-center text-xs text-rose-600">Remove {cartSummary.unavailable.map((i) => i.product.name).join(', ')} to continue. It can&apos;t be ordered now.</p>}
            <Link to="/shop" className="btn-ghost mt-2 w-full">Continue shopping</Link>
          </OrderSummary>
        </div>
      </div>
    </>
  )
}

function SavedItems({ saved, moveToCart }) {
  return (
    <div className="card mt-6 p-5">
      <h3 className="mb-4 font-bold text-slate-800">Saved for later ({saved.length})</h3>
      <div className="grid gap-3 sm:grid-cols-2">
        {saved.map((i) => {
          const p = productById(i.productId)
          return (
            <div key={i.key} className="flex items-center gap-3 rounded-xl border border-slate-100 p-3">
              <Thumb emoji={p.emoji} bg={p.bg} className="h-14 w-14 rounded-lg" size="text-2xl" />
              <div className="flex-1"><div className="text-sm font-semibold">{p.name}</div><div className="text-xs text-slate-500">{money(effectivePrice(p))}</div></div>
              <button className="btn-outline px-3 py-1.5 text-xs" onClick={() => moveToCart(i.key)}>Move to cart</button>
            </div>
          )
        })}
      </div>
    </div>
  )
}

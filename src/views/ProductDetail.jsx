'use client'
import { useState } from 'react'
import { Link, useNavigate } from '@/lib/router'
import { Heart, MapPin, Share2, RotateCcw } from 'lucide-react'
import { useApp, money } from '@/context/AppContext'
import { productById, sellerById, products, categoryById, effectivePrice, priceFor, maxOrder, productName, productDescription } from '@/data/catalog'
import { ProductCard, Stars, Thumb, EmptyState } from '@/components/ui'
import { useReviews } from '@/context/ReviewsContext'
import { CustomerReview } from '@/components/reviews'
import { AvailabilityInfo, useAvailability } from '@/components/availability'
import { CustomOrderBox } from '@/components/customOrders'
import { VerificationInfo, VerifiedTick } from '@/components/verification'
import { QtyStepper, TierTable } from '@/components/tiers'
import { DistrictPicker } from '@/components/delivery'
import { courierById, methodMeta } from '@/data/delivery'

export default function ProductDetail({ id }) {
  const navigate = useNavigate()
  const { addToCart, favourites, toggleFavourite, toast, t, optionsFor, deliveryDistrict, lang } = useApp()
  const { reviewsOfProduct, statsOfProduct, statsOfStore } = useReviews()
  const product = productById(id)
  const [qty, setQty] = useState(product?.minQty ?? 1)
  const [variant, setVariant] = useState(product?.variants[0]?.options[0] ?? null)
  const [tab, setTab] = useState('desc')
  const [activeImg, setActiveImg] = useState(0)
  const [reviewSort, setReviewSort] = useState('new')

  const availability = useAvailability(product)

  if (!product) return <div className="container-x py-20"><EmptyState title="Product not found" action={<Link to="/shop" className="btn-primary">Back to shop</Link>} /></div>

  const seller = sellerById(product.sellerId)
  const cat = categoryById(product.category)
  const price = effectivePrice(product)
  const fav = favourites.includes(product.id)
  const deliveryOpts = optionsFor(product.sellerId, priceFor(product, qty) * qty)
  const productReviews = reviewsOfProduct(product.id) // newest first
  if (reviewSort !== 'new') productReviews.sort((a, b) => (reviewSort === 'high' ? b.rating - a.rating : a.rating - b.rating))
  const stats = statsOfProduct(product.id)
  const storeStats = statsOfStore(seller.id)
  const related = products.filter((p) => p.category === product.category && p.id !== product.id).slice(0, 4)
  const { canOrder, soldOut } = availability
  const gallery = [product.bg, 'from-white to-slate-50', 'from-sun-100 to-white', 'from-brand-50 to-white']

  return (
    <div className="container-x py-8">
      <div className="mb-6 flex items-center gap-2 text-xs text-slate-500">
        <Link to="/" className="hover:text-brand-700">Home</Link> /
        <Link to={`/shop?category=${cat.id}`} className="hover:text-brand-700">{cat.name}</Link> /
        <span className="text-slate-700">{productName(product, lang)}</span>
      </div>

      <div className="grid gap-10 lg:grid-cols-2">
        {/* gallery */}
        <div>
          <div className="card relative overflow-hidden">
            <Thumb emoji={product.emoji} bg={gallery[activeImg]} className="aspect-square" size="text-[9rem]" />
            {product.discountPrice && <span className="chip absolute left-4 top-4 bg-sun-400 px-3 py-1.5 text-sm text-brand-950">Save {money(product.price - product.discountPrice)}</span>}
          </div>
          <div className="mt-3 grid grid-cols-4 gap-3">
            {gallery.map((g, i) => (
              <button key={i} onClick={() => setActiveImg(i)} className={`overflow-hidden rounded-xl ring-2 transition ${activeImg === i ? 'ring-brand-500' : 'ring-transparent hover:ring-brand-200'}`}>
                <Thumb emoji={product.emoji} bg={g} className="aspect-square" size="text-3xl" />
              </button>
            ))}
          </div>
        </div>

        {/* info */}
        <div>
          <Link to={`/stores/${seller.slug}`} className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700 hover:underline">
            {seller.emoji} {seller.name} <VerifiedTick id={seller.id} size={15} />
          </Link>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900">{productName(product, lang)}</h1>
          <div className="mt-3 flex flex-wrap items-center gap-3 text-sm text-slate-500">
            <Stars value={stats.avg} showValue count={stats.count} />
            <span>·</span>
            <span>{product.sold.toLocaleString()} sold</span>
            <span>·</span>
            <span className="flex items-center gap-1"><MapPin size={14} /> {seller.town}, {seller.district}</span>
          </div>

          <div className="mt-6 flex items-end gap-3">
            <span className="text-4xl font-extrabold text-brand-800">{money(price)}</span>
            {product.discountPrice && <span className="pb-1 text-lg text-slate-400 line-through">{money(product.price)}</span>}
            <span className="pb-1.5 text-sm text-slate-500">per {product.unit}</span>
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            {product.type === 'in-stock' && !soldOut && <span className="chip bg-brand-50 text-brand-700">● In stock · {product.stock} available</span>}
            {soldOut && <span className="chip bg-slate-800 text-white">Out of stock</span>}
            {['weekly', 'season'].includes(product.type) && canOrder && <span className="chip bg-brand-50 text-brand-700">{product.stock} available{product.type === 'weekly' ? ' for the next harvest' : ''}</span>}
            <AvailabilityInfo product={product} />
            <span className="chip bg-slate-100 text-slate-600">Min {product.minQty} · Max {product.maxQty} per order</span>
          </div>

          {canOrder && <TierTable product={product} qty={qty} onPick={setQty} />}

          {product.variants.map((v) => (
            <div key={v.name} className="mt-6">
              <div className="mb-2 text-sm font-semibold text-slate-700">{v.name}: <span className="text-brand-700">{variant}</span></div>
              <div className="flex flex-wrap gap-2">
                {v.options.map((o) => (
                  <button key={o} onClick={() => setVariant(o)} className={`rounded-xl border px-4 py-2 text-sm font-medium transition ${variant === o ? 'border-brand-600 bg-brand-50 text-brand-700' : 'border-slate-200 text-slate-600 hover:border-brand-300'}`}>{o}</button>
                ))}
              </div>
            </div>
          ))}

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <div className="flex w-full sm:w-auto"><QtyStepper value={qty} min={product.minQty} max={Math.max(product.minQty, maxOrder(product))} onChange={setQty} /></div>
            <button disabled={!canOrder} onClick={() => addToCart(product.id, qty, variant)} className="btn-primary min-w-[45%] flex-1 py-3.5 text-sm sm:min-w-0 sm:text-base">{t('addToCart')}</button>
            <button disabled={!canOrder} onClick={() => { addToCart(product.id, qty, variant); navigate('/checkout') }} className="btn-sun min-w-[45%] flex-1 py-3.5 text-sm sm:min-w-0 sm:text-base">Buy now</button>
            <button onClick={() => toggleFavourite(product.id)} className="btn-outline p-3.5" aria-label="Favourite"><Heart size={18} className={fav ? 'fill-rose-500 text-rose-500' : ''} /></button>
            <button onClick={() => { navigator.clipboard?.writeText(window.location.href); toast('Product link copied — share it on WhatsApp or Facebook!') }} className="btn-outline p-3.5" aria-label="Share"><Share2 size={18} /></button>
          </div>

          <CustomOrderBox product={product} />

          <div className="mt-8 rounded-2xl border border-slate-100 bg-slate-50/70 p-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm font-bold text-slate-800">Delivery & pickup options</span>
              <DistrictPicker />
            </div>
            {deliveryOpts.length ? (
              <div className="space-y-2">
                {deliveryOpts.map((o) => (
                  <div key={o.key} className="flex items-center gap-3 rounded-xl bg-white px-3 py-2.5 text-sm ring-1 ring-slate-100">
                    <span className="text-lg">{o.method === 'courier' ? courierById(o.partnerId).logo : methodMeta[o.method].icon}</span>
                    <span className="flex-1">
                      <span className="font-semibold text-slate-800">{o.method === 'courier' ? courierById(o.partnerId).name : o.method === 'pickup' ? `Self-pickup · ${o.location.label}` : `Delivered by ${seller.name}`}</span>
                      <span className="block text-xs text-slate-500">{o.method === 'pickup' ? `${o.location.town} · ${o.location.hours}` : o.eta}</span>
                    </span>
                    <b className={o.fee ? 'text-slate-800' : 'text-brand-700'}>{o.fee ? money(o.fee) : 'Free'}</b>
                  </div>
                ))}
              </div>
            ) : <div className="rounded-xl bg-rose-50 p-3 text-sm text-rose-700">Not available in {deliveryDistrict}. Try another district.</div>}
            <div className="mt-3 flex items-center gap-2 text-xs text-slate-500"><RotateCcw size={13} /> {product.category === 'vegetables' || product.category === 'dairy' ? 'Perishable · report issues within 24 hours' : '7-day return policy'}</div>
          </div>

          {/* seller box */}
          <div className="card mt-6 flex flex-wrap items-center gap-4 p-4 sm:flex-nowrap">
            <div className={`grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-gradient-to-br ${seller.cover} text-3xl`}>{seller.emoji}</div>
            <div className="flex-1">
              <div className="flex items-center gap-1 font-bold text-slate-800">{seller.name}</div>
              <div className="my-1"><VerificationInfo id={seller.id} name={seller.name} /></div>
              <div className="text-xs text-slate-500">{seller.type} · Replies {seller.responseTime} · {storeStats.avg}★ ({storeStats.count})</div>
            </div>
            <Link to={`/stores/${seller.slug}`} className="btn-outline w-full sm:w-auto">Visit store</Link>
          </div>
        </div>
      </div>

      {/* tabs */}
      <div className="mt-14">
        <div className="flex gap-6 border-b border-slate-200">
          {[['desc', 'Description'], ['reviews', `Reviews (${stats.count})`], ['policy', 'Delivery & returns']].map(([k, l]) => (
            <button key={k} onClick={() => setTab(k)} className={`-mb-px border-b-2 pb-3 text-sm font-semibold transition ${tab === k ? 'border-brand-600 text-brand-700' : 'border-transparent text-slate-500 hover:text-slate-700'}`}>{l}</button>
          ))}
        </div>
        <div className="py-8">
          {tab === 'desc' && (
            <div className="grid gap-8 lg:grid-cols-[2fr_1fr]">
              <div className="space-y-4 leading-relaxed text-slate-600">
                <p>{productDescription(product, lang)}</p>
                <p>{seller.story}</p>
              </div>
              <dl className="card divide-y divide-slate-100 text-sm">
                {[['Category', `${cat.name} › ${product.sub}`], ['Unit', product.unit], ['Product type', product.type.replace('-', ' ')], ['Origin', `${seller.town}, ${seller.district}`], ['Seller', seller.name]].map(([k, v]) => (
                  <div key={k} className="flex justify-between gap-4 px-4 py-3"><dt className="text-slate-500">{k}</dt><dd className="text-right font-medium capitalize text-slate-800">{v}</dd></div>
                ))}
              </dl>
            </div>
          )}
          {tab === 'reviews' && (
            <div className="grid gap-10 lg:grid-cols-[280px_1fr]">
              <div className="card p-6 text-center">
                <div className="text-5xl font-extrabold text-slate-900">{stats.avg.toFixed(1)}</div>
                <Stars value={stats.avg} size={18} />
                <div className="mt-1 text-sm text-slate-500">{stats.count} verified ratings<br />{productReviews.length} with a written review</div>
                <div className="mt-5 space-y-2">
                  {stats.dist.map(([n, c]) => {
                    const pct = stats.count ? Math.round((c / stats.count) * 100) : 0
                    return (
                      <div key={n} className="flex items-center gap-2 text-xs">
                        <span className="w-6">{n}★</span>
                        <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-sun-400" style={{ width: `${pct}%` }} /></div>
                        <span className="w-8 text-right text-slate-400">{c && !pct ? '<1' : pct}%</span>
                      </div>
                    )
                  })}
                </div>
              </div>
              <div className="space-y-4">
                {productReviews.length > 1 && <div className="flex justify-end"><select aria-label="Sort reviews" className="input w-auto" value={reviewSort} onChange={(e) => setReviewSort(e.target.value)}><option value="new">Newest first</option><option value="high">Highest rating first</option><option value="low">Lowest rating first</option></select></div>}
                {productReviews.map((r) => <CustomerReview key={r.id} r={r} />)}
                {!productReviews.length && <EmptyState emoji="⭐" title="No written reviews yet" text="Bought this product? Open the order in My orders to write the first review." />}
              </div>
            </div>
          )}
          {tab === 'policy' && (
            <div className="grid gap-4 md:grid-cols-2">
              <div className="card p-6"><h4 className="font-bold">Delivery</h4><p className="mt-2 text-sm text-slate-600">Each entrepreneur chooses how they deliver: their own delivery within their coverage area, a third-party courier, or free self-pickup from their location. Charges are shown at checkout for your district. Orders from several entrepreneurs ship as separate parcels, each with its own status and tracking.</p></div>
              <div className="card p-6"><h4 className="font-bold">Returns & refunds</h4><p className="mt-2 text-sm text-slate-600">Non-perishable items can be returned within 7 days if damaged or not as described. Perishables must be reported within 24 hours with a photo. Refunds are processed to the original payment method.</p></div>
            </div>
          )}
        </div>
      </div>

      {related.length > 0 && (
        <section className="mt-4">
          <h2 className="mb-6 text-2xl font-extrabold text-slate-900">You may also like</h2>
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4 lg:gap-6">{related.map((p) => <ProductCard key={p.id} product={p} />)}</div>
        </section>
      )}
    </div>
  )
}

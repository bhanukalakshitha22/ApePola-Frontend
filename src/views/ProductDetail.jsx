'use client'
import { useState } from 'react'
import { AlertTriangle, Heart, MapPin, RotateCcw, Share2 } from 'lucide-react'
import { CustomOrderBox } from '@/components/customOrders'
import { ReadMore } from '@/components/PolicyLink'
import { Link, useNavigate } from '@/lib/router'
import { useApp } from '@/context/AppContext'
import { AvailabilityChips, DistrictPicker, ProductCard, ProductPicture, PublicReview, Rating, StoreLogo } from '@/components/shop'
import { useSite } from '@/components/SiteData'
import { QtyStepper, TierTable } from '@/components/tiers'
import { EmptyState, Stars } from '@/components/ui'
import { VerificationInfo, VerifiedTick } from '@/components/verification'
import { isFree, levelRows, priceAt, rs } from '@/lib/product'
import { pick } from '@/lib/site'
import { problemText, useQuoteQuery, useReviewsQuery } from '@/store/api'
import { useAddToCart, useCart, useFavourites } from '@/store/hooks'

const TYPES = { 'in-stock': 'Ready to send', weekly: 'Weekly harvest', 'made-to-order': 'Made to order', notice: 'Needs notice', season: 'Seasonal', 'pre-order': 'Pre-order' }
const ICONS = { own: '🛵', courier: '🚚', pickup: '🏪' }

/** Real delivery prices for this product, this quantity and this district. */
function DeliveryPrices({ product, option, qty }) {
  const { districtId, chooseDistrict } = useCart()
  const { lang } = useApp()
  const site = useSite()
  const { data, error, isFetching } = useQuoteQuery({ lines: [{ variantId: option.id, quantity: qty }], choice: districtId ? { districtId } : {} })
  const parcel = data?.parcels[0]
  const options = parcel?.deliveryOptions ?? []
  return (
    <div className="mt-8 rounded-2xl border border-slate-100 bg-slate-50/70 p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm font-bold text-slate-800">Delivery & pickup options</h2>
        <DistrictPicker value={districtId} onChange={chooseDistrict} />
      </div>
      <div className={`space-y-2 ${isFetching && data ? 'opacity-60' : ''}`} aria-live="polite">
        {!districtId && <p className="text-sm text-slate-500">Choose your district to see the delivery price.</p>}
        {options.map((o) => (
          <div key={o.key} className="flex items-center gap-3 rounded-xl bg-white px-3 py-2.5 text-sm ring-1 ring-slate-100">
            <span className="text-lg">{ICONS[o.method]}</span>
            <span className="flex-1">
              <span className="font-semibold text-slate-800">{o.method === 'pickup' ? `Self-pickup · ${o.pickup?.name ?? o.name}` : o.method === 'own' ? `Delivered by ${product.store.name}` : o.name}</span>
              <span className="block text-xs text-slate-500">{o.method === 'pickup' ? o.pickup?.address : o.time}</span>
            </span>
            <b className={isFree(o.charge) ? 'text-brand-700' : 'text-slate-800'}>{isFree(o.charge) ? 'Free' : rs(o.charge)}</b>
          </div>
        ))}
        {error && <p className="text-sm text-rose-700">{problemText(error)}</p>}
        {districtId && parcel && !options.some((o) => o.method !== 'pickup') && <div className="flex gap-2 rounded-xl bg-rose-50 p-3 text-sm text-rose-700"><AlertTriangle size={16} className="mt-0.5 shrink-0" /> This shop can&apos;t deliver to {site.districtName(districtId, lang)}.</div>}
      </div>
      <div className="mt-3 flex items-center gap-2 text-xs text-slate-500"><RotateCcw size={13} /> {['vegetables', 'dairy'].includes(product.category) ? 'Perishable · report issues within 24 hours' : '7-day return policy'}</div>
    </div>
  )
}

function Reviews({ product, first }) {
  const [sort, setSort] = useState('newest')
  const [size, setSize] = useState(first.size)
  const same = sort === 'newest' && size === first.size
  const { data, isFetching } = useReviewsQuery({ of: 'products', slug: product.slug, sort, size }, { skip: same })
  const list = same ? first : data ?? first
  const { average, count } = product.rating
  if (!first.total) return <EmptyState emoji="⭐" title="No reviews yet" text="Only customers who bought this product can review it." />
  return (
    <div className="grid gap-10 lg:grid-cols-[280px_1fr]">
      <div className="card h-fit p-6 text-center">
        <div className="text-5xl font-extrabold text-slate-900">{average.toFixed(1)}</div>
        <Stars value={average} size={18} />
        <div className="mt-1 text-sm text-slate-500">{count} verified {count === 1 ? 'rating' : 'ratings'}</div>
        <div className="mt-5 space-y-2">
          {[5, 4, 3, 2, 1].map((n) => {
            const pct = Math.round(((first.stars[n] ?? 0) / count) * 100)
            return (
              <div key={n} className="flex items-center gap-2 text-xs">
                <span className="w-6">{n}★</span>
                <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-sun-400" style={{ width: `${pct}%` }} /></div>
                <span className="w-8 text-right text-slate-400">{pct}%</span>
              </div>
            )
          })}
        </div>
      </div>
      <div className={`space-y-4 ${isFetching ? 'opacity-60' : ''}`}>
        {first.total > 1 && <div className="flex justify-end"><select aria-label="Sort reviews" className="input w-auto" value={sort} onChange={(e) => setSort(e.target.value)}><option value="newest">Newest first</option><option value="highest">Highest rating first</option><option value="lowest">Lowest rating first</option></select></div>}
        {list.items.map((r) => <PublicReview key={r.id} r={r} storeName={product.store.name} />)}
        {list.items.length < list.total && size < 100 && <div className="text-center"><button className="btn-outline" disabled={isFetching} onClick={() => setSize(Math.min(100, size + 20))}>Show more</button></div>}
      </div>
    </div>
  )
}

export default function ProductDetail({ product, related, firstReviews, custom }) {
  const navigate = useNavigate()
  const { toast, t, lang } = useApp()
  const site = useSite()
  const favourites = useFavourites()
  const { add } = useAddToCart()
  const { store, availability: a } = product
  const [option, setOption] = useState(product.options.find((o) => o.stock !== 0) ?? product.options[0])
  const [qty, setQty] = useState(product.minQty)
  const [tab, setTab] = useState('desc')
  const [shown, setShown] = useState(0)
  const [busy, setBusy] = useState(false)

  const name = pick(product.name, lang)
  const description = pick(product.description, lang)
  const category = site.category(product.category)
  const max = Math.max(product.minQty, Math.min(product.maxQty, option.stock ?? Infinity))
  const canOrder = a.canOrder && option.stock !== 0
  const normal = option.price ?? product.fromPrice
  const price = priceAt(product, option, qty)
  const before = product.discountPrice && Number(product.price) > Number(price) ? product.price : Number(normal) > Number(price) ? normal : null
  const rows = levelRows(product.priceLevels)
  if (rows.length) rows[0] = { ...rows[0], price: Number(normal) }
  const place = site.placeOf(store, lang)

  const order = async (then) => { setBusy(true); const ok = await add(product, option, qty); setBusy(false); if (ok && then) navigate(then) }
  const share = async () => {
    try { await navigator.clipboard.writeText(window.location.href); toast('Product link copied. Share it on WhatsApp or Facebook!') } catch { toast('Copy the address from the top of your browser to share it.', 'error') }
  }
  const facts = [
    ['Category', `${site.categoryName(product.category, lang)} › ${site.categoryName(product.subcategory, lang)}`], ['Unit', product.unit], ['Product type', TYPES[a.type] ?? a.type],
    ['Ingredients', product.ingredients], ['Shelf life', product.shelfLife], ['Origin', place], ['Seller', store.name],
  ].filter(([, v]) => v)

  return (
    <div className="container-x py-8">
      <nav aria-label="Breadcrumb" className="mb-6 flex flex-wrap items-center gap-2 text-xs text-slate-500">
        <Link to="/" className="hover:text-brand-700">Home</Link> /
        <Link to={`/shop?category=${product.category}`} className="hover:text-brand-700">{pick(category?.name, lang)}</Link> /
        <span className="text-slate-700">{name}</span>
      </nav>

      <div className="grid gap-10 lg:grid-cols-2">
        <div>
          <div className="card relative overflow-hidden">
            <ProductPicture src={product.images[shown]} category={product.category} alt={name} className="aspect-square" size="text-[9rem]" eager />
            {product.discountPrice && <span className="chip absolute left-4 top-4 bg-sun-400 px-3 py-1.5 text-sm text-brand-950">Save {rs(product.price - product.discountPrice)}</span>}
          </div>
          {product.images.length > 1 && (
            <div className="mt-3 grid grid-cols-5 gap-3">
              {product.images.map((src, i) => (
                <button key={src} onClick={() => setShown(i)} aria-label={`Photo ${i + 1}`} aria-pressed={shown === i} className={`overflow-hidden rounded-xl ring-2 transition ${shown === i ? 'ring-brand-500' : 'ring-transparent hover:ring-brand-200'}`}>
                  <ProductPicture src={src} category={product.category} className="aspect-square" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div>
          <Link to={`/stores/${store.slug}`} className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700 hover:underline">{store.name} <VerifiedTick level={store.badge} size={15} /></Link>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900">{name}</h1>
          <div className="mt-3 flex flex-wrap items-center gap-3 text-sm text-slate-500">
            <Rating rating={product.rating} size={14} />
            {product.soldCount > 0 && <><span>·</span><span>{product.soldCount.toLocaleString('en-LK')} sold</span></>}
            <span>·</span>
            <span className="flex items-center gap-1"><MapPin size={14} /> {place}</span>
          </div>

          <div className="mt-6 flex items-end gap-3">
            <span className="text-4xl font-extrabold text-brand-800" data-price>{rs(price)}</span>
            {before && <span className="pb-1 text-lg text-slate-400 line-through">{rs(before)}</span>}
            <span className="pb-1.5 text-sm text-slate-500">per {product.unit}</span>
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            {store.isClosed && <span className="chip bg-slate-800 text-white">Shop closed for now</span>}
            {(a.soldOut || (option.stock === 0 && !a.offSeason)) && <span className="chip bg-slate-800 text-white">Out of stock</span>}
            {canOrder && option.stock != null && <span className="chip bg-brand-50 text-brand-700">● {option.stock.toLocaleString('en-LK')} available{a.type === 'weekly' ? ' for the next harvest' : ''}</span>}
            <AvailabilityChips product={product} />
            <span className="chip bg-slate-100 text-slate-600">Min {product.minQty} · Max {product.maxQty} per order</span>
          </div>

          {canOrder && <TierTable rows={rows} qty={qty} onPick={(n) => setQty(Math.min(max, n))} />}

          {product.options.length > 1 && (
            <div className="mt-6">
              <div className="mb-2 text-sm font-semibold text-slate-700">{product.optionName || 'Option'}: <span className="text-brand-700">{option.name}</span></div>
              <div className="flex flex-wrap gap-2">
                {product.options.map((o) => (
                  <button key={o.id} onClick={() => { setOption(o); setQty((n) => Math.max(product.minQty, Math.min(n, product.maxQty, o.stock ?? Infinity))) }} aria-pressed={option.id === o.id} className={`rounded-xl border px-4 py-2 text-sm font-medium transition ${option.id === o.id ? 'border-brand-600 bg-brand-50 text-brand-700' : 'border-slate-200 text-slate-600 hover:border-brand-300'} ${o.stock === 0 ? 'line-through opacity-60' : ''}`}>{o.name}</button>
                ))}
              </div>
            </div>
          )}

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <div className="flex w-full sm:w-auto"><QtyStepper value={qty} min={product.minQty} max={max} onChange={setQty} /></div>
            <button disabled={!canOrder || busy} onClick={() => order()} className="btn-primary min-w-[45%] flex-1 py-3.5 text-sm sm:min-w-0 sm:text-base">{t('addToCart')}</button>
            <button disabled={!canOrder || busy} onClick={() => order('/cart')} className="btn-sun min-w-[45%] flex-1 py-3.5 text-sm sm:min-w-0 sm:text-base">Buy now</button>
            <button onClick={() => favourites.toggle(product)} className="btn-outline p-3.5" aria-label={t('favourites')} aria-pressed={favourites.has(product.id)}><Heart size={18} className={favourites.has(product.id) ? 'fill-rose-500 text-rose-500' : ''} /></button>
            <button onClick={share} className="btn-outline p-3.5" aria-label="Share"><Share2 size={18} /></button>
          </div>

          {custom && !store.isClosed && <CustomOrderBox product={product} settings={custom} />}

          <DeliveryPrices product={product} option={option} qty={qty} />

          <div className="card mt-6 flex flex-wrap items-center gap-4 p-4 sm:flex-nowrap">
            <StoreLogo store={store} className="h-14 w-14 rounded-2xl text-2xl" />
            <div className="flex-1">
              <div className="font-bold text-slate-800">{store.name}</div>
              <div className="my-1"><VerificationInfo level={store.badge} name={store.name} /></div>
              <div className="text-xs text-slate-500">{place}</div>
            </div>
            <Link to={`/stores/${store.slug}`} className="btn-outline w-full sm:w-auto">Visit store</Link>
          </div>
        </div>
      </div>

      {/* All parts are in the first HTML. The tab only hides the others, so Google reads the reviews too. */}
      <div className="mt-14">
        <div className="flex gap-6 border-b border-slate-200">
          {[['desc', 'Description'], ['reviews', `Reviews (${firstReviews.total})`], ['policy', 'Delivery & returns']].map(([k, l]) => (
            <button key={k} onClick={() => setTab(k)} className={`-mb-px border-b-2 pb-3 text-sm font-semibold transition ${tab === k ? 'border-brand-600 text-brand-700' : 'border-transparent text-slate-500 hover:text-slate-700'}`}>{l}</button>
          ))}
        </div>
        <div className="py-8">
          <div hidden={tab !== 'desc'}>
            <div className="grid gap-8 lg:grid-cols-[2fr_1fr]">
              <p className="whitespace-pre-line leading-relaxed text-slate-600">{description}</p>
              <dl className="card h-fit divide-y divide-slate-100 text-sm">
                {facts.map(([k, v]) => <div key={k} className="flex justify-between gap-4 px-4 py-3"><dt className="text-slate-500">{k}</dt><dd className="text-right font-medium text-slate-800">{v}</dd></div>)}
              </dl>
            </div>
          </div>
          <div hidden={tab !== 'reviews'}><Reviews product={product} first={firstReviews} /></div>
          <div hidden={tab !== 'policy'}>
            <div className="grid gap-4 md:grid-cols-2">
              <div className="card p-6"><h3 className="font-bold">Delivery</h3><p className="mt-2 text-sm text-slate-600">Each entrepreneur chooses how they deliver: their own delivery within their coverage area, a third-party courier, or free self-pickup from their location. Charges are shown in your cart for your district. Orders from several entrepreneurs ship as separate parcels, each with its own status and tracking.</p><p className="mt-2 text-sm"><ReadMore slug="delivery" /></p></div>
              <div className="card p-6"><h3 className="font-bold">Returns & refunds</h3><p className="mt-2 text-sm text-slate-600">Non-perishable items can be returned within 7 days if damaged or not as described. Perishables must be reported within 24 hours with a photo. Card and LankaQR payments go back the same way. For a bank transfer, we send the money to your bank account.</p><p className="mt-2 text-sm"><ReadMore slug="returns" /></p></div>
            </div>
          </div>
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

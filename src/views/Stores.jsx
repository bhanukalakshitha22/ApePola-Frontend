'use client'
import { useMemo, useState } from 'react'
import { Link, useParams } from '@/lib/router'
import { Search, MapPin, Clock, Share2, MessageCircle, Star, CalendarDays, Package, Award } from 'lucide-react'
import { useApp, money } from '@/context/AppContext'
import { courierById, defaultDeliveryConfigs } from '@/data/delivery'
import { useReviews } from '@/context/ReviewsContext'
import { useVerification } from '@/context/VerificationContext'
import { ShareStoreModal, storeLink } from '@/components/storeQr'
import { VerificationInfo } from '@/components/verification'
import { CustomerReview } from '@/components/reviews'
import { byFairScore, sellers, sellerBySlug, productsBySeller, categories, provinces, categoryById, sellerStory } from '@/data/catalog'
import { StoreCard, PageHeader, ProductCard, EmptyState } from '@/components/ui'

export function Stores() {
  const [q, setQ] = useState('')
  const [province, setProvince] = useState('')
  const [cat, setCat] = useState('')
  const [level, setLevel] = useState('')
  const { levelOf } = useVerification()
  const { statsOfStore } = useReviews()
  const list = useMemo(
    () =>
      sellers.filter(
        (s) =>
          (!q || `${s.name} ${s.town} ${s.district} ${s.owner}`.toLowerCase().includes(q.toLowerCase())) &&
          (!province || s.province === province) &&
          (!cat || s.categories.includes(cat)) &&
          (!level || levelOf(s.id) === 'business'),
      ).sort(byFairScore(statsOfStore)),
    [q, province, cat, level, levelOf, statsOfStore],
  )
  return (
    <>
      <PageHeader title="Local entrepreneurs" subtitle="Browse digital storefronts run by farmers, artisans and home-based businesses." crumbs={[{ label: 'Stores' }]} />
      <div className="container-x py-8">
        <div className="card mb-8 grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-[1fr_180px_200px_220px]">
          <div className="relative">
            <Search size={17} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input className="input pl-10" placeholder="Search stores, owners or villages…" value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
          <select className="input" value={province} onChange={(e) => setProvince(e.target.value)}>
            <option value="">All provinces</option>
            {provinces.map((p) => <option key={p}>{p}</option>)}
          </select>
          <select className="input" value={cat} onChange={(e) => setCat(e.target.value)}>
            <option value="">All categories</option>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          <select className="input" aria-label="Verification" value={level} onChange={(e) => setLevel(e.target.value)}>
            <option value="">All sellers</option>
            <option value="business">Verified businesses only</option>
          </select>
        </div>
        {list.length ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">{list.map((s) => <StoreCard key={s.id} seller={s} />)}</div>
        ) : (
          <EmptyState emoji="🏪" title="No stores found" text="Try a different search or province." />
        )}
      </div>
    </>
  )
}

export function Storefront() {
  const { slug } = useParams()
  const { toast, deliveryConfigs, lang } = useApp()
  const { reviewsOfStore, statsOfStore, statsOfProduct } = useReviews()
  const seller = sellerBySlug(slug)
  const [tab, setTab] = useState('products')
  const [sort, setSort] = useState('popular')
  const [sharing, setSharing] = useState(false)
  if (!seller) return <div className="container-x py-20"><EmptyState title="Store not found" action={<Link to="/stores" className="btn-primary">Browse stores</Link>} /></div>

  const items = [...productsBySeller(seller.id)].sort(sort === 'rating' ? byFairScore(statsOfProduct) : (a, b) => (sort === 'popular' ? b.sold - a.sold : sort === 'price' ? a.price - b.price : b.createdAt.localeCompare(a.createdAt)))
  const storeReviews = reviewsOfStore(seller.id)
  const stats = statsOfStore(seller.id)
  const dcfg = deliveryConfigs[seller.id] ?? defaultDeliveryConfigs[seller.id]

  return (
    <div>
      <div className={`relative h-56 bg-gradient-to-r ${seller.cover} md:h-72`}>
        <div className="leaf-pattern absolute inset-0" />
        <div className="absolute inset-0 flex items-center justify-end pr-10 text-[9rem] opacity-30 md:text-[12rem]">{seller.emoji}</div>
      </div>
      <div className="container-x">
        <div className="relative -mt-20 flex flex-col gap-6 rounded-3xl bg-white p-6 shadow-xl shadow-brand-900/5 ring-1 ring-slate-100 md:flex-row md:items-end md:p-8">
          <div className="grid h-28 w-28 shrink-0 place-items-center rounded-3xl border-4 border-white bg-gradient-to-br from-brand-50 to-sun-50 text-6xl shadow-lg md:-mt-20">{seller.emoji}</div>
          <div className="flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">{seller.name}</h1>
              <VerificationInfo id={seller.id} name={seller.name} />
              <span className="chip bg-emerald-50 text-emerald-700">● Open now</span>
            </div>
            <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-sm text-slate-500">
              <span className="flex items-center gap-1"><MapPin size={14} /> {seller.town}, {seller.district}, Sri Lanka</span>
              <span className="flex items-center gap-1"><Clock size={14} /> {seller.hours}</span>
              <span className="flex items-center gap-1"><CalendarDays size={14} /> Since {new Date(seller.joined).getFullYear()}</span>
            </div>
            <div className="mt-3 flex flex-wrap gap-1.5">{seller.categories.map((c) => <span key={c} className="chip bg-slate-100 text-slate-600">{categoryById(c).emoji} {categoryById(c).name}</span>)}</div>
          </div>
          <div className="flex gap-2">
            <button className="btn-outline" onClick={() => setSharing(true)}><Share2 size={16} /> Share</button>
            <button className="btn-primary" onClick={() => toast('Chat with seller is coming in Phase 2')}><MessageCircle size={16} /> Contact</button>
          </div>
          {sharing && <ShareStoreModal seller={seller} onClose={() => setSharing(false)} />}
        </div>

        <div className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-4">
          {[
            { icon: Star, v: `${stats.avg} / 5`, l: `${stats.count} customer ratings` },
            { icon: Package, v: seller.products, l: 'Products' },
            { icon: Award, v: seller.sales.toLocaleString(), l: 'Orders fulfilled' },
            { icon: MessageCircle, v: seller.responseTime, l: 'Response time' },
          ].map(({ icon: Icon, v, l }) => (
            <div key={l} className="card flex items-center gap-3 p-4">
              <div className="grid h-11 w-11 place-items-center rounded-xl bg-sun-100 text-sun-600"><Icon size={19} /></div>
              <div><div className="font-extrabold text-slate-900">{v}</div><div className="text-xs text-slate-500">{l}</div></div>
            </div>
          ))}
        </div>

        <div className="mt-10 flex gap-6 border-b border-slate-200">
          {[['products', `Products (${items.length})`], ['about', 'Our story'], ['reviews', `Written reviews (${storeReviews.length})`]].map(([k, l]) => (
            <button key={k} onClick={() => setTab(k)} className={`-mb-px border-b-2 pb-3 text-sm font-semibold ${tab === k ? 'border-brand-600 text-brand-700' : 'border-transparent text-slate-500'}`}>{l}</button>
          ))}
        </div>

        <div className="py-8">
          {tab === 'products' && (
            <>
              <div className="mb-5 flex justify-end">
                <select value={sort} onChange={(e) => setSort(e.target.value)} className="input w-auto">
                  <option value="popular">Most popular</option><option value="rating">Best rated</option><option value="newest">Newest</option><option value="price">Price: low to high</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4 lg:gap-6">{items.map((p) => <ProductCard key={p.id} product={p} />)}</div>
            </>
          )}
          {tab === 'about' && (
            <div className="grid gap-6 lg:grid-cols-[2fr_1fr]">
              <div className="card p-6">
                <h3 className="text-lg font-bold">Meet {seller.owner}</h3>
                <p className="mt-3 leading-relaxed text-slate-600">{sellerStory(seller, lang)}</p>
              </div>
              <div className="card space-y-3 p-6 text-sm">
                <div className="flex justify-between"><span className="text-slate-500">Business type</span><span className="font-medium">{seller.type}</span></div>
                <div className="flex justify-between"><span className="text-slate-500">Pickup location</span><span className="font-medium">{seller.town}</span></div>
                <div className="flex justify-between"><span className="text-slate-500">Operating hours</span><span className="text-right font-medium">{seller.hours}</span></div>
                <div className="rounded-xl bg-brand-50 p-3 text-xs text-brand-800">Share this store: <span className="font-semibold">{storeLink(seller)}</span></div>
              </div>
              <div className="card p-6 lg:col-span-2">
                <h3 className="text-lg font-bold">How you can receive your order</h3>
                <div className="mt-4 grid gap-4 md:grid-cols-3">
                  <div className="rounded-xl bg-brand-50 p-4 text-sm"><div className="font-semibold">🛵 Seller delivery</div>{dcfg.sellerDelivery.enabled ? dcfg.sellerDelivery.areas.map((a) => <div key={a.district} className="mt-1 flex justify-between text-slate-600"><span>{a.district}</span><b>{money(a.fee)}</b></div>) : <div className="mt-1 text-slate-500">Not offered</div>}{dcfg.sellerDelivery.freeOver && <div className="mt-2 text-xs text-brand-700">Free over {money(dcfg.sellerDelivery.freeOver)}</div>}</div>
                  <div className="rounded-xl bg-sky-50 p-4 text-sm"><div className="font-semibold">🚚 Courier (islandwide)</div>{dcfg.courier.enabled ? dcfg.courier.partners.map((id) => <div key={id} className="mt-1 text-slate-600">{courierById(id).logo} {courierById(id).name}</div>) : <div className="mt-1 text-slate-500">Not offered{dcfg.perishable ? ' — perishable products' : ''}</div>}</div>
                  <div className="rounded-xl bg-sun-50 p-4 text-sm"><div className="font-semibold">🏪 Self-pickup · free</div>{dcfg.selfPickup ? dcfg.pickupLocations.map((l) => <div key={l.id} className="mt-1 text-slate-600">{l.label}, {l.town}<div className="text-xs text-slate-400">{l.hours}</div></div>) : <div className="mt-1 text-slate-500">Not offered</div>}</div>
                </div>
              </div>
            </div>
          )}
          {tab === 'reviews' && (
            <div className="space-y-4">
              {storeReviews.length ? storeReviews.map((r) => <CustomerReview key={r.id} r={r} showProduct />) : <EmptyState emoji="⭐" title="No written reviews yet" text="Ratings from verified buyers appear here." />}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

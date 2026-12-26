'use client'
import { useState } from 'react'
import { MapPin, Clock, Share2, MessageCircle, Star, CalendarDays, Package } from 'lucide-react'
import { useApp } from '@/context/AppContext'
import { ShareStoreModal, storeLink } from '@/components/storeQr'
import { VerificationInfo } from '@/components/verification'
import { ProductCard, PublicReview, StoreCover, StoreLogo } from '@/components/shop'
import { useSite } from '@/components/SiteData'
import { EmptyState } from '@/components/ui'
import { hoursText } from '@/lib/hours'
import { isFree, rs } from '@/lib/product'
import { lookOf, pick } from '@/lib/site'
import { useProductsQuery, useReviewsQuery } from '@/store/api'

const SORTS = [['popular', 'Most popular'], ['rating', 'Best rated'], ['newest', 'Newest'], ['price-low', 'Price: low to high']]

const More = ({ list, busy, onClick }) => list.items.length < list.total && <div className="mt-8 text-center"><button className="btn-outline" disabled={busy} onClick={onClick}>Show more</button></div>

/** The first list comes from the server, for Google and speed. Another order or a longer list comes from the backend. */
function Products({ store, first }) {
  const [sort, setSort] = useState('popular')
  const [size, setSize] = useState(first.size)
  const same = sort === 'popular' && size === first.size
  const { data, isFetching } = useProductsQuery({ store: store.slug, sort, size }, { skip: same })
  const list = same ? first : data ?? first
  if (!first.total) return <EmptyState emoji="🌱" title="No products yet" text="This shop is getting its products ready." />
  return (
    <>
      <div className="mb-5 flex justify-end">
        <select aria-label="Sort" value={sort} onChange={(e) => setSort(e.target.value)} className="input w-auto">{SORTS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
      </div>
      <div className={`grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4 lg:gap-6 ${isFetching ? 'opacity-50' : ''}`}>{list.items.map((p) => <ProductCard key={p.id} product={p} />)}</div>
      {size < 100 && <More list={list} busy={isFetching} onClick={() => setSize(Math.min(100, size + 24))} />}
    </>
  )
}

function Reviews({ store, first }) {
  const { lang } = useApp()
  const [size, setSize] = useState(first.size)
  const { data, isFetching } = useReviewsQuery({ of: 'stores', slug: store.slug, size }, { skip: size === first.size })
  const list = data ?? first
  if (!list.items.length) return <EmptyState emoji="⭐" title="No reviews yet" text="Reviews from verified buyers appear here." />
  return (
    <div className="space-y-4">
      {list.items.map((r) => <PublicReview key={r.id} r={r} storeName={store.name} productName={pick(r.product?.name, lang)} />)}
      {size < 100 && <More list={list} busy={isFetching} onClick={() => setSize(Math.min(100, size + 20))} />}
    </div>
  )
}

function DeliveryWays({ delivery, store }) {
  const { lang } = useApp()
  const site = useSite()
  const { own, couriers, pickup } = delivery
  const none = <div className="mt-1 text-slate-500">Not offered</div>
  return (
    <div className="card p-6 lg:col-span-2">
      <h2 className="text-lg font-bold">How you can receive your order</h2>
      <div className="mt-4 grid gap-4 md:grid-cols-3">
        <div className="rounded-xl bg-brand-50 p-4 text-sm">
          <div className="font-semibold">🛵 Seller delivery</div>
          {own.enabled && own.areas.length ? own.areas.map((a) => <div key={a.districtId} className="mt-1 flex justify-between gap-3 text-slate-600"><span>{site.districtName(a.districtId, lang)}</span><b>{isFree(a.charge) ? 'Free' : rs(a.charge)}</b></div>) : none}
          {own.freeAbove && <div className="mt-2 text-xs text-brand-700">Free over {rs(own.freeAbove)}</div>}
        </div>
        <div className="rounded-xl bg-sky-50 p-4 text-sm">
          <div className="font-semibold">🚚 Courier</div>
          {couriers.length ? couriers.map((c) => <div key={c.name} className="mt-1 text-slate-600">{c.name}{c.fromCharge && ` · from ${rs(c.fromCharge)}`}</div>) : none}
        </div>
        <div className="rounded-xl bg-sun-50 p-4 text-sm">
          <div className="font-semibold">🏪 Self-pickup · free</div>
          {pickup && store.pickupLocations.length ? store.pickupLocations.map((l) => <div key={l.id} className="mt-1 text-slate-600">{l.name}<div className="text-xs text-slate-500">{l.address}</div>{l.openingHours && <div className="text-xs text-slate-400">{hoursText(l.openingHours)}</div>}</div>) : none}
        </div>
      </div>
    </div>
  )
}

export default function Storefront({ store, categories, firstProducts, delivery, firstReviews }) {
  const { toast, lang } = useApp()
  const site = useSite()
  const [tab, setTab] = useState('products')
  const [sharing, setSharing] = useState(false)
  const hours = hoursText(store.openingHours)
  const { average, count } = store.rating
  return (
    <div>
      <StoreCover store={store} className="h-56 md:h-72" />
      <div className="container-x">
        <div className="relative -mt-20 flex flex-col gap-6 rounded-3xl bg-white p-6 shadow-xl shadow-brand-900/5 ring-1 ring-slate-100 md:flex-row md:items-end md:p-8">
          <StoreLogo store={store} className="h-28 w-28 rounded-3xl border-4 border-white text-5xl shadow-lg md:-mt-20" />
          <div className="flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">{store.name}</h1>
              <VerificationInfo level={store.badge} name={store.name} />
              {store.isClosed && <span className="chip bg-slate-800 text-white">Shop closed for now</span>}
            </div>
            <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-sm text-slate-500">
              <span className="flex items-center gap-1"><MapPin size={14} /> {site.placeOf(store, lang)}, Sri Lanka</span>
              {hours && <span className="flex items-center gap-1"><Clock size={14} /> {hours}</span>}
              <span className="flex items-center gap-1"><CalendarDays size={14} /> Since {new Date(store.since).getFullYear()}</span>
            </div>
            <div className="mt-3 flex flex-wrap gap-1.5">{categories.map((c) => <span key={c} className="chip bg-slate-100 text-slate-600">{lookOf(c).emoji} {site.categoryName(c, lang)}</span>)}</div>
          </div>
          <div className="flex gap-2">
            <button className="btn-outline" onClick={() => setSharing(true)}><Share2 size={16} /> Share</button>
            <button className="btn-primary" onClick={() => toast('Chat with the shop is coming soon.')}><MessageCircle size={16} /> Contact</button>
          </div>
          {sharing && <ShareStoreModal seller={store} onClose={() => setSharing(false)} />}
        </div>

        <div className="mt-6 grid grid-cols-2 gap-4">
          {[
            { icon: Star, v: count ? `${average.toFixed(1)} / 5` : 'New', l: count ? `${count} customer ${count === 1 ? 'rating' : 'ratings'}` : 'No ratings yet' },
            { icon: Package, v: firstProducts.total, l: firstProducts.total === 1 ? 'Product' : 'Products' },
          ].map(({ icon: Icon, v, l }) => (
            <div key={l} className="card flex items-center gap-3 p-4">
              <div className="grid h-11 w-11 place-items-center rounded-xl bg-sun-100 text-sun-600"><Icon size={19} /></div>
              <div><div className="font-extrabold text-slate-900">{v}</div><div className="text-xs text-slate-500">{l}</div></div>
            </div>
          ))}
        </div>

        <div className="mt-10 flex gap-6 border-b border-slate-200">
          {[['products', `Products (${firstProducts.total})`], ['about', 'Our story'], ['reviews', `Reviews (${firstReviews.total})`]].map(([k, l]) => (
            <button key={k} onClick={() => setTab(k)} className={`-mb-px border-b-2 pb-3 text-sm font-semibold ${tab === k ? 'border-brand-600 text-brand-700' : 'border-transparent text-slate-500'}`}>{l}</button>
          ))}
        </div>

        {/* All three parts are in the first HTML. The tab only hides the others, so Google reads them too. */}
        <div className="py-8">
          <div hidden={tab !== 'products'}><Products store={store} first={firstProducts} /></div>
          <div hidden={tab !== 'about'}>
            <div className="grid gap-6 lg:grid-cols-[2fr_1fr]">
              <div className="card p-6">
                <h2 className="text-lg font-bold">About {store.name}</h2>
                <p className="mt-3 whitespace-pre-line leading-relaxed text-slate-600">{pick(store.description, lang) || 'The shop has not written its story yet.'}</p>
              </div>
              <div className="card space-y-3 p-6 text-sm">
                {hours && <div className="flex justify-between gap-4"><span className="text-slate-500">Opening hours</span><span className="text-right font-medium">{hours}</span></div>}
                <div className="flex justify-between gap-4"><span className="text-slate-500">Place</span><span className="text-right font-medium">{site.placeOf(store, lang)}</span></div>
                <div className="break-words rounded-xl bg-brand-50 p-3 text-xs text-brand-800">Share this store: <span className="font-semibold">{storeLink(store)}</span></div>
              </div>
              <DeliveryWays delivery={delivery} store={store} />
            </div>
          </div>
          <div hidden={tab !== 'reviews'}><Reviews store={store} first={firstReviews} /></div>
        </div>
      </div>
    </div>
  )
}

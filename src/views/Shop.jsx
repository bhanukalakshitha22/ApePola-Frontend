'use client'
import { availabilityOf } from '@/data/availability'
import { useReviews } from '@/context/ReviewsContext'
import { useMemo, useState } from 'react'
import { useSearchParams } from '@/lib/router'
import { SlidersHorizontal, X, MapPin, Star, LayoutGrid } from 'lucide-react'
import { byFairScore, products, categories, provinces, districtsOf, townsOf, sellerById, effectivePrice, categoryById } from '@/data/catalog'
import { ProductCard, PageHeader, EmptyState } from '@/components/ui'

export default function Shop() {
  const [params, setParams] = useSearchParams()
  const { statsOfProduct } = useReviews()
  const [showFilters, setShowFilters] = useState(false)
  const q = params.get('q') || ''
  const category = params.get('category') || ''
  const province = params.get('province') || ''
  const district = params.get('district') || ''
  const town = params.get('town') || ''
  const minRating = Number(params.get('rating') || 0)
  const maxPrice = Number(params.get('max') || 0)
  const availability = params.get('avail') || ''
  const sort = params.get('sort') || 'popular'

  const set = (key, value) => {
    const next = new URLSearchParams(params)
    if (value) next.set(key, value)
    else next.delete(key)
    if (key === 'province') { next.delete('district'); next.delete('town') }
    if (key === 'district') next.delete('town')
    setParams(next)
  }

  const list = useMemo(() => {
    let r = products.filter((p) => {
      const s = sellerById(p.sellerId)
      if (q) {
        const hay = `${p.name} ${p.description} ${s.name} ${s.town} ${s.district} ${p.sub}`.toLowerCase()
        if (!hay.includes(q.toLowerCase())) return false
      }
      if (category && p.category !== category) return false
      if (province && s.province !== province) return false
      if (district && s.district !== district) return false
      if (town && s.town !== town) return false
      if (minRating && statsOfProduct(p.id).avg < minRating) return false
      if (maxPrice && effectivePrice(p) > maxPrice) return false
      const when = availability && availabilityOf(p, new Date())
      if (availability === 'instock' && !(when.canOrder && ['in-stock', 'season'].includes(p.type))) return false
      if (availability === 'order' && !(when.canOrder && !['in-stock', 'season'].includes(p.type))) return false
      if (availability === 'deal' && !p.discountPrice) return false
      return true
    })
    const sorters = {
      popular: (a, b) => b.sold - a.sold,
      newest: (a, b) => b.createdAt.localeCompare(a.createdAt),
      'price-asc': (a, b) => effectivePrice(a) - effectivePrice(b),
      'price-desc': (a, b) => effectivePrice(b) - effectivePrice(a),
      rating: byFairScore(statsOfProduct),
    }
    return [...r].sort(sorters[sort])
  }, [q, category, province, district, town, minRating, maxPrice, availability, sort, statsOfProduct])

  const activeChips = [
    q && ['q', `“${q}”`],
    category && ['category', categoryById(category)?.name],
    province && ['province', province],
    district && ['district', district],
    town && ['town', town],
    minRating && ['rating', `${minRating}★ & up`],
    maxPrice && ['max', `Under Rs. ${maxPrice}`],
    availability && ['avail', { instock: 'In stock', order: 'Order ahead', deal: 'On sale' }[availability]],
  ].filter(Boolean)

  const cat = categoryById(category)

  const Filters = (
    <div className="space-y-6">
      <div>
        <h4 className="mb-3 text-sm font-bold text-slate-800">Category</h4>
        <div className="space-y-1">
          <button onClick={() => set('category', '')} className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-sm ${!category ? 'bg-brand-50 font-semibold text-brand-700' : 'text-slate-600 hover:bg-slate-50'}`}>
            <span className="flex items-center gap-2"><LayoutGrid size={15} /> All categories</span>
          </button>
          {categories.map((c) => (
            <button key={c.id} onClick={() => set('category', c.id)} className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-sm ${category === c.id ? 'bg-brand-50 font-semibold text-brand-700' : 'text-slate-600 hover:bg-slate-50'}`}>
              <span>{c.emoji} {c.name}</span>
              <span className="text-xs text-slate-400">{products.filter((p) => p.category === c.id).length}</span>
            </button>
          ))}
        </div>
      </div>
      <div>
        <h4 className="mb-3 flex items-center gap-1.5 text-sm font-bold text-slate-800"><MapPin size={15} className="text-brand-600" /> Location</h4>
        <div className="space-y-2">
          <select className="input" value={province} onChange={(e) => set('province', e.target.value)}>
            <option value="">All provinces</option>
            {provinces.map((p) => <option key={p}>{p}</option>)}
          </select>
          <select className="input" value={district} onChange={(e) => set('district', e.target.value)}>
            <option value="">All districts</option>
            {districtsOf(province).map((d) => <option key={d}>{d}</option>)}
          </select>
          <select className="input" value={town} onChange={(e) => set('town', e.target.value)} disabled={!district}>
            <option value="">All towns / villages</option>
            {townsOf(province, district).map((t) => <option key={t}>{t}</option>)}
          </select>
        </div>
      </div>
      <div>
        <h4 className="mb-3 text-sm font-bold text-slate-800">Max price</h4>
        <input type="range" min="0" max="5000" step="250" value={maxPrice || 5000} onChange={(e) => set('max', e.target.value === '5000' ? '' : e.target.value)} className="w-full accent-brand-600" />
        <div className="mt-1 flex justify-between text-xs text-slate-500"><span>Rs. 0</span><span className="font-semibold text-brand-700">{maxPrice ? `Rs. ${Number(maxPrice).toLocaleString()}` : 'Any'}</span></div>
      </div>
      <div>
        <h4 className="mb-3 text-sm font-bold text-slate-800">Rating</h4>
        <div className="flex flex-wrap gap-2">
          {[4.5, 4, 3].map((r) => (
            <button key={r} onClick={() => set('rating', minRating === r ? '' : String(r))} className={`chip py-1.5 ${minRating === r ? 'bg-sun-400 text-brand-950' : 'bg-slate-100 text-slate-600'}`}>
              <Star size={12} className="fill-current" /> {r}+
            </button>
          ))}
        </div>
      </div>
      <div>
        <h4 className="mb-3 text-sm font-bold text-slate-800">Availability</h4>
        <div className="space-y-2 text-sm">
          {[['', 'Any'], ['instock', 'In stock now'], ['order', 'Order ahead (harvest, made to order)'], ['deal', 'On sale']].map(([v, l]) => (
            <label key={v} className="flex cursor-pointer items-center gap-2 text-slate-600">
              <input type="radio" name="avail" checked={availability === v} onChange={() => set('avail', v)} className="accent-brand-600" /> {l}
            </label>
          ))}
        </div>
      </div>
    </div>
  )

  return (
    <>
      <PageHeader title={cat ? `${cat.emoji} ${cat.name}` : q ? `Results for “${q}”` : 'Shop local'} subtitle={`${list.length} products from local entrepreneurs`} crumbs={[{ label: 'Shop' }]}>
        {cat && (
          <div className="flex flex-wrap gap-2">
            {cat.subs.map((s) => <button key={s} onClick={() => set('q', s.split(' ')[0])} className="chip bg-white py-1.5 text-slate-600 ring-1 ring-slate-200 hover:ring-brand-300">{s}</button>)}
          </div>
        )}
      </PageHeader>

      <div className="container-x grid gap-8 py-8 lg:grid-cols-[260px_1fr]">
        <aside className="hidden lg:block">
          <div className="card sticky top-44 p-5">{Filters}</div>
        </aside>

        <div>
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <button className="btn-outline lg:hidden" onClick={() => setShowFilters(true)}><SlidersHorizontal size={16} /> Filters</button>
              {activeChips.map(([k, l]) => (
                <button key={k} onClick={() => set(k, '')} className="chip bg-brand-50 py-1.5 text-brand-700 hover:bg-brand-100">{l} <X size={12} /></button>
              ))}
              {activeChips.length > 0 && <button onClick={() => setParams({})} className="text-xs font-semibold text-slate-500 hover:text-rose-600">Clear all</button>}
            </div>
            <select value={sort} onChange={(e) => set('sort', e.target.value)} className="input w-auto">
              <option value="popular">Sort: Most popular</option>
              <option value="newest">Newest arrivals</option>
              <option value="price-asc">Price: low to high</option>
              <option value="price-desc">Price: high to low</option>
              <option value="rating">Top rated</option>
            </select>
          </div>

          {list.length ? (
            <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:gap-6">
              {list.map((p) => <ProductCard key={p.id} product={p} />)}
            </div>
          ) : (
            <EmptyState emoji="🔍" title="No products match your filters" text="Try another district, a wider price range, or clear the filters." action={<button className="btn-primary" onClick={() => setParams({})}>Clear filters</button>} />
          )}
        </div>
      </div>

      {showFilters && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 lg:hidden" onClick={() => setShowFilters(false)}>
          <div className="absolute inset-y-0 left-0 w-80 overflow-y-auto bg-white p-5" onClick={(e) => e.stopPropagation()}>
            <div className="mb-4 flex items-center justify-between">
              <h3 className="font-bold">Filters</h3>
              <button onClick={() => setShowFilters(false)}><X size={20} /></button>
            </div>
            {Filters}
          </div>
        </div>
      )}
    </>
  )
}

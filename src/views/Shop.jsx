'use client'
import { useState, useTransition } from 'react'
import { Link, useSearchParams } from '@/lib/router'
import { SlidersHorizontal, X, MapPin, Star, LayoutGrid } from 'lucide-react'
import { useApp } from '@/context/AppContext'
import { Pages } from '@/components/Pages'
import { ProductCard } from '@/components/shop'
import { useSite } from '@/components/SiteData'
import { PageHeader, EmptyState } from '@/components/ui'
import { lookOf, pick } from '@/lib/site'

const MAX = 5000

/** The filters live in the address. A change asks the server for the new list, which it gets from the backend. */
export default function Shop({ list }) {
  const [params, setParams] = useSearchParams()
  const [loading, change] = useTransition()
  const [showFilters, setShowFilters] = useState(false)
  const [dragged, setDragged] = useState(null) // the price while the visitor moves the slider
  const { lang } = useApp()
  const site = useSite()
  const q = params.get('q') || ''
  const category = site.category(params.get('category'))
  const main = category?.parent ? site.category(category.parent) : category
  const province = site.provinces.find((p) => String(p.id) === params.get('province'))
  const district = site.districtBySlug((params.get('district') || '').toLowerCase().replace(/\s+/g, '-'))
  const town = district?.towns.find((t) => String(t.id) === params.get('town'))
  const minRating = Number(params.get('rating') || 0)
  const maxPrice = Number(params.get('max') || 0)
  const availability = params.get('avail') || ''
  const sort = params.get('sort') || 'popular'

  const go = (next) => change(() => setParams(next))
  const set = (key, value) => {
    const next = new URLSearchParams(params)
    if (value) next.set(key, value)
    else next.delete(key)
    next.delete('page')
    if (key === 'province') { next.delete('district'); next.delete('town') }
    if (key === 'district') next.delete('town')
    go(next)
  }
  const setPrice = () => { if (dragged !== null) { set('max', dragged >= MAX ? '' : String(dragged)); setDragged(null) } }
  const shownPrice = dragged ?? (maxPrice || MAX)

  const activeChips = [
    q && ['q', `“${q}”`],
    category && ['category', pick(category.name, lang)],
    province && ['province', pick(province.name, lang)],
    district && ['district', pick(district.name, lang)],
    town && ['town', pick(town.name, lang)],
    minRating && ['rating', `${minRating}★ & up`],
    maxPrice && ['max', `Under Rs. ${maxPrice}`],
    availability && ['avail', { instock: 'In stock', order: 'Order ahead', deal: 'On sale' }[availability]],
  ].filter(Boolean)

  const Filters = (
    <div className="space-y-6">
      <div>
        <h4 className="mb-3 text-sm font-bold text-slate-800">Category</h4>
        <div className="space-y-1">
          <button onClick={() => set('category', '')} className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-sm ${!category ? 'bg-brand-50 font-semibold text-brand-700' : 'text-slate-600 hover:bg-slate-50'}`}>
            <span className="flex items-center gap-2"><LayoutGrid size={15} /> All categories</span>
          </button>
          {site.categories.map((c) => (
            <button key={c.id} onClick={() => set('category', c.slug)} className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm ${main?.id === c.id ? 'bg-brand-50 font-semibold text-brand-700' : 'text-slate-600 hover:bg-slate-50'}`}>
              <span>{lookOf(c.slug).emoji} {pick(c.name, lang)}</span>
              <span className="text-xs text-slate-400">{site.productsIn({ category: c.slug })}</span>
            </button>
          ))}
        </div>
      </div>
      <div>
        <h4 className="mb-3 flex items-center gap-1.5 text-sm font-bold text-slate-800"><MapPin size={15} className="text-brand-600" /> Location</h4>
        <div className="space-y-2">
          <select className="input" aria-label="Province" value={province?.id ?? ''} onChange={(e) => set('province', e.target.value)}>
            <option value="">All provinces</option>
            {site.provinces.map((p) => <option key={p.id} value={p.id}>{pick(p.name, lang)}</option>)}
          </select>
          <select className="input" aria-label="District" value={district?.slug ?? ''} onChange={(e) => set('district', e.target.value)}>
            <option value="">All districts</option>
            {(province?.districts ?? site.districts).map((d) => <option key={d.id} value={d.slug}>{pick(d.name, lang)}</option>)}
          </select>
          <select className="input" aria-label="Town" value={town?.id ?? ''} onChange={(e) => set('town', e.target.value)} disabled={!district}>
            <option value="">All towns / villages</option>
            {(district?.towns ?? []).map((t) => <option key={t.id} value={t.id}>{pick(t.name, lang)}</option>)}
          </select>
        </div>
      </div>
      <div>
        <h4 className="mb-3 text-sm font-bold text-slate-800">Max price</h4>
        <input type="range" min="0" max={MAX} step="250" aria-label="Max price" value={shownPrice} onChange={(e) => setDragged(Number(e.target.value))} onPointerUp={setPrice} onKeyUp={setPrice} onBlur={setPrice} className="w-full accent-brand-600" />
        <div className="mt-1 flex justify-between text-xs text-slate-500"><span>Rs. 0</span><span className="font-semibold text-brand-700">{shownPrice < MAX ? `Rs. ${shownPrice.toLocaleString('en-LK')}` : 'Any'}</span></div>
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
      <PageHeader title={category ? `${lookOf(main.slug).emoji} ${pick(category.name, lang)}` : q ? `Results for “${q}”` : 'Shop local'} subtitle={`${list.total} ${list.total === 1 ? 'product' : 'products'} from local entrepreneurs`} crumbs={[{ label: 'Shop' }]}>
        {main && (
          <div className="flex flex-wrap gap-2">
            {main.children.map((c) => <Link key={c.id} to={`/shop?category=${c.slug}`} className={`chip py-1.5 ring-1 ${category.id === c.id ? 'bg-brand-600 text-white ring-brand-600' : 'bg-white text-slate-600 ring-slate-200 hover:ring-brand-300'}`}>{pick(c.name, lang)}</Link>)}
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
              {activeChips.length > 0 && <button onClick={() => go({})} className="text-xs font-semibold text-slate-500 hover:text-rose-600">Clear all</button>}
            </div>
            <select aria-label="Sort" value={sort} onChange={(e) => set('sort', e.target.value)} className="input w-auto">
              <option value="popular">Sort: Most popular</option>
              <option value="newest">Newest arrivals</option>
              <option value="price-asc">Price: low to high</option>
              <option value="price-desc">Price: high to low</option>
              <option value="rating">Top rated</option>
            </select>
          </div>

          {list.items.length ? (
            <div className={loading ? 'opacity-50 transition' : 'transition'} aria-busy={loading}>
              <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:gap-6">{list.items.map((p) => <ProductCard key={p.id} product={p} />)}</div>
              <Pages list={list} />
            </div>
          ) : (
            <EmptyState emoji="🔍" title="No products match your filters" text="Try another district, a wider price range, or clear the filters." action={<button className="btn-primary" onClick={() => go({})}>Clear filters</button>} />
          )}
        </div>
      </div>

      {showFilters && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 lg:hidden" onClick={() => setShowFilters(false)}>
          <div className="absolute inset-y-0 left-0 w-80 overflow-y-auto bg-white p-5" onClick={(e) => e.stopPropagation()}>
            <div className="mb-4 flex items-center justify-between">
              <h3 className="font-bold">Filters</h3>
              <button aria-label="Close" onClick={() => setShowFilters(false)}><X size={20} /></button>
            </div>
            {Filters}
          </div>
        </div>
      )}
    </>
  )
}

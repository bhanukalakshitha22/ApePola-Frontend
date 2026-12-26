'use client'
import { useState, useTransition } from 'react'
import { Search } from 'lucide-react'
import { useApp } from '@/context/AppContext'
import { useSearchParams } from '@/lib/router'
import { pick } from '@/lib/site'
import { Pages } from '@/components/Pages'
import { StoreCard } from '@/components/shop'
import { useSite } from '@/components/SiteData'
import { PageHeader, EmptyState } from '@/components/ui'

export default function Stores({ list }) {
  const { lang } = useApp()
  const site = useSite()
  const [params, setParams] = useSearchParams()
  const [loading, change] = useTransition()
  const [q, setQ] = useState(params.get('q') || '')
  const set = (key, value) => {
    const next = new URLSearchParams(params)
    if (value) next.set(key, value)
    else next.delete(key)
    next.delete('page')
    if (key === 'province') next.delete('district')
    change(() => setParams(next))
  }
  const province = site.provinces.find((p) => String(p.id) === params.get('province'))
  return (
    <>
      <PageHeader title="Local entrepreneurs" subtitle="Browse digital storefronts run by farmers, artisans and home-based businesses." crumbs={[{ label: 'Stores' }]} />
      <div className="container-x py-8">
        <div className="card mb-8 grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-[1fr_180px_200px_220px]">
          <form className="relative" onSubmit={(e) => { e.preventDefault(); set('q', q.trim()) }}>
            <Search size={17} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input type="search" className="input pl-10" aria-label="Search shops by name" placeholder="Shop name, then Enter" value={q} onChange={(e) => { setQ(e.target.value); if (!e.target.value) set('q', '') }} />
          </form>
          <select className="input" aria-label="Province" value={province?.id ?? ''} onChange={(e) => set('province', e.target.value)}>
            <option value="">All provinces</option>
            {site.provinces.map((p) => <option key={p.id} value={p.id}>{pick(p.name, lang)}</option>)}
          </select>
          <select className="input" aria-label="District" value={params.get('district') || ''} onChange={(e) => set('district', e.target.value)}>
            <option value="">All districts</option>
            {(province?.districts ?? site.districts).map((d) => <option key={d.id} value={d.slug}>{pick(d.name, lang)}</option>)}
          </select>
          <select className="input" aria-label="Verification" value={params.get('verified') || ''} onChange={(e) => set('verified', e.target.value)}>
            <option value="">All sellers</option>
            <option value="business">Verified businesses only</option>
          </select>
        </div>
        {list.items.length ? (
          <div className={loading ? 'opacity-50 transition' : 'transition'} aria-busy={loading}>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">{list.items.map((s) => <StoreCard key={s.id} store={s} />)}</div>
            <Pages list={list} />
          </div>
        ) : (
          <EmptyState emoji="🏪" title="No stores found" text="Try a different search or province." />
        )}
      </div>
    </>
  )
}

'use client'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Link, useLocation, useSearchParams } from '@/lib/router'

/** Page links. They are real links, so Google can follow them too. */
export function Pages({ list }) {
  const [params] = useSearchParams()
  const { pathname } = useLocation()
  const last = Math.ceil(list.total / list.size)
  if (last < 2) return null
  const to = (page) => {
    const next = new URLSearchParams(params)
    if (page > 1) next.set('page', page)
    else next.delete('page')
    return next.size ? `${pathname}?${next}` : pathname
  }
  const near = [...new Set([1, list.page - 1, list.page, list.page + 1, last])].filter((n) => n >= 1 && n <= last)
  const box = 'grid h-10 min-w-10 place-items-center rounded-xl px-3 text-sm font-semibold'
  return (
    <nav aria-label="Pages" className="mt-10 flex flex-wrap items-center justify-center gap-2">
      {list.page > 1 && <Link to={to(list.page - 1)} aria-label="Previous page" className={`${box} text-slate-600 ring-1 ring-slate-200 hover:ring-brand-300`}><ChevronLeft size={16} /></Link>}
      {near.map((n, i) => (
        <span key={n} className="flex items-center gap-2">
          {i > 0 && n - near[i - 1] > 1 && <span className="text-slate-400">…</span>}
          <Link to={to(n)} aria-label={`Page ${n}`} aria-current={n === list.page ? 'page' : undefined} className={`${box} ${n === list.page ? 'bg-brand-600 text-white' : 'text-slate-600 ring-1 ring-slate-200 hover:ring-brand-300'}`}>{n}</Link>
        </span>
      ))}
      {list.page < last && <Link to={to(list.page + 1)} aria-label="Next page" className={`${box} text-slate-600 ring-1 ring-slate-200 hover:ring-brand-300`}><ChevronRight size={16} /></Link>}
    </nav>
  )
}

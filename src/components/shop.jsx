'use client'
// Parts of the public shop pages. They show products and shops exactly as the backend sends them.
import { useState } from 'react'
import { CalendarClock, CalendarX2, Clock, Heart, MapPin, MessageCircle, Plus, ShieldCheck } from 'lucide-react'
import { Link } from '@/lib/router'
import { fmtDate, useApp } from '@/context/AppContext'
import { useSite } from '@/components/SiteData'
import { Stars, Thumb } from '@/components/ui'
import { VerificationBadge, VerifiedTick } from '@/components/verification'
import { ReportReviewModal } from '@/components/reviews'
import { availabilityText, monthNames, readyText } from '@/data/availability'
import { rs, ruleOf } from '@/lib/product'
import { lookOf, pick } from '@/lib/site'
import { problemText, useReportReviewMutation } from '@/store/api'
import { useAddToCart, useFavourites, useSessionStatus } from '@/store/hooks'

/** The photo, or the picture of the category while there is none. */
export function ProductPicture({ src, category, alt = '', className = '', size, eager = false }) {
  if (src) return <img src={src} alt={alt} loading={eager ? 'eager' : 'lazy'} fetchPriority={eager ? 'high' : undefined} decoding="async" className={`w-full bg-slate-50 object-cover ${className}`} />
  const look = lookOf(category)
  return <Thumb emoji={look.emoji} bg={look.color} className={className} size={size} />
}
export function StoreLogo({ store, className = '' }) {
  return (
    <span className={`grid shrink-0 place-items-center overflow-hidden bg-gradient-to-br from-brand-50 to-sun-100 font-extrabold text-brand-700 ${className}`}>
      {store.logoUrl ? <img src={store.logoUrl} alt="" loading="lazy" className="h-full w-full object-cover" /> : store.name[0]}
    </span>
  )
}
export function StoreCover({ store, className = '' }) {
  return (
    <div className={`relative overflow-hidden bg-gradient-to-r from-brand-400 via-brand-200 to-sun-200 ${className}`}>
      {store.coverUrl ? <img src={store.coverUrl} alt="" className="absolute inset-0 h-full w-full object-cover" /> : <div className="leaf-pattern absolute inset-0" />}
    </div>
  )
}

/** The seller's rule, such as "Harvested every Monday", and with `date` the first day it is ready. */
export function AvailabilityChips({ product, date = true, className = '' }) {
  const { t, lang } = useApp()
  const { availability: a, rule } = product
  if (a.soldOut) return null
  if (a.offSeason) return <span className={`chip bg-slate-800 text-white ${className}`}><CalendarX2 size={12} /> {t('avOff').replace('{month}', monthNames(lang)[a.returnsInMonth - 1])}</span>
  const text = availabilityText(ruleOf(rule), t, lang)
  const later = a.readyDate && (rule.type !== 'in-stock' && rule.type !== 'season' ? true : rule.days > 0)
  return (
    <>
      {text && <span className={`chip bg-sun-100 text-sun-600 ${className}`}><CalendarClock size={12} /> {text}</span>}
      {date && later && <span className={`chip bg-slate-100 text-slate-700 ${className}`}><Clock size={12} /> {readyText(a.readyDate, t, lang)}</span>}
    </>
  )
}
const Closed = ({ className = '' }) => <span className={`chip bg-slate-800 text-white ${className}`}>Shop closed for now</span>
export const Rating = ({ rating, size = 12 }) => (rating.count ? <Stars value={rating.average} size={size} showValue count={rating.count} /> : <span className="text-xs text-slate-400">No ratings yet</span>)

export function ProductCard({ product: p }) {
  const { t, lang } = useApp()
  const site = useSite()
  const favourites = useFavourites()
  const { addFromCard } = useAddToCart()
  const [adding, setAdding] = useState(false)
  const { availability: a, store } = p
  const name = pick(p.name, lang)
  const to = `/products/${p.slug}`
  const off = p.discountPrice ? Math.round(100 - (p.discountPrice / p.price) * 100) : 0

  return (
    <div className="group card relative flex flex-col overflow-hidden transition hover:-translate-y-1 hover:shadow-xl hover:shadow-brand-900/5">
      <Link to={to} className="relative block overflow-hidden">
        <ProductPicture src={p.imageUrl} category={p.category} alt={name} className="aspect-[4/3] transition duration-500 group-hover:scale-105" />
        <div className="absolute left-3 right-14 top-3 flex flex-col gap-1.5">
          {off > 0 && <span className="chip w-fit bg-sun-400 text-brand-950">-{off}%</span>}
          {store.isClosed ? <Closed className="w-fit" /> : <AvailabilityChips product={p} date={false} className="w-fit" />}
          {a.soldOut && <span className="chip w-fit bg-slate-800 text-white">Out of stock</span>}
        </div>
      </Link>
      <button onClick={() => favourites.toggle(p)} aria-label={t('favourites')} aria-pressed={favourites.has(p.id)} className="absolute right-3 top-3 grid h-9 w-9 place-items-center rounded-full bg-white/90 shadow-sm backdrop-blur transition hover:scale-110">
        <Heart size={17} className={favourites.has(p.id) ? 'fill-rose-500 text-rose-500' : 'text-slate-500'} />
      </button>
      <div className="flex flex-1 flex-col gap-1.5 p-4">
        <Link to={`/stores/${store.slug}`} className="flex items-center gap-1 text-xs font-medium text-brand-700 hover:underline">{store.name} <VerifiedTick level={store.badge} size={13} /></Link>
        <Link to={to} className="line-clamp-2 font-semibold leading-snug text-slate-800 hover:text-brand-700">{name}</Link>
        <div className="flex flex-wrap items-center gap-x-2 text-xs text-slate-500"><Rating rating={p.rating} />{p.soldCount > 0 && <span>· {p.soldCount.toLocaleString('en-LK')} sold</span>}</div>
        <div className="flex items-center gap-1 text-xs text-slate-400"><MapPin size={12} className="shrink-0" /> {site.placeOf(store, lang)}</div>
        {p.bestLevel && a.canOrder && <div className="chip w-fit bg-brand-50 text-brand-700">{t('tierUpTo').replace('{off}', p.bestLevel.percentOff).replace('{n}', p.bestLevel.minQty)}</div>}
        <div className="mt-auto flex items-end justify-between pt-2">
          <div>
            <div className="text-lg font-extrabold text-brand-800">{rs(p.fromPrice)}</div>
            <div className="text-xs text-slate-400">{p.discountPrice && <span className="mr-1 line-through">{rs(p.price)}</span>}/ {p.unit}</div>
          </div>
          <button disabled={!a.canOrder || adding} onClick={async () => { setAdding(true); await addFromCard(p); setAdding(false) }} aria-label={`${t('addToCart')}: ${name}`} title={t('addToCart')} className="grid h-10 w-10 place-items-center rounded-xl bg-brand-600 text-white shadow-md shadow-brand-600/25 transition hover:bg-brand-700 disabled:bg-slate-200 disabled:shadow-none">
            <Plus size={18} />
          </button>
        </div>
      </div>
    </div>
  )
}

export function StoreCard({ store }) {
  const { lang } = useApp()
  const site = useSite()
  return (
    <Link to={`/stores/${store.slug}`} className="group card overflow-hidden transition hover:-translate-y-1 hover:shadow-xl hover:shadow-brand-900/5">
      <StoreCover store={store} className="h-24" />
      <div className="relative px-5 pb-5">
        <StoreLogo store={store} className="-mt-9 mb-3 h-16 w-16 rounded-2xl border-4 border-white text-2xl shadow-md" />
        <div className="font-bold text-slate-800 group-hover:text-brand-700">{store.name}</div>
        <div className="mt-0.5 flex items-center gap-1 text-xs text-slate-500"><MapPin size={12} /> {site.placeOf(store, lang)}</div>
        <div className="mt-3 flex flex-wrap gap-1.5"><VerificationBadge level={store.badge} />{store.isClosed && <Closed />}</div>
        <p className="mt-3 line-clamp-2 text-xs text-slate-500">{pick(store.description, lang)}</p>
        <div className="mt-4 border-t border-slate-100 pt-3"><Rating rating={store.rating} /></div>
      </div>
    </Link>
  )
}

/** Where to deliver. Delivery prices follow this district. */
export function DistrictPicker({ value, onChange, className = '' }) {
  const { lang } = useApp()
  const { provinces } = useSite()
  return (
    <label className={`inline-flex items-center gap-2 rounded-xl bg-white px-3 py-2 text-sm ring-1 ring-slate-200 ${className}`}>
      <MapPin size={15} className="text-brand-600" />
      <span className="text-slate-500">Deliver to</span>
      <select value={value ?? ''} onChange={(e) => onChange(e.target.value ? Number(e.target.value) : null)} className="bg-transparent font-semibold text-slate-800 outline-none">
        <option value="">Choose a district</option>
        {provinces.map((p) => <optgroup key={p.id} label={pick(p.name, lang)}>{p.districts.map((d) => <option key={d.id} value={d.id}>{pick(d.name, lang)}</option>)}</optgroup>)}
      </select>
    </label>
  )
}

/** One customer review, as everyone sees it. The shop also gets a reply form as `children`. */
export function PublicReview({ r, storeName, productName, children }) {
  const { toast } = useApp()
  const loggedIn = useSessionStatus() === 'user'
  const [reporting, setReporting] = useState(false)
  const [report] = useReportReviewMutation()
  const send = async (reason, details) => {
    const { error } = await report({ id: r.id, reason: [reason, details].filter(Boolean).join(': ').slice(0, 500) })
    toast(error ? problemText(error) : 'Review reported to our team', error ? 'error' : undefined)
  }
  return (
    <article className="card p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-brand-100 font-bold text-brand-700">{r.by[0]}</span>
          <div>
            <div className="flex flex-wrap items-center gap-1.5 font-semibold text-slate-800">{r.by} <span className="chip bg-brand-50 text-brand-700"><ShieldCheck size={11} /> Verified purchase</span></div>
            <Stars value={r.rating} size={12} />
          </div>
        </div>
        <time dateTime={r.createdAt} className="shrink-0 text-xs text-slate-400">{fmtDate(r.createdAt)}</time>
      </div>
      {productName && <div className="mt-2 text-xs text-slate-500">{productName}</div>}
      <p className={`mt-3 whitespace-pre-line break-words ${r.text ? 'text-slate-600' : 'text-sm text-slate-400'}`}>{r.text || 'Rated without a comment.'}</p>
      {r.reply && (
        <div className="mt-3 rounded-xl bg-brand-50 p-3 text-sm">
          <div className="mb-1 flex items-center gap-1 font-semibold text-brand-800"><MessageCircle size={14} /> Response from {storeName}</div>
          <p className="whitespace-pre-line break-words text-brand-900/80">{r.reply}</p>
        </div>
      )}
      {children}
      <button className="mt-3 block text-xs text-slate-400 hover:text-rose-600" onClick={() => (loggedIn ? setReporting(true) : toast('Please log in to report a review.', 'error'))}>Report review</button>
      {reporting && <ReportReviewModal review={r} onReport={send} onClose={() => setReporting(false)} />}
    </article>
  )
}

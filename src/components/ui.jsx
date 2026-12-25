'use client'
import { Link } from '@/lib/router'
import { Heart, Star, MapPin, Plus, X, Clock, CheckCircle2, AlertCircle } from 'lucide-react'
import { useApp, money } from '@/context/AppContext'
import { AvailabilityInfo, useAvailability } from '@/components/availability'
import { VerificationBadge, VerifiedTick } from '@/components/verification'
import { useReviews } from '@/context/ReviewsContext'
import { sellerById, effectivePrice, bestTier, categoryById, productPath, productName } from '@/data/catalog'
import { statusStyle } from '@/data/operations'

/** `light` is the version for dark backgrounds. */
export function Logo({ light = false, className = '' }) {
  return (
    <Link to="/" className={`inline-block shrink-0 ${className}`}>
      <img src={light ? '/logo-light.svg' : '/logo.svg'} alt="ApePola" width={549} height={113} className="h-7 w-auto sm:h-9" />
    </Link>
  )
}

export function Stars({ value, size = 14, showValue = false, count }) {
  return (
    <span className="inline-flex items-center gap-1">
      <span className="inline-flex">
        {[1, 2, 3, 4, 5].map((i) => (
          <Star key={i} size={size} className={i <= Math.round(value) ? 'fill-sun-400 text-sun-400' : 'fill-slate-200 text-slate-200'} />
        ))}
      </span>
      {showValue && <span className="text-xs font-semibold text-slate-700">{value.toFixed(1)}</span>}
      {count != null && <span className="text-xs text-slate-400">({count})</span>}
    </span>
  )
}

export function StatusChip({ status }) {
  return <span className={`chip ${statusStyle[status] || 'bg-slate-100 text-slate-600'}`}>{status}</span>
}

export function Thumb({ emoji, bg, className = '', size = 'text-6xl' }) {
  return (
    <div className={`grid place-items-center bg-gradient-to-br ${bg} ${className}`}>
      <span className={`${size} drop-shadow-sm select-none`}>{emoji}</span>
    </div>
  )
}

export function ProductCard({ product }) {
  const { addToCart, favourites, toggleFavourite, t, lang } = useApp()
  const rating = useReviews().statsOfProduct(product.id).avg
  const seller = sellerById(product.sellerId)
  const fav = favourites.includes(product.id)
  const price = effectivePrice(product)
  const off = product.discountPrice ? Math.round(100 - (product.discountPrice / product.price) * 100) : 0
  const { canOrder, soldOut } = useAvailability(product)
  const best = bestTier(product)

  return (
    <div className="group card relative flex flex-col overflow-hidden transition hover:-translate-y-1 hover:shadow-xl hover:shadow-brand-900/5">
      <Link to={productPath(product.id)} className="relative block">
        <Thumb emoji={product.emoji} bg={product.bg} className="aspect-[4/3] transition duration-500 group-hover:scale-105" />
        <div className="absolute left-3 right-14 top-3 flex flex-col gap-1.5">
          {off > 0 && <span className="chip w-fit bg-sun-400 text-brand-950">-{off}%</span>}
          <AvailabilityInfo product={product} date={false} className="w-fit" />
          {product.stock > 0 && product.stock <= 6 && product.type === 'in-stock' && <span className="chip w-fit bg-rose-50 text-rose-600">Only {product.stock} left</span>}
          {soldOut && <span className="chip w-fit bg-slate-800 text-white">Out of stock</span>}
        </div>
      </Link>
      <button
        onClick={() => toggleFavourite(product.id)}
        aria-label="Toggle favourite"
        className="absolute right-3 top-3 grid h-9 w-9 place-items-center rounded-full bg-white/90 shadow-sm backdrop-blur transition hover:scale-110"
      >
        <Heart size={17} className={fav ? 'fill-rose-500 text-rose-500' : 'text-slate-500'} />
      </button>
      <div className="flex flex-1 flex-col gap-1.5 p-4">
        <Link to={`/stores/${seller.slug}`} className="flex items-center gap-1 text-xs font-medium text-brand-700 hover:underline">
          {seller.name} <VerifiedTick id={seller.id} size={13} />
        </Link>
        <Link to={productPath(product.id)} className="line-clamp-2 font-semibold leading-snug text-slate-800 hover:text-brand-700">{productName(product, lang)}</Link>
        <div className="flex items-center gap-2 text-xs text-slate-500">
          <Stars value={rating} size={12} />
          <span>{rating} · {product.sold.toLocaleString()} sold</span>
        </div>
        <div className="flex items-center gap-1 text-xs text-slate-400"><MapPin size={12} /> {seller.town}, {seller.district}</div>
        {best && canOrder && <div className="chip w-fit bg-brand-50 text-brand-700">{t('tierUpTo').replace('{off}', best.off).replace('{n}', best.min)}</div>}
        <div className="mt-auto flex items-end justify-between pt-2">
          <div>
            <div className="text-lg font-extrabold text-brand-800">{money(price)}</div>
            <div className="text-xs text-slate-400">
              {product.discountPrice && <span className="mr-1 line-through">{money(product.price)}</span>}/ {product.unit}
            </div>
          </div>
          <button
            disabled={!canOrder}
            onClick={() => addToCart(product.id, 1, product.variants[0]?.options[0] ?? null)}
            className="grid h-10 w-10 place-items-center rounded-xl bg-brand-600 text-white shadow-md shadow-brand-600/25 transition hover:bg-brand-700 disabled:bg-slate-200 disabled:shadow-none"
            aria-label={t('addToCart')}
            title={t('addToCart')}
          >
            <Plus size={18} />
          </button>
        </div>
      </div>
    </div>
  )
}

export function StoreCard({ seller }) {
  const stats = useReviews().statsOfStore(seller.id)
  return (
    <Link to={`/stores/${seller.slug}`} className="group card overflow-hidden transition hover:-translate-y-1 hover:shadow-xl hover:shadow-brand-900/5">
      <div className={`relative h-24 bg-gradient-to-r ${seller.cover}`}>
        <div className="leaf-pattern absolute inset-0" />
      </div>
      <div className="relative px-5 pb-5">
        <div className="-mt-9 mb-3 grid h-16 w-16 place-items-center rounded-2xl border-4 border-white bg-white text-3xl shadow-md">{seller.emoji}</div>
        <div className="flex items-center gap-1.5 font-bold text-slate-800 group-hover:text-brand-700">
          {seller.name}
        </div>
        <div className="mt-0.5 flex items-center gap-1 text-xs text-slate-500"><MapPin size={12} /> {seller.town}, {seller.district}</div>
        <div className="mt-3"><VerificationBadge id={seller.id} /></div>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {seller.categories.map((c) => (
            <span key={c} className="chip bg-brand-50 text-brand-700">{categoryById(c)?.name}</span>
          ))}
        </div>
        <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-500">
          <Stars value={stats.avg} size={12} showValue count={stats.count} />
          <span>{seller.products} products</span>
        </div>
      </div>
    </Link>
  )
}

export function SectionHeader({ eyebrow, title, subtitle, action }) {
  return (
    <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
      <div>
        {eyebrow && <div className="mb-2 text-xs font-bold uppercase tracking-[0.18em] text-sun-600">{eyebrow}</div>}
        <h2 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">{title}</h2>
        {subtitle && <p className="mt-2 max-w-2xl text-slate-500">{subtitle}</p>}
      </div>
      {action}
    </div>
  )
}

export function Modal({ open, onClose, title, children, wide = false }) {
  if (!open) return null
  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-sm" onClick={onClose}>
      <div className={`card max-h-[90vh] w-full overflow-y-auto p-6 animate-fade-up ${wide ? 'max-w-3xl' : 'max-w-lg'}`} onClick={(e) => e.stopPropagation()}>
        <div className="mb-5 flex items-center justify-between">
          <h3 className="text-lg font-bold text-slate-900">{title}</h3>
          <button onClick={onClose} className="btn-ghost p-2" aria-label="Close"><X size={18} /></button>
        </div>
        {children}
      </div>
    </div>
  )
}

export function Toasts() {
  const { toasts } = useApp()
  return (
    <div className="pointer-events-none fixed bottom-5 right-5 z-[70] flex flex-col gap-2">
      {toasts.map((x) => (
        <div key={x.id} className={`pointer-events-auto flex items-center gap-2 rounded-xl px-4 py-3 text-sm font-medium shadow-lg animate-fade-up ${x.tone === 'error' ? 'bg-rose-600 text-white' : 'bg-brand-800 text-white'}`}>
          {x.tone === 'error' ? <AlertCircle size={17} /> : <CheckCircle2 size={17} className="text-sun-300" />}
          {x.message}
        </div>
      ))}
    </div>
  )
}

export function StatCard({ icon: Icon, label, value, delta, tone = 'brand', hint }) {
  const tones = {
    brand: 'bg-brand-50 text-brand-700',
    sun: 'bg-sun-100 text-sun-600',
    sky: 'bg-sky-50 text-sky-700',
    rose: 'bg-rose-50 text-rose-600',
  }
  return (
    <div className="card p-5">
      <div className="flex items-start justify-between">
        <div className={`grid h-11 w-11 place-items-center rounded-xl ${tones[tone]}`}><Icon size={20} /></div>
        {delta && <span className={`chip ${String(delta).startsWith('-') ? 'bg-rose-50 text-rose-600' : 'bg-brand-50 text-brand-700'}`}>{delta}</span>}
      </div>
      <div className="mt-4 text-2xl font-extrabold text-slate-900">{value}</div>
      <div className="text-sm text-slate-500">{label}</div>
      {hint && <div className="mt-1 flex items-center gap-1 text-xs text-slate-400"><Clock size={11} /> {hint}</div>}
    </div>
  )
}

export function EmptyState({ emoji = '🌱', title, text, action }) {
  return (
    <div className="card flex flex-col items-center px-6 py-16 text-center">
      <div className="mb-4 grid h-20 w-20 place-items-center rounded-full bg-brand-50 text-4xl">{emoji}</div>
      <h3 className="text-lg font-bold text-slate-800">{title}</h3>
      {text && <p className="mt-1 max-w-sm text-sm text-slate-500">{text}</p>}
      {action && <div className="mt-6">{action}</div>}
    </div>
  )
}

export function Toggle({ checked, onChange, label }) {
  return (
    <label className="inline-flex cursor-pointer items-center gap-3">
      <span className={`relative h-6 w-11 rounded-full transition ${checked ? 'bg-brand-600' : 'bg-slate-300'}`} onClick={() => onChange(!checked)}>
        <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition ${checked ? 'left-[22px]' : 'left-0.5'}`} />
      </span>
      {label && <span className="text-sm text-slate-700">{label}</span>}
    </label>
  )
}

export function PageHeader({ title, subtitle, crumbs = [], children }) {
  return (
    <div className="border-b border-brand-100 bg-gradient-to-b from-brand-50 to-white">
      <div className="container-x py-8">
        {crumbs.length > 0 && (
          <div className="mb-2 flex items-center gap-2 text-xs text-slate-500">
            <Link to="/" className="hover:text-brand-700">Home</Link>
            {crumbs.map((c) => (
              <span key={c.label} className="flex items-center gap-2">/ {c.to ? <Link to={c.to} className="hover:text-brand-700">{c.label}</Link> : <span className="text-slate-700">{c.label}</span>}</span>
            ))}
          </div>
        )}
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">{title}</h1>
            {subtitle && <p className="mt-1 text-slate-500">{subtitle}</p>}
          </div>
          {children}
        </div>
      </div>
    </div>
  )
}

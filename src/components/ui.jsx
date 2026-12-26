'use client'
import { createPortal } from 'react-dom'
import { Link } from '@/lib/router'
import { Star, X, Clock, CheckCircle2, AlertCircle } from 'lucide-react'
import { useApp } from '@/context/AppContext'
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
  if (!open || typeof document === 'undefined') return null
  // Outside of the page's own forms, and a form in here must not send the form behind it.
  return createPortal(
    <div onSubmit={(e) => e.stopPropagation()} className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-sm" onClick={onClose}>
      <div className={`card max-h-[90vh] w-full overflow-y-auto p-6 animate-fade-up ${wide ? 'max-w-3xl' : 'max-w-lg'}`} onClick={(e) => e.stopPropagation()}>
        <div className="mb-5 flex items-center justify-between">
          <h3 className="text-lg font-bold text-slate-900">{title}</h3>
          <button onClick={onClose} className="btn-ghost p-2" aria-label="Close"><X size={18} /></button>
        </div>
        {children}
      </div>
    </div>,
    document.body,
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

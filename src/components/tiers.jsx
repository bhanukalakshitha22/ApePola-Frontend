'use client'
// Tiered (quantity-based) pricing for retail customers, and the quantity box used with it.
import { useState } from 'react'
import { Minus, Plus, TrendingDown, Trash2 } from 'lucide-react'
import { useApp, money } from '@/context/AppContext'
import { effectivePrice, nextTier, tierRows } from '@/data/catalog'

const fill = (text, values) => Object.entries(values).reduce((s, [k, v]) => s.replace(`{${k}}`, v), text)

/** Quantity box: buttons for small steps, typing for large quantities. `onRemove` replaces "minus" at the minimum. */
export function QtyStepper({ value, min, max, onChange, onRemove, small = false }) {
  const [draft, setDraft] = useState(null)
  const clamp = (n) => Math.min(max, Math.max(min, n))
  const type = (text) => {
    setDraft(text)
    const n = Number(text)
    if (Number.isInteger(n) && n >= min && n <= max) onChange(n)
  }
  const finish = () => {
    if (draft !== null && draft !== '' && Number.isFinite(Number(draft))) onChange(clamp(Math.round(Number(draft))))
    setDraft(null)
  }
  const pad = small ? 'p-2' : 'p-3'
  const icon = small ? 14 : 16
  const atMin = value <= min
  return (
    <div className={`flex items-center border border-slate-200 bg-white ${small ? 'rounded-lg' : 'rounded-xl'}`}>
      <button type="button" aria-label={atMin && onRemove ? 'Remove from cart' : 'Decrease quantity'} disabled={atMin && !onRemove} className={`${pad} text-slate-500 hover:text-brand-700 disabled:opacity-30`} onClick={() => (atMin ? onRemove?.() : onChange(clamp(value - 1)))}>{atMin && onRemove ? <Trash2 size={icon} /> : <Minus size={icon} />}</button>
      <input
        aria-label="Quantity"
        inputMode="numeric"
        className={`bg-transparent text-center font-bold outline-none focus:text-brand-700 ${small ? 'w-10 text-sm' : 'w-12'}`}
        value={draft ?? value}
        onChange={(e) => type(e.target.value.replace(/\D/g, ''))}
        onFocus={(e) => e.target.select()}
        onBlur={finish}
        onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur() }}
      />
      <button type="button" aria-label="Increase quantity" disabled={value >= max} className={`${pad} text-slate-500 hover:text-brand-700 disabled:opacity-30`} onClick={() => onChange(clamp(value + 1))}><Plus size={icon} /></button>
    </div>
  )
}

/** "Add 3 more to pay Rs. 900 each and save 10%" — nothing when the best price is already reached. */
export function NextTierHint({ product, qty, className = '' }) {
  const { t } = useApp()
  const next = nextTier(product, qty)
  if (!next) return null
  return (
    <div className={`flex items-start gap-1.5 text-xs font-medium text-sun-600 ${className}`}>
      <TrendingDown size={14} className="mt-px shrink-0" />
      <span>{fill(t('tierNext'), { n: next.min - qty, price: money(next.price), off: next.off })}</span>
    </div>
  )
}

/** Product page: every price level, with the one for the chosen quantity highlighted. Click a row to pick it. */
export function TierTable({ product, qty, onPick }) {
  const { t } = useApp()
  const rows = tierRows(product)
  if (rows.length < 2) return null
  const current = rows.findLast((r) => qty >= r.min) ?? rows[0]
  const base = effectivePrice(product)
  const saved = (base - current.price) * qty
  return (
    <section className="mt-6 overflow-hidden rounded-2xl border border-brand-100" aria-label={t('tierTitle')}>
      <h2 className="flex items-center gap-2 bg-brand-50 px-4 py-3 text-sm font-bold text-brand-800"><TrendingDown size={16} /> {t('tierTitle')}</h2>
      <table className="w-full text-sm">
        <thead><tr className="text-xs text-slate-500">
          <th scope="col" className="px-4 py-2 text-left font-semibold">{t('tierQty')}</th>
          <th scope="col" className="px-2 py-2 text-right font-semibold">{t('tierPrice')}</th>
          <th scope="col" className="px-4 py-2 text-right font-semibold">{t('tierSave')}</th>
        </tr></thead>
        <tbody className="divide-y divide-slate-100 border-t border-slate-100">
          {rows.map((r) => {
            const on = r === current
            return (
              <tr key={r.min} onClick={() => onPick(r.min)} className={`cursor-pointer transition ${on ? 'bg-sun-50' : 'hover:bg-slate-50'}`}>
                <td className="px-4 py-2.5">
                  <button type="button" aria-pressed={on} className={`flex items-center gap-2 ${on ? 'font-bold text-slate-900' : 'text-slate-600'}`}>
                    <span className={`h-2 w-2 shrink-0 rounded-full ${on ? 'bg-brand-600' : 'bg-slate-200'}`} />{r.label}
                  </button>
                </td>
                <td className={`px-2 py-2.5 text-right ${on ? 'font-extrabold text-brand-800' : 'font-semibold text-slate-700'}`}>{money(r.price)}</td>
                <td className="px-4 py-2.5 text-right">{r.off > 0 ? <span className="chip bg-brand-100 text-brand-700">{r.off}%</span> : <span className="text-slate-300">—</span>}</td>
              </tr>
            )
          })}
        </tbody>
      </table>
      <div className="space-y-1.5 border-t border-brand-100 px-4 py-3" aria-live="polite">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4">
          <span className="text-sm text-slate-600">{qty} × {money(current.price)}</span>
          <span className="text-lg font-extrabold text-slate-900">{money(qty * current.price)}</span>
        </div>
        {saved > 0 && <div className="text-sm font-bold text-brand-700">{fill(t('tierSaved'), { amount: money(saved), off: current.off })}</div>}
        <NextTierHint product={product} qty={qty} />
      </div>
    </section>
  )
}

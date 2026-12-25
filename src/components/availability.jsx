'use client'
import { useEffect, useState } from 'react'
import { CalendarClock, CalendarDays, CalendarX2, Clock } from 'lucide-react'
import { useApp } from '@/context/AppContext'
import { AVAILABILITY, availabilityOf, availabilityProblem, availabilityText, dayNames, monthNames, offSeasonText, readyText } from '@/data/availability'

/** The visitor's clock, known only in the browser (pages are built long before they are read). */
function useNow() {
  const [now, setNow] = useState(null)
  useEffect(() => setNow(new Date()), [])
  return now
}
export function useAvailability(product) {
  const now = useNow()
  return product && availabilityOf(product, now)
}

/** Seller's rule and, with `date`, the first day it is ready. Shows nothing for ready stock that needs no preparation. */
export function AvailabilityInfo({ product, date = true, className = '' }) {
  const { t, lang } = useApp()
  const a = useAvailability(product)
  if (a.soldOut) return null
  const rule = availabilityText(product, t, lang)
  if (a.offSeason) return <span className={`chip bg-slate-800 text-white ${className}`}><CalendarX2 size={12} /> {offSeasonText(product, t, lang)}</span>
  return (
    <>
      {rule && <span className={`chip bg-sun-100 text-sun-600 ${className}`}><CalendarClock size={12} /> {rule}</span>}
      {date && a.ready && <span className={`chip bg-slate-100 text-slate-700 ${className}`}><Clock size={12} /> {readyText(a.ready, t, lang)}</span>}
    </>
  )
}

/** One store's items leave together, so the slowest item sets the date. */
export function ReadyBy({ group, className = '' }) {
  const { t, lang } = useApp()
  if (!group.readyBy) return null
  return <p className={`flex items-center gap-1.5 text-sm font-semibold text-slate-700 ${className}`}><CalendarClock size={15} className="shrink-0 text-sun-600" /> {readyText(group.readyBy, t, lang)}{group.items.length > 1 && <span className="font-normal text-slate-500">(all items from this store)</span>}</p>
}

/** Product form: choose when customers can get the product. */
export function AvailabilityEditor({ form, onChange }) {
  const { t, lang } = useApp()
  const field = (label, el) => <label className="block"><span className="label">{label}</span>{el}</label>
  const number = (key, max) => <input type="number" min="1" max={max} className="input bg-white" value={form[key]} onChange={(e) => onChange({ [key]: e.target.value })} />
  const month = (i) => <select className="input bg-white" value={form.season[i]} onChange={(e) => onChange({ season: form.season.map((m, j) => (j === i ? +e.target.value : m)) })}>{monthNames().map((m, j) => <option key={m} value={j + 1}>{m}</option>)}</select>
  const toggleDay = (d) => onChange({ harvestDays: form.harvestDays.includes(d) ? form.harvestDays.filter((x) => x !== d) : [...form.harvestDays, d] })
  const problem = availabilityProblem(form)
  return (
    <fieldset className="rounded-2xl border border-brand-100 bg-brand-50/40 p-4 sm:col-span-2">
      <legend className="sr-only">Availability</legend>
      <div className="flex items-center gap-2 text-sm font-bold text-slate-800"><CalendarDays size={16} className="text-brand-600" /> When can customers get it?</div>
      <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {AVAILABILITY.map(([type, label, hint]) => (
          <label key={type} className={`flex cursor-pointer items-start gap-2 rounded-xl border bg-white p-3 text-sm ${form.type === type ? 'border-brand-600 ring-1 ring-brand-600' : 'border-slate-200'}`}>
            <input type="radio" name="availability" className="mt-0.5 accent-brand-600" checked={form.type === type} onChange={() => onChange({ type })} />
            <span><b className="block text-slate-800">{label}</b><span className="text-xs text-slate-500">{hint}</span></span>
          </label>
        ))}
      </div>
      <div className="mt-4">
        {form.type === 'weekly' && (
          <div>
            <span className="label">Harvest days</span>
            <div className="flex flex-wrap gap-1.5">{[1, 2, 3, 4, 5, 6, 0].map((d) => <button key={d} type="button" aria-pressed={form.harvestDays.includes(d)} onClick={() => toggleDay(d)} className={`rounded-lg px-3 py-2 text-xs font-bold ${form.harvestDays.includes(d) ? 'bg-brand-600 text-white' : 'bg-white text-slate-600 ring-1 ring-slate-200'}`}>{dayNames()[d]}</button>)}</div>
            <p className="mt-2 text-xs text-slate-500">Customers must order at least one day before. “Available stock” is the quantity for one harvest.</p>
          </div>
        )}
        {form.type === 'made-to-order' && field('Days to make it', number('prepDays', 180))}
        {form.type === 'pre-order' && field('Days until you can send it', number('prepDays', 180))}
        {form.type === 'notice' && field('Hours of notice you need', number('noticeHours', 720))}
        {form.type === 'season' && <><div className="grid grid-cols-2 gap-3">{field('From', month(0))}{field('Until the end of', month(1))}</div><p className="mt-2 text-xs text-slate-500">Outside the season, customers see the product but can&apos;t order it.</p></>}
        {form.type === 'in-stock' && field('Days to prepare the order (0 = same day)', <input type="number" min="0" max="30" className="input bg-white" value={form.prepDays} onChange={(e) => onChange({ prepDays: e.target.value })} />)}
      </div>
      {form.type !== 'in-stock' && <p role="status" className="mt-3 text-sm text-slate-700">{problem ? <span className="text-rose-700">{problem}</span> : <>Customers will see: <b className="text-brand-800">{availabilityText(form, t, lang)}</b></>}</p>}
    </fieldset>
  )
}

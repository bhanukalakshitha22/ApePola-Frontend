'use client'
import { CalendarDays } from 'lucide-react'
import { useApp } from '@/context/AppContext'
import { AVAILABILITY, availabilityProblem, availabilityText, dayNames, monthNames } from '@/data/availability'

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
            <p className="mt-2 text-xs text-slate-500">Customers must order at least one day before. “In stock” is the quantity for one harvest.</p>
          </div>
        )}
        {form.type === 'made-to-order' && field('Days to make it', number('prepDays', 180))}
        {form.type === 'pre-order' && field('Days until you can send it', number('prepDays', 180))}
        {form.type === 'notice' && field('Hours of notice you need', number('noticeHours', 720))}
        {form.type === 'season' && <><div className="grid grid-cols-2 gap-3">{field('From', month(0))}{field('Until the end of', month(1))}</div><p className="mt-2 text-xs text-slate-500">Outside the season, customers see the product but can&apos;t order it.</p></>}
        {form.type === 'in-stock' && field('Days to prepare the order (0 = same day)', <input type="number" min="0" max="180" className="input bg-white" value={form.prepDays} onChange={(e) => onChange({ prepDays: e.target.value })} />)}
      </div>
      {form.type !== 'in-stock' && <p role="status" className="mt-3 text-sm text-slate-700">{problem ? <span className="text-rose-700">{problem}</span> : <>Customers will see: <b className="text-brand-800">{availabilityText(form, t, lang)}</b></>}</p>}
    </fieldset>
  )
}

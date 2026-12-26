'use client'
// Opening hours for each day of the week, as the backend saves them: { mon: ['08:00', '17:00'] }.
import { DAYS } from '@/lib/hours'

const WEEK = Object.keys(DAYS)

/** The first mistake in words, or ''. */
export function hoursProblem(hours) {
  const bad = WEEK.find((d) => hours[d] && !(hours[d][0] < hours[d][1]))
  return bad ? `${DAYS[bad]}: the closing time must be after the opening time.` : ''
}
export function WeekHours({ legend, value: hours, onChange }) {
  const open = WEEK.filter((d) => hours[d])
  const time = (d, i) => <input type="time" required aria-label={`${DAYS[d]} ${i ? 'closes' : 'opens'}`} className="input min-w-0 px-2 py-1.5 max-sm:[&::-webkit-calendar-picker-indicator]:hidden" value={hours[d][i]} onChange={(e) => onChange({ ...hours, [d]: hours[d].map((x, j) => (j === i ? e.target.value : x)) })} />
  return (
    <fieldset>
      <legend className="label">{legend}</legend>
      <div className="space-y-1.5">
        {WEEK.map((d) => (
          <div key={d} data-day={d} className="grid h-10 grid-cols-[4rem_1fr] sm:grid-cols-[5rem_1fr] items-center gap-2">
            <label className="flex items-center gap-2"><input type="checkbox" className="accent-brand-600" checked={!!hours[d]} onChange={(e) => { const { [d]: _old, ...rest } = hours; onChange(e.target.checked ? { ...rest, [d]: hours[open.at(-1)] ?? ['09:00', '17:00'] } : rest) }} /> {DAYS[d]}</label>
            {hours[d] ? <div className="flex min-w-0 items-center gap-2">{time(d, 0)}<span>–</span>{time(d, 1)}</div> : <span className="text-slate-400">{open.length ? 'Closed' : ''}</span>}
          </div>
        ))}
      </div>
      {!open.length && <p className="mt-1 text-xs text-slate-500">Without days, customers see no opening hours.</p>}
    </fieldset>
  )
}

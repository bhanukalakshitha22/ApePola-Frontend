// The sales of a shop for the chart. Days are days in Sri Lanka.
const DAY = 86_400_000
const iso = (ms) => new Date(ms).toISOString().slice(0, 10)
export const RANGES = [['30', '30 days'], ['90', '3 months'], ['365', '12 months']]

/** First and last day. "12 months" starts on the first day of a month, so every bar is a whole month, except this one. */
export function periodOf(range, now = new Date()) {
  const to = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Colombo' }).format(now)
  if (range !== '365') return { from: iso(Date.parse(to) - (Number(range) - 1) * DAY), to }
  const [y, m] = to.split('-').map(Number)
  return { from: iso(Date.UTC(y, m - 12, 1)), to }
}
const nameOf = (day, options) => new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', ...options }).format(new Date(day))

/** One bar for each day, or for each month when there are many days. Days without sales count as 0. */
export function barsOf({ from, to, days }) {
  const sold = new Map(days.map((d) => [d.day, d]))
  const long = Date.parse(to) - Date.parse(from) > 100 * DAY
  const bars = new Map()
  for (let t = Date.parse(from); t <= Date.parse(to); t += DAY) {
    const day = iso(t)
    const key = long ? day.slice(0, 7) : day
    const bar = bars.get(key) ?? { label: nameOf(day, long ? { month: 'short', year: '2-digit' } : { day: 'numeric', month: 'short' }), sales: 0, orders: 0, commission: 0 }
    bar.sales += Number(sold.get(day)?.sales ?? 0)
    bar.commission += Number(sold.get(day)?.commission ?? 0)
    bar.orders += sold.get(day)?.orders ?? 0
    bars.set(key, bar)
  }
  return [...bars.values()]
}

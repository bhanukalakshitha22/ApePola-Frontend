'use client'
// Parts of the two dashboards: the seller's and ApePola's.
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { fmtDate } from '@/context/AppContext'
import { rs } from '@/lib/product'
import { barsOf } from '@/lib/sales'

export const Panel = ({ title, link, children, className = '' }) => (
  <section className={`card min-w-0 ${className}`}>
    <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-4"><h2 className="font-bold text-slate-800">{title}</h2>{link}</div>
    {children}
  </section>
)
export const None = ({ children }) => <p className="p-5 text-sm text-slate-500">{children}</p>
const short = (v) => (v >= 1_000_000 ? `${v / 1_000_000}M` : v >= 1000 ? `${v / 1000}k` : v)

/** Sales for each day or month. `commission` also shows ApePola's part of each bar. */
export function SalesChart({ report, commission = false }) {
  const bars = barsOf(report)
  if (!bars.some((b) => b.orders)) return <None>No sales in this time.</None>
  return (
    <div className="h-72 p-4" role="img" aria-label={`Sales from ${fmtDate(report.from)} to ${fmtDate(report.to)}: ${rs(report.totals.sales)}`}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={bars} margin={{ left: 0, right: 10, top: 10 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
          <XAxis dataKey="label" tickLine={false} axisLine={false} fontSize={12} minTickGap={20} />
          <YAxis tickLine={false} axisLine={false} fontSize={12} width={48} tickFormatter={short} />
          <Tooltip cursor={{ fill: '#f0fdf4' }} formatter={(v, _name, { payload }) => [`${rs(v)} · ${payload.orders} order${payload.orders === 1 ? '' : 's'}${commission ? ` · commission ${rs(payload.commission.toFixed(2))}` : ''}`, 'Sales']} />
          <Bar dataKey="sales" fill="#168c47" radius={[4, 4, 0, 0]} maxBarSize={40} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}

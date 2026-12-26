'use client'
import { Download, Percent, ShoppingBag, Store, TrendingUp } from 'lucide-react'
import { NotHere, StaffGate, Tabs, Title } from '@/components/finance'
import { NEWS } from '@/components/order'
import { None, Panel, SalesChart } from '@/components/report'
import { useStaffWork } from '@/components/staffWork'
import { StatCard } from '@/components/ui'
import { useApp } from '@/context/AppContext'
import { rs } from '@/lib/product'
import { Link, useSearchParams } from '@/lib/router'
import { periodOf, RANGES } from '@/lib/sales'
import { saveCsv } from '@/lib/saveCsv'
import { problemText, useAdminReportQuery, useCommissionFileMutation } from '@/store/api'

const WORK = [
  ['sellers', 'Shops to check', '/admin/sellers'], ['products', 'Products to check', '/admin/products'], ['slips', 'Bank slips to check', '/admin/payments'], ['refunds', 'Refunds to send', '/admin/refunds'], ['payouts', 'Payouts to send', '/admin/settlements'],
  ['claims', 'Courier claims', '/admin/courier-claims'], ['returns', 'Returns to decide', '/admin/returns'], ['tickets', 'Tickets to answer', '/admin/support'], ['reviewReports', 'Reported reviews', '/admin/reviews'],
]
function ToDo() {
  const { work } = useStaffWork()
  const mine = WORK.filter(([key]) => work[key] !== undefined)
  return (
    <Panel title="To do now">
      {mine.length ? <ul className="grid grid-cols-2 gap-3 p-4 sm:grid-cols-3 xl:grid-cols-5">{mine.map(([key, label, to]) => <li key={key}><Link to={to} className={`block h-full rounded-xl p-4 ring-1 transition hover:ring-brand-400 ${work[key] ? 'bg-sun-50 ring-sun-200' : 'ring-slate-200'}`}><b className="block text-2xl">{work[key]}</b><span className="text-xs text-slate-600">{label}</span></Link></li>)}</ul> : <None>Loading…</None>}
    </Panel>
  )
}

/** The biggest first, with a bar for each part of all sales. */
function Shares({ rows, total }) {
  const shown = rows.filter((x) => Number(x.sales) > 0)
  if (!shown.length) return <None>No sales in this time.</None>
  return (
    <ol className="max-h-96 space-y-3 overflow-y-auto p-5 text-sm">
      {shown.map((x) => {
        const part = Math.min(100, (Number(x.sales) / Number(total)) * 100)
        return <li key={x.name}><div className="flex justify-between gap-3"><span className="min-w-0 break-words">{x.name}</span><span className="shrink-0"><b>{rs(x.sales)}</b> <span className="text-slate-500">{part < 1 ? '<1' : Math.round(part)}%</span></span></div><div className="mt-1 h-2 rounded-full bg-slate-100"><div className="h-2 rounded-full bg-brand-600" style={{ width: `${part}%` }} /></div></li>
      })}
    </ol>
  )
}

function Report() {
  const { toast } = useApp()
  const [params, setParams] = useSearchParams()
  const range = RANGES.some(([x]) => x === params.get('time')) ? params.get('time') : '30'
  const period = periodOf(range)
  const { data: r, currentData, error, refetch } = useAdminReportQuery(period, { ...NEWS, pollingInterval: 60_000 })
  const [getFile, file] = useCommissionFileMutation()
  const download = async () => {
    const { data: text, error: problem } = await getFile(period)
    if (problem) return toast(problemText(problem), 'error')
    saveCsv(text, `apepola-commission-${period.from}-${period.to}.csv`)
  }
  if (!r) return <NotHere error={error} retry={refetch} />
  const t = r.totals
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Tabs label="Time" tabs={RANGES} value={range} onChange={(x) => setParams(x === '30' ? {} : { time: x })} />
        <button disabled={file.isLoading} className="btn-outline" onClick={download}><Download size={16} /> Commission list for Excel</button>
      </div>
      <div className={`space-y-6 ${currentData ? '' : 'opacity-60'}`} aria-busy={!currentData}>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard icon={TrendingUp} label="Sales of all shops" value={rs(t.sales)} />
          <StatCard icon={Percent} label="ApePola’s commission" value={rs(t.commission)} tone="sun" />
          <StatCard icon={ShoppingBag} label="Paid orders" value={t.orders} tone="sky" />
          <StatCard icon={Store} label="Shops that sold something" value={t.sellers} />
        </div>
        <Panel title="Sales">
          <SalesChart report={r} commission />
          <dl className="grid grid-cols-2 gap-4 border-t border-slate-100 px-5 py-4 text-sm sm:grid-cols-5">
            {[['Customers who bought', t.customers], ['Delivery', rs(t.delivery)], ['Promo codes paid by ApePola', rs(t.discounts)], ['Cancelled parcels', `${t.cancelled} (${r.cancellationRate}%)`], ['Parcels with money back', `${t.refunded} (${r.refundRate}%)`]].map(([label, v]) => <div key={label}><dt className="text-xs text-slate-500">{label}</dt><dd className="font-semibold">{v}</dd></div>)}
          </dl>
          <p className="px-5 pb-4 text-xs text-slate-500">Sales are the products only, after money given back. The fees of the payment company are not taken away here.</p>
        </Panel>
        <div className="grid items-start gap-6 xl:grid-cols-2">
          <Panel title="Sales by district of the customer"><Shares rows={r.byDistrict} total={t.sales} /></Panel>
          <Panel title="Sales by category"><Shares rows={r.byCategory} total={t.sales} /></Panel>
        </div>
      </div>
    </>
  )
}

function Overview() {
  const { user } = useApp()
  return (
    <div className="space-y-6">
      <Title title={`Hello, ${user.name.split(' ')[0]} 👋`} />
      <ToDo />
      {['admin', 'finance'].some((r) => user.roles.includes(r)) && <Report />}
    </div>
  )
}
export const AdminOverview = () => <StaffGate role={['admin', 'finance', 'support']} path="/admin"><Overview /></StaffGate>

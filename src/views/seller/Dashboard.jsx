'use client'
import { ClipboardList, Plus, ShoppingBag, Star, TrendingUp, Wallet } from 'lucide-react'
import { Tabs } from '@/components/finance'
import { NEWS, Wait } from '@/components/order'
import { ProductPicture } from '@/components/shop'
import { None, Panel, SalesChart } from '@/components/report'
import { ShopGate } from '@/components/ShopGate'
import { EmptyState, StatCard } from '@/components/ui'
import { fmtDate, useApp } from '@/context/AppContext'
import { rs } from '@/lib/product'
import { periodOf, RANGES } from '@/lib/sales'
import { pick } from '@/lib/site'
import { Link, useSearchParams } from '@/lib/router'
import { problemText, useSalesQuery, useSellerReportQuery } from '@/store/api'

const more = 'shrink-0 text-sm font-semibold text-brand-700'
function Sales({ report }) {
  const { totals: t } = report
  return (
    <>
      <SalesChart report={report} />
      <dl className="grid grid-cols-2 gap-4 border-t border-slate-100 px-5 py-4 text-sm sm:grid-cols-4">
        {[['Money given back', rs(t.refunds)], ['Commission', rs(t.commission)], ['Delivery', rs(t.delivery)], ['Cancelled orders', t.cancelled]].map(([label, v]) => <div key={label}><dt className="text-xs text-slate-500">{label}</dt><dd className="font-semibold">{v}</dd></div>)}
      </dl>
      <p className="px-5 pb-4 text-xs text-slate-500">Sales are the products only, after money given back and before the commission.</p>
    </>
  )
}

function Dashboard() {
  const { user, lang } = useApp()
  const [params, setParams] = useSearchParams()
  const range = RANGES.some(([x]) => x === params.get('time')) ? params.get('time') : '30'
  const { data: r, currentData, error, refetch } = useSellerReportQuery(periodOf(range), { ...NEWS, pollingInterval: 60_000 })
  const { data: fresh } = useSalesQuery({ status: 'placed', page: 1, size: 5 }, { ...NEWS, pollingInterval: 60_000 })
  if (!r) return error ? <EmptyState emoji="🌧️" title="We can’t show this now" text={problemText(error)} action={<button className="btn-primary" onClick={refetch}>Try again</button>} /> : <Wait />
  const { now } = r
  const waiting = now.byStatus.placed ?? 0
  return (
    <div className="space-y-6">
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-brand-700 to-brand-600 p-6 text-white">
        <div className="leaf-pattern absolute inset-0" />
        <div className="relative flex flex-wrap items-center justify-between gap-4">
          <div className="min-w-0">
            <h1 className="break-words text-2xl font-extrabold">Hello, {user?.name.split(' ')[0]} 👋</h1>
            <p className="mt-1 text-sm text-brand-100">{waiting ? <><b className="text-sun-300">{waiting} new order{waiting > 1 && 's'}</b> wait{waiting === 1 && 's'} for your answer.</> : 'You answered all new orders.'}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            {waiting > 0 && <Link to="/seller/orders?status=placed" className="btn-sun">See new orders</Link>}
            <Link to="/seller/products/new" className="btn rounded-xl border border-white/25 text-white hover:bg-white/10"><Plus size={16} /> Add product</Link>
          </div>
        </div>
      </div>

      <Tabs label="Time" tabs={RANGES} value={range} onChange={(x) => setParams(x === '30' ? {} : { time: x })} />
      <div className={`grid gap-4 sm:grid-cols-2 xl:grid-cols-4 ${currentData ? '' : 'opacity-60'}`} aria-busy={!currentData}>
        <StatCard icon={TrendingUp} label="Sales" value={rs(r.totals.sales)} />
        <StatCard icon={ShoppingBag} label="Orders" value={r.totals.orders} tone="sky" />
        <StatCard icon={ClipboardList} label="Orders to finish now" value={now.pendingOrders} tone="sun" />
        <StatCard icon={Wallet} label="You can take out now" value={rs(now.balance.available)} />
      </div>

      <div className={`grid items-start gap-6 xl:grid-cols-3 ${currentData ? '' : 'opacity-60'}`}>
        <Panel title="Sales" className="xl:col-span-2" link={<Link to="/seller/settlements" className={more}>All earnings</Link>}><Sales report={r} /></Panel>
        <Panel title="Best sellers">
          {r.bestSellers.length ? (
            <ol className="divide-y divide-slate-100">
              {r.bestSellers.slice(0, 5).map((p) => (
                <li key={p.productId} className="flex items-center gap-3 px-5 py-3">
                  <ProductPicture src={p.imageUrl} className="h-11 w-11 shrink-0 rounded-lg" size="text-xl" />
                  <div className="min-w-0 flex-1"><Link to={`/seller/products/${p.productId}`} className="block break-words text-sm font-semibold hover:text-brand-700">{pick(p.name, lang)}</Link><span className="text-xs text-slate-500">{p.quantity} sold</span></div>
                  <b className="shrink-0 text-sm text-brand-700">{rs(p.sales)}</b>
                </li>
              ))}
            </ol>
          ) : <None>No sales in this time.</None>}
        </Panel>
      </div>

      <div className="grid items-start gap-6 xl:grid-cols-3">
        <Panel title="New orders" className="xl:col-span-2" link={<Link to="/seller/orders" className={more}>All orders</Link>}>
          {!fresh ? <None>Loading…</None> : fresh.items.length ? (
            <ul className="divide-y divide-slate-100">
              {fresh.items.map((p) => (
                <li key={p.id}><Link to={`/seller/orders?q=${p.number}`} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-5 py-3 text-sm hover:bg-slate-50">
                  <span className="min-w-0 flex-1 basis-48"><b className="block">{p.number}</b><span className="text-xs text-slate-500">{p.customer.name}{p.answerBefore && ` · Answer before ${fmtDate(p.answerBefore, true)}`}</span></span>
                  <b>{rs(p.productsTotal)}</b>
                </Link></li>
              ))}
            </ul>
          ) : <None>No new orders now.</None>}
        </Panel>
        <div className="min-w-0 space-y-6">
          <Panel title="Nearly sold out" link={now.lowStock.length > 0 && <Link to="/seller/inventory?stock=low" className={more}>Add stock</Link>}>
            {now.lowStock.length ? (
              <ul className="divide-y divide-slate-100">
                {now.lowStock.slice(0, 5).map((p) => (
                  <li key={p.productId + (p.option ?? '')} className="flex items-center gap-3 px-5 py-3 text-sm">
                    <ProductPicture src={p.imageUrl} className="h-10 w-10 shrink-0 rounded-lg" size="text-lg" />
                    <span className="min-w-0 flex-1 break-words font-semibold">{pick(p.name, lang)}{p.option && <span className="font-normal text-slate-500"> · {p.option}</span>}</span>
                    <b className={p.free > 0 ? 'text-sun-600' : 'text-rose-700'}>{p.free > 0 ? `${p.free} left` : 'Sold out'}</b>
                  </li>
                ))}
              </ul>
            ) : <None>All your products have enough stock.</None>}
          </Panel>
          <Link to="/seller/reviews?show=all" className="card flex items-center gap-3 p-5 text-sm hover:bg-slate-50">
            <Star className="shrink-0 fill-sun-400 text-sun-400" size={20} />
            {now.rating.count ? <span><b>{now.rating.average} of 5</b> from {now.rating.count} review{now.rating.count > 1 && 's'}</span> : <span>No reviews yet</span>}
          </Link>
        </div>
      </div>
    </div>
  )
}
export const SellerDashboard = () => <ShopGate path="/seller" text="Log in to see your shop."><Dashboard /></ShopGate>

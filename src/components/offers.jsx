'use client'
// Wholesale offers table, used on a business profile and on the seller's own "My wholesale offers" page.
import { money } from '@/context/AppContext'
import { offerName, offerUnit } from '@/data/b2b'
import { effectivePrice, productById } from '@/data/catalog'
import { Thumb } from '@/components/ui'

/** `action(offer)` fills the last column. */
export function OffersTable({ offers, action, actionLabel = 'Action' }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[720px]">
        <thead><tr><th className="table-th">Product</th><th className="table-th">Min. order</th><th className="table-th">Wholesale price</th><th className="table-th">Lead time</th><th className="table-th">Monthly capacity</th><th className="table-th">Customisation</th><th className="table-th"><span className="sr-only">{actionLabel}</span></th></tr></thead>
        <tbody className="divide-y divide-slate-100">
          {offers.map((o, i) => {
            const p = o.productId && productById(o.productId)
            return (
              <tr key={o.id ?? i}>
                <td className="table-td"><div className="flex items-center gap-3">{p ? <Thumb emoji={p.emoji} bg={p.bg} className="h-10 w-10 rounded-lg" size="text-xl" /> : <span className="grid h-10 w-10 place-items-center rounded-lg bg-slate-100">📦</span>}<div><div className="font-semibold">{offerName(o)}</div>{p && <div className="text-xs text-slate-400">Retail {money(effectivePrice(p))} / {p.unit}</div>}</div></div></td>
                <td className="table-td">{o.moq.toLocaleString()} {offerUnit(o)}</td>
                <td className="table-td"><div className="space-y-0.5 whitespace-nowrap text-xs">{o.tiers.map(([min, price]) => <div key={min}><b className="text-brand-800">{money(price)}</b> <span className="text-slate-400">for {min.toLocaleString()}+</span></div>)}</div></td>
                <td className="table-td">{o.leadDays} day{o.leadDays === 1 ? '' : 's'}</td>
                <td className="table-td">{o.capacity.toLocaleString()} {offerUnit(o)}</td>
                <td className="table-td text-xs text-slate-500">{o.customisation || '—'}</td>
                <td className="table-td">{action(o)}</td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

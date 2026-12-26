'use client'
// Subscription packages and comparison table, shared by the public "Sell" page and the seller portal.
import { Check, Crown, Minus, X } from 'lucide-react'
import { planComparison, plansWith, RATES as B2C } from '@/lib/plans'

/** `action(plan)` renders the button at the bottom of each card. `known` is what the backend says about the plans. */
export function PlanCards({ currentId, known, action }) {
  const plans = plansWith(known)
  return (
    <div className="grid gap-5 md:grid-cols-2">
      {plans.map((p) => {
        const top = p.id === 'business'
        return (
          <div key={p.id} className={`card relative flex flex-col p-6 ${top ? 'ring-2 ring-brand-500' : ''}`}>
            {top && <span className="chip absolute -top-3 left-6 bg-sun-400 text-brand-950"><Crown size={12} /> B2B & wholesale</span>}
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-lg font-extrabold text-slate-900">{p.name}</h3>
              {p.id === currentId && <span className="chip bg-brand-50 text-brand-700">Your plan</span>}
            </div>
            <div className="mt-2 border-b border-slate-100 pb-4">
              <div className="text-2xl font-extrabold text-brand-800 sm:text-3xl">{p.headline}</div>
              <div className="mt-1 text-sm text-slate-500">{p.note}</div>
            </div>
            <div className="space-y-1.5 border-b border-slate-100 py-4 md:min-h-32">
              <div className="text-lg font-bold text-slate-800">{B2C.rate}% B2C commission</div>
              <div className="font-semibold text-brand-600">{B2C.highRate}% for orders exceeding Rs. {B2C.limit.toLocaleString('en-US')}</div>
              {p.b2b && <div className="font-semibold text-brand-600">{p.b2bRate}% B2B commission</div>}
            </div>
            <div className="flex-1 pt-4 text-sm">
              <div className="font-bold text-slate-800">{p.listings} active product listings</div>
              <ul className="mt-3 space-y-2 text-slate-600">
                {p.features.map((f) => <li key={f} className="flex gap-2"><Check size={16} className="mt-0.5 shrink-0 text-brand-600" />{f}</li>)}
              </ul>
              {p.excluded.length > 0 && (
                <ul className="mt-4 space-y-2 border-t border-slate-100 pt-4 text-slate-500">
                  {p.excluded.map((f) => <li key={f} className="flex gap-2"><X size={16} className="mt-0.5 shrink-0" /><span className="sr-only">Not included:</span>{f}</li>)}
                </ul>
              )}
            </div>
            <div className="mt-6">{action(p)}</div>
          </div>
        )
      })}
    </div>
  )
}

function Cell({ value }) {
  if (value === true) return <><Check size={18} className="mx-auto text-brand-600" aria-hidden /><span className="sr-only">Included</span></>
  if (value === false) return <><Minus size={18} className="mx-auto text-slate-300" aria-hidden /><span className="sr-only">Not included</span></>
  return value
}

export function PlanComparison({ currentId, known }) {
  const plans = plansWith(known)
  return (
    <div className="card relative overflow-x-auto">
      <table className="w-full text-xs sm:text-sm">
        <caption className="px-5 py-4 text-left text-base font-bold text-slate-800">Subscription feature comparison</caption>
        <thead className="bg-slate-50">
          <tr>
            <th scope="col" className="px-3 py-3 text-left sm:px-5 font-bold text-slate-700">Feature</th>
            {plans.map((p) => <th key={p.id} scope="col" className={`px-1.5 py-3 text-center sm:px-4 font-bold ${p.id === currentId ? 'bg-brand-50 text-brand-800' : 'text-slate-700'}`}>{p.name}</th>)}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {planComparison.map(([label, get]) => (
            <tr key={label}>
              <th scope="row" className="px-3 py-3 text-left sm:px-5 font-medium text-slate-600">{label}</th>
              {plans.map((p) => <td key={p.id} className={`px-1.5 py-3 text-center sm:px-4 font-semibold text-slate-800 ${p.id === currentId ? 'bg-brand-50/60' : ''}`}><Cell value={get(p)} /></td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

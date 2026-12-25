'use client'
import { MapPin, Truck, Store, Bike, CheckCircle2, AlertTriangle, Clock } from 'lucide-react'
import { useApp, money } from '@/context/AppContext'
import { districtsOf, sellerById } from '@/data/catalog'
import { courierById, methodMeta } from '@/data/delivery'

const methodIcon = { seller: Bike, courier: Truck, pickup: Store }

/** "Deliver to: <district>" selector — drives delivery eligibility and charges (FR-12). */
export function DistrictPicker({ className = '', label = 'Deliver to' }) {
  const { deliveryDistrict, setDeliveryDistrict } = useApp()
  return (
    <label className={`inline-flex items-center gap-2 rounded-xl bg-white px-3 py-2 text-sm ring-1 ring-slate-200 ${className}`}>
      <MapPin size={15} className="text-brand-600" />
      <span className="text-slate-500">{label}</span>
      <select value={deliveryDistrict} onChange={(e) => setDeliveryDistrict(e.target.value)} className="bg-transparent font-semibold text-slate-800 outline-none">
        {districtsOf().map((d) => <option key={d}>{d}</option>)}
      </select>
    </label>
  )
}

/** Delivery options for one seller's suborder: seller delivery · courier · self-pickup. */
export function DeliveryChooser({ group, compact = false }) {
  const { chooseDelivery, deliveryDistrict } = useApp()
  const seller = sellerById(group.sellerId)
  if (!group.options.length)
    return (
      <div className="flex items-start gap-2 rounded-xl bg-rose-50 p-3 text-sm text-rose-700">
        <AlertTriangle size={16} className="mt-0.5 shrink-0" />
        <span>{seller.name} doesn't deliver to <b>{deliveryDistrict}</b> and doesn't offer pickup. Choose another district or remove these items.</span>
      </div>
    )
  const hasSellerDelivery = group.options.some((o) => o.method === 'seller')
  return (
    <div className="space-y-2">
      <div className={`grid gap-2 ${compact ? 'sm:grid-cols-2' : 'sm:grid-cols-2 xl:grid-cols-3'}`}>
        {group.options.map((o) => {
          const Icon = methodIcon[o.method]
          const on = group.chosen?.key === o.key
          const courier = o.partnerId && courierById(o.partnerId)
          return (
            <button key={o.key} type="button" onClick={() => chooseDelivery(group.sellerId, o.key)} className={`relative flex items-start gap-3 rounded-xl border-2 p-3 text-left transition ${on ? 'border-brand-500 bg-brand-50' : 'border-slate-200 bg-white hover:border-brand-200'}`}>
              <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-lg ${on ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-500'}`}>{courier ? <span className="text-base">{courier.logo}</span> : <Icon size={17} />}</span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold text-slate-800">{o.method === 'courier' ? courier.short : o.method === 'pickup' ? `Pickup · ${o.location.town}` : 'Seller delivers'}</span>
                <span className="block truncate text-xs text-slate-500">
                  {o.method === 'pickup' ? o.location.label : o.method === 'courier' ? `Courier · ${o.eta}` : `By ${seller.name.split(' ')[0]} · ${o.eta}`}
                </span>
                <span className="mt-1 flex items-center gap-2 text-xs">
                  <b className={o.fee === 0 ? 'text-brand-700' : 'text-slate-800'}>{o.fee === 0 ? 'Free' : money(o.fee)}</b>
                  {o.free && <span className="text-slate-400 line-through">{money(o.baseFee)}</span>}
                </span>
              </span>
              {on && <CheckCircle2 size={16} className="absolute right-2 top-2 text-brand-600" />}
            </button>
          )
        })}
      </div>
      {!hasSellerDelivery && !compact && <p className="text-xs text-slate-400">{seller.name} doesn't deliver to {deliveryDistrict} themselves — courier or pickup only.</p>}
    </div>
  )
}

/** Compact badge describing a suborder's shipping. */
export function ShippingBadge({ shipping }) {
  if (!shipping) return null
  const meta = methodMeta[shipping.method]
  const c = shipping.partnerId && courierById(shipping.partnerId)
  return (
    <span className={`chip ${meta.tone}`}>
      {meta.icon} {c ? c.short : meta.label}
      {shipping.tracking && <span className="font-mono font-medium opacity-80">· {shipping.tracking}</span>}
    </span>
  )
}

export function DeliveryLegend() {
  return (
    <div className="flex flex-wrap gap-3 text-xs text-slate-500">
      {Object.entries(methodMeta).map(([k, m]) => <span key={k} className="flex items-center gap-1"><span>{m.icon}</span>{m.label}</span>)}
      <span className="flex items-center gap-1"><Clock size={12} /> Charges set by each seller or courier</span>
    </div>
  )
}

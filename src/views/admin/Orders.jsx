'use client'
import { Fact, NotHere, Problem, SearchBox, StaffGate, Tabs, Title } from '@/components/finance'
import { Chip, NEWS } from '@/components/order'
import { Pages } from '@/components/Pages'
import { ProductPicture } from '@/components/shop'
import { useSite } from '@/components/SiteData'
import { EmptyState, Modal } from '@/components/ui'
import { fmtDate, useApp } from '@/context/AppContext'
import { METHODS, parcelLook, paymentLook } from '@/lib/order'
import { rs } from '@/lib/product'
import { Link, useSearchParams } from '@/lib/router'
import { pick } from '@/lib/site'
import { useStaffOrderQuery, useStaffOrdersQuery } from '@/store/api'

const TABS = [['', 'All'], ['paid', 'Paid'], ['unpaid', 'Not paid'], ['cancelled', 'Cancelled']]
const PAY = { waiting: 'Not paid yet', checking: 'We check the slip' }
const payLook = (o) => ({ ...paymentLook(o.payment.status), ...(PAY[o.payment.status] && { label: PAY[o.payment.status] }) })
const WHY = { NOT_PAID: 'Not paid in time', NO_ANSWER: 'The shop did not answer within 24 hours', BY_CUSTOMER: 'The customer cancelled it' }
const sentBy = (d) => (d.method === 'pickup' ? `Pickup${d.pickup ? ` at ${d.pickup.name}` : ''}` : d.method === 'own' ? 'The shop delivers it' : `Courier: ${d.courier ?? ''}`)
const Phone = ({ phone }) => (phone ? <a className="text-brand-700" href={`tel:+${phone}`}>+{phone}</a> : null)

function Parcel({ parcel: p }) {
  const { lang } = useApp()
  const d = p.delivery
  return (
    <section data-parcel={p.number} className="space-y-3 rounded-xl p-4 ring-1 ring-slate-200">
      <div className="flex flex-wrap items-center gap-2"><b>{p.number}</b><Link to={`/stores/${p.store.slug}`} className="min-w-0 flex-1 break-words text-brand-700">{p.store.name}</Link>{p.openReturns > 0 && <span className="chip bg-rose-50 text-rose-700">Return open</span>}<Chip look={parcelLook(p)} /></div>
      <ul className="divide-y divide-slate-100">{p.items.map((i) => <li key={i.id} className="flex items-center gap-3 py-2"><ProductPicture src={i.imageUrl} className="h-10 w-10 shrink-0 rounded-lg" size="text-lg" /><span className="min-w-0 flex-1 break-words">{pick(i.name, lang)}{i.optionName && ` · ${i.optionName}`}<span className="block text-xs text-slate-500">{rs(i.unitPrice)} × {i.quantity}</span></span><b>{rs(i.lineTotal)}</b></li>)}</ul>
      <dl className="divide-y divide-slate-100">
        <Fact label="Delivery">{sentBy(d)} · {rs(p.deliveryCharge)}</Fact>
        {d.trackingNumber && <Fact label="Tracking number">{d.trackingNumber}</Fact>}
        {d.receivedBy && <Fact label="Given to">{d.receivedBy}</Fact>}
        <Fact label={`Commission (${Number(p.commissionRate)}%)`}>{rs(p.commission)}</Fact>
        {(Number(p.productsDiscount) > 0 || Number(p.deliveryDiscount) > 0) && <Fact label="Paid by a promo code">{rs(Number(p.productsDiscount) + Number(p.deliveryDiscount))}</Fact>}
        {p.returnUntil && <Fact label="Returns until">{fmtDate(p.returnUntil, true)}</Fact>}
        {p.cancelRequest && <Fact label="The customer wants to cancel">{p.cancelRequest.reason}</Fact>}
      </dl>
      <details><summary className="cursor-pointer text-xs font-semibold text-brand-700">What happened</summary><ol className="mt-2 space-y-1 border-l-2 border-brand-200 pl-3 text-xs">{p.history.map((h, n) => <li key={n}>{fmtDate(h.at, true)} · <b>{parcelLook({ ...p, status: h.status }).label}</b>{h.reason && ` · ${WHY[h.reason] ?? h.reason}`}</li>)}</ol></details>
    </section>
  )
}
function Details({ order: o }) {
  const { lang } = useApp()
  const site = useSite()
  const r = o.receiver
  return (
    <div className="space-y-4 text-sm">
      <dl className="divide-y divide-slate-100">
        <Fact label="Ordered">{fmtDate(o.createdAt, true)}</Fact>
        <Fact label="Payment"><Chip look={payLook(o)} /> {METHODS[o.payment.method]}{o.payment.paidAt && <span className="block font-normal text-slate-500">{fmtDate(o.payment.paidAt, true)}</span>}{o.payment.status === 'waiting' && <span className="block font-normal text-slate-500">Until {fmtDate(o.payment.payBefore, true)}</span>}</Fact>
        <Fact label="Buyer">{o.buyer.name}<span className="block font-normal"><Phone phone={o.buyer.phone} /> {o.buyer.email}</span></Fact>
        <Fact label={o.gift ? 'A gift for' : 'Receiver'}>{r.name}<span className="block font-normal">{r.line && <>{r.line}, {r.town}, {site.districtName(r.districtId, lang)}<br /></>}<Phone phone={r.phone} /></span></Fact>
        {o.note && <Fact label="Note">{o.note}</Fact>}
        <Fact label="Products">{rs(o.productsTotal)}</Fact>
        <Fact label="Delivery">{rs(o.deliveryTotal)}</Fact>
        {Number(o.discount) > 0 && <Fact label="Discount">− {rs(o.discount)}</Fact>}
        <Fact label="Total"><span className="text-lg text-brand-800">{rs(o.total)}</span></Fact>
      </dl>
      {o.parcels.map((p) => <Parcel key={p.id} parcel={p} />)}
      <p className="text-xs text-slate-500">Staff can only look here. The customer and the shop change an order.</p>
    </div>
  )
}
function OrderModal({ number, onClose }) {
  const { currentData, error, refetch } = useStaffOrderQuery(number, NEWS)
  return <Modal open wide onClose={onClose} title={`Order ${number}`}>{currentData ? <Details order={currentData} /> : <NotHere error={error} retry={refetch} />}</Modal>
}

function List() {
  const [params, setParams] = useSearchParams()
  const show = TABS.some(([x]) => x === params.get('show')) ? params.get('show') : ''
  const [q, open, page] = [params.get('q') ?? '', params.get('order'), params.get('page') ?? '']
  const go = (next) => setParams(Object.fromEntries(Object.entries({ show, q, ...next }).filter(([, v]) => v)))
  const { data, currentData, error, refetch } = useStaffOrdersQuery({ ...(show && { show }), ...(q && { q }), page: Math.max(1, Number(page) || 1), size: 20 }, { ...NEWS, pollingInterval: 60_000 })
  if (!data) return <NotHere error={error} retry={refetch} />
  return (
    <div className="space-y-5">
      <Title title="All orders" text="Every order of every shop. The newest is first." />
      <Tabs label="Show orders" tabs={TABS} value={show} onChange={(x) => go({ show: x })} />
      <SearchBox label="Order number, name, phone or email" value={q} onSearch={(x) => go({ q: x })} />
      <Problem error={error} />
      {data.items.length ? (
        <ul className={`card divide-y divide-slate-100 ${currentData ? '' : 'opacity-60'}`} aria-busy={!currentData}>
          {data.items.map((o) => (
            <li key={o.id} data-order={o.number} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-4 text-sm">
              <div className="min-w-0 flex-1 basis-48 break-words"><b>{o.number}</b> · {o.buyer.name}<div className="text-xs text-slate-500">{fmtDate(o.createdAt, true)} · {METHODS[o.payment.method]} · {o.parcels.map((p) => `${p.store.name}: ${parcelLook(p).label.toLowerCase()}`).join(' · ')}</div></div>
              <Chip look={payLook(o)} />
              <b>{rs(o.total)}</b>
              <button className="btn-outline px-3 py-1.5 text-xs" onClick={() => go({ page, order: o.number })}>View</button>
            </li>
          ))}
        </ul>
      ) : <EmptyState emoji="🧾" title={q ? 'Nothing found' : 'No orders here'} text={q ? 'Try only the number, for example ORD-10001.' : ''} />}
      <Pages list={data} />
      {open && <OrderModal number={open} onClose={() => go({ page })} />}
    </div>
  )
}
export const AdminOrders = () => <StaffGate role={['admin', 'finance', 'support']} path="/admin/orders"><List /></StaffGate>

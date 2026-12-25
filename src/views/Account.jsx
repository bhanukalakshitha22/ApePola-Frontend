'use client'
import { useState } from 'react'
import { Link, NavLink, useParams } from '@/lib/router'
import { User, Package, Heart, MapPin, LifeBuoy, Bell, Check, Truck, Store, RotateCcw, Star, FileText, XCircle, Plus, Pencil, Trash2, Upload, PencilRuler } from 'lucide-react'
import { useApp, money, fmtDate } from '@/context/AppContext'
import { parcelLabel } from '@/views/Cart'
import { productById, productPath, sellerById, products } from '@/data/catalog'
import { dayText } from '@/data/availability'
import { useReviews } from '@/context/ReviewsContext'
import { useCustomOrders } from '@/context/CustomOrdersContext'
import { needsCustomer } from '@/data/customOrders'
import { AddressModal, GiftNote } from '@/components/address'
import { WriteReviewModal } from '@/components/reviews'
import { tickets } from '@/data/operations'
import { STEPS_BY_METHOD, courierById } from '@/data/delivery'
import { ShippingBadge } from '@/components/delivery'
import { ProductCard, StatusChip, Thumb, EmptyState, Modal, Toggle } from '@/components/ui'

export function AccountLayout({ children }) {
  const { user } = useApp()
  const waiting = useCustomOrders().requests.filter(needsCustomer).length
  const links = [
    { to: '/account', label: 'Profile', icon: User, end: true },
    { to: '/account/orders', label: 'My orders', icon: Package },
    { to: '/account/custom-orders', label: 'Custom orders', icon: PencilRuler, badge: waiting },
    { to: '/account/favourites', label: 'Favourites', icon: Heart },
    { to: '/account/addresses', label: 'Addresses', icon: MapPin },
    { to: '/account/support', label: 'Returns & support', icon: LifeBuoy },
  ]
  return (
    <div className="bg-slate-50/60">
      <div className="container-x grid gap-8 py-8 lg:grid-cols-[260px_1fr]">
        <aside>
          <div className="card sticky top-44 p-4">
            <div className="mb-4 flex items-center gap-3 border-b border-slate-100 px-2 pb-4">
              <span className="grid h-12 w-12 place-items-center rounded-full bg-gradient-to-br from-brand-500 to-brand-700 text-lg font-bold text-white">{user?.name?.[0] ?? 'G'}</span>
              <div><div className="font-bold text-slate-800">{user?.name ?? 'Guest'}</div><div className="text-xs text-slate-500">Customer since 2025</div></div>
            </div>
            <nav className="space-y-1">
              {links.map(({ to, label, icon: Icon, end, badge }) => (
                <NavLink key={to} to={to} end={end} className={({ isActive }) => `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${isActive ? 'bg-brand-600 text-white' : 'text-slate-600 hover:bg-brand-50'}`}>
                  <Icon size={17} /> {label}{badge > 0 && <span className="ml-auto grid h-5 min-w-5 place-items-center rounded-full bg-rose-500 px-1.5 text-[10px] font-bold text-white">{badge}</span>}
                </NavLink>
              ))}
            </nav>
          </div>
        </aside>
        <div className="min-w-0">{children}</div>
      </div>
    </div>
  )
}

export function Profile() {
  const { user, setUser, toast, lang, setLang, orders, favourites } = useApp()
  const { myReviews } = useReviews()
  const [form, setForm] = useState({ name: user?.name ?? '', email: user?.email ?? '', phone: '077 123 4567' })
  const [prefs, setPrefs] = useState({ sms: true, email: true, whatsapp: false, promo: true })
  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-3">
        {[['Orders placed', orders.length, Package], ['Favourites', favourites.length, Heart], ['Reviews written', myReviews.length, Star]].map(([l, v, Icon]) => (
          <div key={l} className="card flex items-center gap-4 p-5"><div className="grid h-11 w-11 place-items-center rounded-xl bg-sun-100 text-sun-600"><Icon size={20} /></div><div><div className="text-2xl font-extrabold">{v}</div><div className="text-sm text-slate-500">{l}</div></div></div>
        ))}
      </div>
      <div className="card p-6">
        <h2 className="text-lg font-bold">Personal details</h2>
        <form className="mt-5 grid gap-4 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); setUser({ ...user, name: form.name, email: form.email }); toast('Profile updated') }}>
          <div><label className="label">Full name</label><input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
          <div><label className="label">Mobile number <span className="chip ml-1 bg-brand-50 text-brand-700"><Check size={11} /> Verified</span></label><input className="input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
          <div><label className="label">Email <span className="chip ml-1 bg-brand-50 text-brand-700"><Check size={11} /> Verified</span></label><input className="input" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
          <div><label className="label">Preferred language</label>
            <select className="input" value={lang} onChange={(e) => setLang(e.target.value)}><option value="en">English</option><option value="si">සිංහල (Sinhala)</option><option value="ta">தமிழ் (Tamil)</option></select>
          </div>
          <div className="sm:col-span-2 flex gap-3"><button className="btn-primary">Save changes</button><button type="button" className="btn-outline" onClick={() => toast('Password reset link sent to your mobile')}>Reset password</button></div>
        </form>
      </div>
      <div className="card p-6">
        <h2 className="flex items-center gap-2 text-lg font-bold"><Bell size={18} /> Notification preferences</h2>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <Toggle checked={prefs.sms} onChange={(v) => setPrefs({ ...prefs, sms: v })} label="SMS order updates" />
          <Toggle checked={prefs.email} onChange={(v) => setPrefs({ ...prefs, email: v })} label="Email receipts & invoices" />
          <Toggle checked={prefs.whatsapp} onChange={(v) => setPrefs({ ...prefs, whatsapp: v })} label="WhatsApp delivery alerts" />
          <Toggle checked={prefs.promo} onChange={(v) => setPrefs({ ...prefs, promo: v })} label="Promotions & seasonal offers" />
        </div>
      </div>
    </div>
  )
}

export function Orders() {
  const { orders } = useApp()
  const [filter, setFilter] = useState('all')
  const list = orders.filter((o) => filter === 'all' || (filter === 'active' ? o.suborders.some((s) => !['Delivered', 'Cancelled'].includes(s.status)) : o.suborders.every((s) => s.status === 'Delivered')))
  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold">My orders</h1>
        <div className="flex rounded-xl bg-white p-1 ring-1 ring-slate-200">
          {[['all', 'All'], ['active', 'In progress'], ['done', 'Completed']].map(([k, l]) => (
            <button key={k} onClick={() => setFilter(k)} className={`rounded-lg px-4 py-1.5 text-sm font-semibold ${filter === k ? 'bg-brand-600 text-white' : 'text-slate-500'}`}>{l}</button>
          ))}
        </div>
      </div>
      {list.length === 0 && <EmptyState emoji="📦" title="No orders here yet" action={<Link to="/shop" className="btn-primary">Start shopping</Link>} />}
      <div className="space-y-4">
        {list.map((o) => (
          <div key={o.id} className="card overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 bg-slate-50/70 px-5 py-3 text-sm">
              <div className="flex flex-wrap gap-x-6 gap-y-1">
                <span><span className="text-slate-500">Order</span> <b>{o.id}</b></span>
                <span className="text-slate-500">{fmtDate(o.date)}</span>
                <span className="text-slate-500">{{ pickup: 'Self-pickup', mixed: 'Delivery + pickup' }[o.fulfilment] ?? 'Delivery'}</span>
                <span><b>{money(o.total)}</b></span>
              </div>
              <Link to={`/account/orders/${o.id}`} className="btn-outline px-3 py-1.5 text-xs">View & track</Link>
            </div>
            <div className="divide-y divide-slate-100">
              {o.suborders.map((so, i) => {
                const s = sellerById(so.sellerId)
                return (
                  <div key={so.id} className="flex flex-wrap items-center gap-4 px-5 py-4">
                    <div className="flex -space-x-3">
                      {so.items.slice(0, 3).map((i) => { const p = productById(i.productId); return <Thumb key={i.productId} emoji={p.emoji} bg={p.bg} className="h-12 w-12 rounded-xl ring-2 ring-white" size="text-xl" /> })}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-semibold text-slate-800">{s.name} <span className="font-normal text-slate-400">· {[parcelLabel(i, o.suborders.length), so.id].filter(Boolean).join(' · ')}</span></div>
                      <div className="truncate text-xs text-slate-500">{so.items.map((i) => `${productById(i.productId).name} × ${i.qty}`).join(', ')}</div>
                    </div>
                    <ShippingBadge shipping={so.shipping} />
                    <StatusChip status={so.status} />
                  </div>
                )
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

/** Review button for a delivered item, or what happened to the review already written. */
function ReviewStatus({ review, onWrite }) {
  if (!review) return <button onClick={onWrite} className="btn-outline px-3 py-1.5 text-xs"><Star size={13} /> Review</button>
  if (review.hidden) return <span className="max-w-40 text-right text-xs text-rose-600">Review removed by ApePola: {review.hidden.reason}</span>
  return <Link to={productPath(review.productId)} className="inline-flex items-center gap-1 text-xs text-slate-500 hover:underline"><Star size={12} className="fill-sun-400 text-sun-400" /> You rated {review.rating}/5</Link>
}

export function OrderDetail() {
  const { id } = useParams()
  const { orders, setOrders, toast, hydrated } = useApp()
  const order = orders.find((o) => o.id === id)
  const [returnFor, setReturnFor] = useState(null)
  const [reviewFor, setReviewFor] = useState(null)
  const { myReviewOf } = useReviews()
  if (!order && !hydrated) return null
  if (!order) return <EmptyState title="Order not found" />

  const cancel = (soId) => {
    setOrders((all) => all.map((o) => (o.id !== id ? o : { ...o, suborders: o.suborders.map((s) => (s.id === soId ? { ...s, status: 'Cancelled' } : s)) })))
    toast(`${soId} cancelled — refund will be processed if paid`)
  }

  return (
    <div className="space-y-5">
      <div className="card p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <Link to="/account/orders" className="text-xs font-semibold text-brand-700">← All orders</Link>
            <h1 className="mt-1 text-2xl font-extrabold">Order {order.id}</h1>
            <p className="text-sm text-slate-500">Placed {fmtDate(order.date, true)} · {order.suborders.length === 1 ? '1 parcel' : `${order.suborders.length} parcels`}</p>
          </div>
          <div className="flex gap-2">
            <button className="btn-outline" onClick={() => toast('Invoice downloaded (demo)')}><FileText size={16} /> Invoice</button>
          </div>
        </div>
        <div className="mt-5 grid gap-4 border-t border-slate-100 pt-5 text-sm sm:grid-cols-3">
          <div><div className="text-xs text-slate-500">{order.address ? 'Deliver to' : 'Fulfilment'}</div><div className="mt-1 font-medium">{order.address ? <>{order.address.name}<br />{order.address.line}, {order.address.town}</> : 'Self-pickup from sellers'}</div></div>
          <div><div className="text-xs text-slate-500">Payment</div><div className="mt-1 font-medium capitalize">{{ card: 'Card', qr: 'LankaQR', bank: 'Bank transfer' }[order.payment] ?? 'Cash (old order)'}</div><StatusChip status={order.paymentStatus} /></div>
          <div className="space-y-1">
            <div className="flex justify-between"><span className="text-slate-500">Subtotal</span><span>{money(order.subtotal)}</span></div>
            <div className="flex justify-between"><span className="text-slate-500">Delivery</span><span>{money(order.delivery)}</span></div>
            {order.discount > 0 && <div className="flex justify-between text-brand-700"><span>Discount</span><span>− {money(order.discount)}</span></div>}
            <div className="flex justify-between border-t border-slate-100 pt-1 font-bold"><span>Total</span><span>{money(order.total)}</span></div>
          </div>
        </div>
        <GiftNote gift={order.gift} className="mt-5" />
      </div>

      {order.suborders.map((so, i) => {
        const s = sellerById(so.sellerId)
        const sh = so.shipping
        const steps = STEPS_BY_METHOD[sh.method]
        const idx = so.status === 'Failed delivery' ? steps.length - 2 : steps.indexOf(so.status)
        const courier = sh.partnerId && courierById(sh.partnerId)
        const done = ['Delivered', 'Collected'].includes(so.status)
        return (
          <div key={so.id} className="card overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-6 py-4">
              <div className="flex items-center gap-3">
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-sun-100 text-xl">{s.emoji}</span>
                <div><div className="font-bold">{parcelLabel(i, order.suborders.length) ?? so.id}{order.suborders.length > 1 && <span className="font-normal text-slate-400"> · {so.id}</span>}</div><Link to={`/stores/${s.slug}`} className="text-xs text-brand-700 hover:underline">{s.name}</Link></div>
              </div>
              <div className="flex items-center gap-2"><ShippingBadge shipping={sh} /><StatusChip status={so.status} /></div>
            </div>
            {so.readyBy && !done && !['Cancelled', 'Rejected'].includes(so.status) && <div className="border-b border-slate-100 bg-sun-50 px-6 py-2.5 text-sm text-slate-700">The seller will have your items ready from <b>{dayText(so.readyBy)}</b>.</div>}
            <div className="grid gap-3 border-b border-slate-100 bg-slate-50/60 px-6 py-4 text-sm sm:grid-cols-3">
              {sh.method === 'courier' && <>
                <div><div className="text-xs text-slate-500">Courier</div><div className="font-semibold">{courier.logo} {courier.name}</div></div>
                <div><div className="text-xs text-slate-500">Tracking number</div><div className="font-mono font-semibold">{sh.tracking ?? 'Assigned when seller books the courier'}</div></div>
                <div className="sm:text-right">{sh.tracking ? <button className="btn-outline px-3 py-1.5 text-xs" onClick={() => toast(`Opening ${courier.short} tracking (demo)`)}><Truck size={14} /> Track on courier site</button> : <span className="text-xs text-slate-400">ETA {sh.eta}</span>}</div>
              </>}
              {sh.method === 'seller' && <>
                <div><div className="text-xs text-slate-500">Delivered by</div><div className="font-semibold">{s.name} (seller delivery)</div></div>
                <div><div className="text-xs text-slate-500">Estimated</div><div className="font-semibold">{sh.eta}</div></div>
                <div className="sm:text-right">{sh.proof ? <span className="text-xs text-brand-700">✓ {sh.proof}</span> : <button className="btn-outline px-3 py-1.5 text-xs" onClick={() => toast('Calling seller (demo)')}>Contact seller</button>}</div>
              </>}
              {sh.method === 'pickup' && <>
                <div><div className="text-xs text-slate-500">Collect from</div><div className="font-semibold">{sh.location.label}</div><div className="text-xs text-slate-500">{sh.location.address ? `${sh.location.address}, ` : ''}{sh.location.town}</div></div>
                <div><div className="text-xs text-slate-500">Opening hours</div><div className="font-semibold">{sh.location.hours ?? s.hours}</div></div>
                <div className="sm:text-right"><div className="text-xs text-slate-500">Show this pickup code</div><div className="font-mono text-2xl font-extrabold tracking-[0.3em] text-brand-700">{sh.pickupCode}</div></div>
              </>}
            </div>
            {so.status === 'Failed delivery' && <div className="mx-6 mt-4 rounded-xl bg-rose-50 p-3 text-sm text-rose-700">Delivery attempt failed. The {sh.method === 'courier' ? 'courier' : 'seller'} will contact you to reschedule.</div>}
            {!['Cancelled', 'Rejected'].includes(so.status) && (
              <div className="overflow-x-auto px-6 py-6">
                <div className="flex min-w-[560px] items-center">
                  {steps.map((st, i) => (
                    <div key={st} className="flex flex-1 items-center last:flex-none">
                      <div className="flex flex-col items-center">
                        <span className={`grid h-9 w-9 place-items-center rounded-full text-xs font-bold ${i <= idx ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-400'} ${i === idx ? 'ring-4 ring-brand-100' : ''}`}>
                          {i < idx || (i === idx && done) ? <Check size={16} /> : i === idx && ['Out for delivery', 'In transit'].includes(st) ? <Truck size={15} /> : i + 1}
                        </span>
                        <span className={`mt-2 whitespace-nowrap text-[11px] font-semibold ${i <= idx ? 'text-brand-700' : 'text-slate-400'}`}>{st}</span>
                      </div>
                      {i < steps.length - 1 && <div className={`mx-1 mb-5 h-1 flex-1 rounded-full ${i < idx ? 'bg-brand-500' : 'bg-slate-100'}`} />}
                    </div>
                  ))}
                </div>
              </div>
            )}
            {so.custom && <div className="border-t border-slate-100 px-6 py-3 text-sm"><b>Custom order {so.custom.requestId}: {so.custom.title}</b><div className="text-slate-500">{so.custom.customization}</div></div>}
            <div className="divide-y divide-slate-100 border-t border-slate-100">
              {so.items.map((i) => {
                const p = productById(i.productId)
                return (
                  <div key={i.productId} className="flex items-center gap-4 px-6 py-3">
                    <Thumb emoji={p.emoji} bg={p.bg} className="h-14 w-14 rounded-xl" size="text-2xl" />
                    <div className="flex-1"><div className="text-sm font-semibold">{p.name}</div><div className="text-xs text-slate-500">{i.variant && `${i.variant} · `}{money(i.price)} × {i.qty}</div></div>
                    <div className="font-semibold">{money(i.price * i.qty)}</div>
                    {done && <ReviewStatus review={myReviewOf(so.id, p.id)} onWrite={() => setReviewFor({ suborder: so, product: p })} />}
                  </div>
                )
              })}
            </div>
            <div className="flex flex-wrap justify-end gap-2 border-t border-slate-100 bg-slate-50/60 px-6 py-3">
              {!so.custom && ['Placed', 'Accepted'].includes(so.status) && <button onClick={() => cancel(so.id)} className="btn-danger px-3 py-1.5 text-xs"><XCircle size={14} /> {order.suborders.length === 1 ? 'Cancel order' : 'Cancel this parcel'}</button>}
              {done && <button onClick={() => setReturnFor(so)} className="btn-outline px-3 py-1.5 text-xs"><RotateCcw size={14} /> Request return / refund</button>}
              <Link to="/account/support" className="btn-ghost px-3 py-1.5 text-xs"><LifeBuoy size={14} /> Get help</Link>
            </div>
          </div>
        )
      })}

      <Modal open={!!returnFor} onClose={() => setReturnFor(null)} title={`Return request · ${returnFor?.id}`}>
        <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); setReturnFor(null); toast('Return request submitted — ticket TCK-1043 created') }}>
          <div><label className="label">Reason</label><select className="input"><option>Damaged on arrival</option><option>Not as described</option><option>Wrong item / size</option><option>Quality issue (perishable)</option></select></div>
          <div><label className="label">Resolution</label><select className="input"><option>Full refund</option><option>Partial refund</option><option>Replacement</option></select></div>
          <div><label className="label">Details</label><textarea className="input" rows={3} placeholder="Tell us what happened…" /></div>
          <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-dashed border-slate-300 p-4 text-sm text-slate-500 hover:border-brand-300"><Upload size={16} /> Upload photo evidence<input type="file" className="hidden" /></label>
          <button className="btn-primary w-full">Submit request</button>
        </form>
      </Modal>
      {reviewFor && <WriteReviewModal {...reviewFor} onClose={() => setReviewFor(null)} />}
    </div>
  )
}

export function Favourites() {
  const { favourites } = useApp()
  const list = products.filter((p) => favourites.includes(p.id))
  return (
    <div>
      <h1 className="mb-5 text-2xl font-extrabold">Favourites</h1>
      {list.length ? <div className="grid grid-cols-2 gap-4 xl:grid-cols-3">{list.map((p) => <ProductCard key={p.id} product={p} />)}</div> : <EmptyState emoji="💚" title="No favourites yet" text="Tap the heart on any product to save it here." action={<Link to="/shop" className="btn-primary">Explore products</Link>} />}
    </div>
  )
}

export function Addresses() {
  const { toast, addresses: list, setAddresses: setList } = useApp()
  const [open, setOpen] = useState(false)
  const add = (f) => {
    setList((l) => [...l, { id: `a${Date.now()}`, label: f.label, name: f.name, line: f.line, town: f.town, district: f.district, province: f.province, phone: f.phone, default: false }])
    setOpen(false)
    toast('Address added')
  }
  return (
    <div>
      <div className="mb-5 flex items-center justify-between"><h1 className="text-2xl font-extrabold">Delivery addresses</h1><button className="btn-primary" onClick={() => setOpen(true)}><Plus size={16} /> Add address</button></div>
      <div className="grid gap-4 md:grid-cols-2">
        {list.map((a) => (
          <div key={a.id} className={`card p-5 ${a.default ? 'ring-2 ring-brand-400' : ''}`}>
            <div className="flex items-center justify-between">
              <span className="chip bg-brand-50 text-brand-700"><MapPin size={12} /> {a.label}</span>
              {a.default && <span className="chip bg-sun-100 text-sun-600">Default</span>}
            </div>
            <div className="mt-3 font-semibold">{a.name}</div>
            <div className="text-sm text-slate-500">{a.line}, {a.town}<br />{a.district}, {a.province}<br />{a.phone}</div>
            <div className="mt-4 flex gap-2 border-t border-slate-100 pt-3">
              {!a.default && <button className="btn-ghost px-2 py-1 text-xs" onClick={() => setList((l) => l.map((x) => ({ ...x, default: x.id === a.id })))}>Set default</button>}
              <button className="btn-ghost px-2 py-1 text-xs"><Pencil size={13} /> Edit</button>
              {!a.default && <button className="btn-ghost px-2 py-1 text-xs hover:text-rose-600" onClick={() => setList((l) => l.filter((x) => x.id !== a.id))}><Trash2 size={13} /> Delete</button>}
            </div>
          </div>
        ))}
      </div>
      {open && <AddressModal onClose={() => setOpen(false)} onSave={add} />}
    </div>
  )
}

export function Support() {
  const { toast } = useApp()
  const mine = tickets.filter((t) => t.from.includes('customer')).slice(0, 2)
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold">Returns & support</h1>
      <div className="grid gap-4 sm:grid-cols-3">
        {[[RotateCcw, 'Return or refund', 'Damaged, wrong or not as described'], [Truck, 'Delivery issue', 'Late, missing or failed delivery'], [Store, 'Seller dispute', 'Problems with a seller or payment']].map(([Icon, t, d]) => (
          <div key={t} className="card p-5"><Icon className="text-brand-600" /><div className="mt-3 font-bold">{t}</div><div className="text-sm text-slate-500">{d}</div></div>
        ))}
      </div>
      <div className="card p-6">
        <h2 className="font-bold">Open a support ticket</h2>
        <form className="mt-4 grid gap-3 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); e.target.reset(); toast('Ticket TCK-1044 created — we reply within 24 hours') }}>
          <div><label className="label">Order reference</label><input className="input" placeholder="ORD-24117-B" /></div>
          <div><label className="label">Issue type</label><select className="input"><option>Return / damage</option><option>Payment dispute</option><option>Delivery dispute</option><option>Other</option></select></div>
          <div className="sm:col-span-2"><label className="label">Describe the issue</label><textarea required className="input" rows={3} /></div>
          <button className="btn-primary sm:w-fit">Submit ticket</button>
        </form>
      </div>
      <div className="card overflow-hidden">
        <div className="border-b border-slate-100 px-6 py-4 font-bold">My tickets</div>
        {mine.map((t) => (
          <div key={t.id} className="flex flex-wrap items-center gap-4 border-b border-slate-100 px-6 py-4 last:border-0">
            <div className="flex-1"><div className="font-semibold">{t.subject}</div><div className="text-xs text-slate-500">{t.id} · {t.order} · {fmtDate(t.created)}</div></div>
            <StatusChip status={t.status} />
          </div>
        ))}
      </div>
    </div>
  )
}

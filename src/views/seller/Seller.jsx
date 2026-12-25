'use client'
import { useState } from 'react'
import { Link } from '@/lib/router'
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts'
import {
  RefreshCw, KeyRound, Camera, Bike, MapPin,
  TrendingUp, ShoppingBag, Clock, Wallet, AlertTriangle, Plus, Pencil, Trash2, Eye, Upload, Check, X, Package, Truck, Store, Copy, ExternalLink, Star, ArrowDownRight, ArrowUpRight, Search, Image as ImageIcon, CalendarClock,
} from 'lucide-react'
import { useApp, usePersistent, money, fmtDate } from '@/context/AppContext'
import { productsBySeller, sellerById, categories, categoryById, productById, districtsOf, productPath } from '@/data/catalog'
import { useReviews } from '@/context/ReviewsContext'
import { MyStoreQr, storeLink } from '@/components/storeQr'
import { useCustomOrders } from '@/context/CustomOrdersContext'
import { blankCustom, today } from '@/data/customOrders'
import { CustomSettingsEditor, customFromForm, customToForm } from '@/components/customOrders'
import { AvailabilityEditor } from '@/components/availability'
import { availabilityProblem, availabilityText, dayText } from '@/data/availability'
import { MyVerification } from '@/components/verification'
import { CustomerReview } from '@/components/reviews'
import { sellerSalesSeries, sellerOrders as seedOrders, inventoryMovements, sellerStatement, settlementRequests, MIN_PAYOUT, SAMPLE_FEE_RATE } from '@/data/operations'
import { B2C, b2cRate, PAYMENT_FEE_NOTE, b2cCommission } from '@/data/b2b'
import { StatCard, StatusChip, Thumb, Modal, Toggle } from '@/components/ui'
import { GiftNote } from '@/components/address'
import { ShippingBadge } from '@/components/delivery'
import { courierById, courierPartners, deliveryOptions, makeTracking, methodMeta, zoneLabel } from '@/data/delivery'

const SELLER = sellerById('s1')
function StoreRating() {
  const { avg, count } = useReviews().statsOfStore(SELLER.id)
  return <>Store rating <b>{avg}</b> from {count} customer ratings</>
}
const myProducts = productsBySeller('s1').concat([
  { id: 'p-draft', name: 'Kandyan Brass Lamp', sellerId: 's1', category: 'home', sub: 'Decor', price: 6800, discountPrice: null, unit: 'piece', stock: 3, rating: 0, reviews: 0, sold: 0, emoji: '🪔', bg: 'from-amber-100 to-yellow-50', type: 'in-stock', prepDays: 0, minQty: 1, maxQty: 2, variants: [], status: 'Under review' },
])

const Panel = ({ title, action, children, className = '' }) => (
  <div className={`card ${className}`}>
    <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4"><h3 className="font-bold text-slate-800">{title}</h3>{action}</div>
    {children}
  </div>
)

export function SellerDashboard() {
  const pending = seedOrders.filter((o) => o.status === 'Placed')
  const lowStock = myProducts.filter((p) => p.stock <= 7)
  return (
    <div className="space-y-6">
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-brand-700 to-brand-600 p-6 text-white">
        <div className="leaf-pattern absolute inset-0" />
        <div className="relative flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="text-sm text-brand-100">Good morning,</div>
            <div className="text-2xl font-extrabold">{SELLER.owner} 👋</div>
            <div className="mt-1 text-sm text-brand-100">You have <b className="text-sun-300">{pending.length} new orders</b> waiting for your confirmation.</div>
          </div>
          <div className="flex gap-2">
            <Link to="/seller/orders" className="btn-sun">Review orders</Link>
            <Link to="/seller/products" className="btn rounded-xl border border-white/25 text-white hover:bg-white/10"><Plus size={16} /> Add product</Link>
          </div>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={TrendingUp} label="Sales this month" value={money(118300)} delta="+22%" />
        <StatCard icon={ShoppingBag} label="Orders this month" value="79" delta="+23%" tone="sky" />
        <StatCard icon={Clock} label="Pending orders" value={pending.length} tone="sun" hint="Respond within 12 hrs" />
        <StatCard icon={Wallet} label="Available balance" value={money(42350)} tone="brand" hint="Next payout Fri, 26 Dec" />
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <Panel title="Revenue history" className="xl:col-span-2" action={<span className="chip bg-brand-50 text-brand-700">Last 6 months</span>}>
          <div className="h-72 p-4">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={sellerSalesSeries} margin={{ left: 0, right: 10, top: 10 }}>
                <defs><linearGradient id="g1" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#22ad5a" stopOpacity={0.35} /><stop offset="100%" stopColor="#22ad5a" stopOpacity={0} /></linearGradient></defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                <XAxis dataKey="month" tickLine={false} axisLine={false} fontSize={12} />
                <YAxis tickLine={false} axisLine={false} fontSize={12} tickFormatter={(v) => `${v / 1000}k`} />
                <Tooltip formatter={(v) => money(v)} />
                <Area type="monotone" dataKey="sales" stroke="#168c47" strokeWidth={3} fill="url(#g1)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Panel>
        <Panel title="Best-selling products">
          <div className="divide-y divide-slate-100">
            {[...myProducts].sort((a, b) => b.sold - a.sold).slice(0, 4).map((p, i) => (
              <div key={p.id} className="flex items-center gap-3 px-5 py-3">
                <span className="w-4 text-sm font-bold text-slate-400">{i + 1}</span>
                <Thumb emoji={p.emoji} bg={p.bg} className="h-11 w-11 rounded-lg" size="text-xl" />
                <div className="flex-1"><div className="text-sm font-semibold">{p.name}</div><div className="text-xs text-slate-500">{p.sold} sold</div></div>
                <div className="text-sm font-bold text-brand-700">{money(p.sold * p.price / 10)}</div>
              </div>
            ))}
          </div>
        </Panel>
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <Panel title="New orders" className="xl:col-span-2" action={<Link to="/seller/orders" className="text-sm font-semibold text-brand-700">View all</Link>}>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-slate-50"><tr><th className="table-th">Suborder</th><th className="table-th">Customer</th><th className="table-th">Items</th><th className="table-th">Total</th><th className="table-th">Status</th></tr></thead>
              <tbody className="divide-y divide-slate-100">
                {seedOrders.slice(0, 5).map((o) => (
                  <tr key={o.id}><td className="table-td font-semibold">{o.id}</td><td className="table-td">{o.customer}<div className="text-xs text-slate-400">{o.town}</div></td><td className="table-td">{o.items.reduce((s, i) => s + i.qty, 0)}</td><td className="table-td font-semibold">{money(o.total)}</td><td className="table-td"><StatusChip status={o.status} /></td></tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
        <Panel title="Low-stock alerts" action={<AlertTriangle size={18} className="text-sun-500" />}>
          <div className="space-y-3 p-5">
            {lowStock.map((p) => (
              <div key={p.id} className="flex items-center gap-3 rounded-xl bg-sun-50 p-3">
                <span className="text-2xl">{p.emoji}</span>
                <div className="flex-1"><div className="text-sm font-semibold">{p.name}</div><div className="text-xs text-sun-600">Only {p.stock} left</div></div>
                <Link to="/seller/inventory" className="btn-outline px-2.5 py-1 text-xs">Restock</Link>
              </div>
            ))}
            <div className="flex items-center gap-3 rounded-xl bg-brand-50 p-3 text-sm">
              <Star className="fill-sun-400 text-sun-400" size={18} />
              <span className="text-brand-800"><StoreRating /></span>
            </div>
          </div>
        </Panel>
      </div>
    </div>
  )
}

const FORM_LANGS = [['en', 'English'], ['si', 'සිංහල'], ['ta', 'தமிழ்']]
const emptyLangs = () => ({ en: '', si: '', ta: '' })

/** Language switch for multi-language fields. Shows ✓ for every language that has text. */
function LangTabs({ value, onChange, filled = {}, hint }) {
  return (
    <div className="mb-2 flex flex-wrap items-center gap-1.5">
      {FORM_LANGS.map(([code, label]) => (
        <button
          key={code}
          type="button"
          onClick={() => onChange(code)}
          className={`chip transition ${value === code ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-brand-50'}`}
          aria-pressed={value === code}
        >
          {label}{filled[code] && <Check size={12} className={value === code ? 'text-sun-300' : 'text-brand-600'} />}
        </button>
      ))}
      {hint && <span className="text-xs text-slate-400">{hint}</span>}
    </div>
  )
}

/** Splits a product into per-language name/description for the form, and back. */
// `name`/`description` hold the text shown when a language is missing; `i18n` keeps exactly what the seller wrote per language.
const toLangForm = (p) => ({
  names: { en: p.i18n?.en?.name ?? p.name ?? '', si: p.i18n?.si?.name ?? '', ta: p.i18n?.ta?.name ?? '' },
  descs: { en: p.i18n?.en?.description ?? p.description ?? '', si: p.i18n?.si?.description ?? '', ta: p.i18n?.ta?.description ?? '' },
})
const hasLang = (p, l) => !!(l === 'en' ? (p.i18n?.en ? p.i18n.en.name : p.name) : p.i18n?.[l]?.name)
/** "Size: Small, Large; Colour: Brown" ⇄ [{ name, options }] */
const parseVariants = (text) => (Array.isArray(text) ? text : String(text || '').split(';').map((part) => {
  const [name, opts = ''] = part.split(':')
  return { name: name.trim(), options: opts.split(',').map((o) => o.trim()).filter(Boolean) }
}).filter((v) => v.name && v.options.length))
const variantsText = (v) => (Array.isArray(v) ? v.map((x) => `${x.name}: ${x.options.join(', ')}`).join('; ') : v || '')

const fromLangForm = ({ names, descs }) => ({
  name: names.en.trim() || names.si.trim() || names.ta.trim(),
  description: descs.en.trim() || descs.si.trim() || descs.ta.trim(),
  i18n: Object.fromEntries(['en', 'si', 'ta'].map((l) => [l, { name: names[l].trim(), description: descs[l].trim() }])),
})

/** Name, photos, description and category must be checked again on a live product (D14). Everything else changes at once. */
const needsCheck = (form, live) => {
  const text = (x) => JSON.stringify(FORM_LANGS.map(([l]) => [x.names[l].trim(), x.descs[l].trim()]))
  return live.status !== 'Approved' || !!form.photos?.length || form.category !== live.category || (form.sub ?? '') !== (live.sub ?? '') || text(form) !== text(toLangForm(live))
}

/** First mistake in the quantity prices, or null. `row` is the tier it belongs to. */
function tierProblem({ tiersOn, tiers, price, discountPrice, minQty, maxQty }) {
  if (!tiersOn) return null
  let qty = +minQty || 1
  let last = +(discountPrice || price)
  for (const [row, x] of tiers.entries()) {
    const at = `Quantity price ${row + 1}: `
    if (!Number.isInteger(+x.min) || +x.min <= qty) return { row, text: `${at}the quantity must be a whole number above ${qty}` }
    if (+x.min > +maxQty) return { row, text: `${at}raise "Max order qty" to at least ${x.min} so customers can order it` }
    if (!(+x.price > 0) || +x.price >= last) return { row, text: `${at}the price must be lower than ${money(last)}` }
    qty = +x.min
    last = +x.price
  }
  return null
}

const MAX_TIERS = 5
function TierEditor({ form, onChange }) {
  const { tiers, tiersOn } = form
  const base = +(form.discountPrice || form.price) || 0
  const set = (i, patch) => onChange({ tiers: tiers.map((x, n) => (n === i ? { ...x, ...patch } : x)) })
  const add = () => onChange({ tiers: [...tiers, { min: '', price: '' }] })
  // Removing the last level switches quantity prices off.
  const remove = (i) => onChange({ tiers: tiers.filter((_, n) => n !== i), tiersOn: tiers.length > 1 })
  const toggle = () => onChange({ tiersOn: !tiersOn, tiers: !tiersOn && !tiers.length ? [{ min: '', price: '' }] : tiers })
  const saved = tiers.filter((x) => x.min && x.price).length
  const problem = tiers.every((x) => x.min !== '' && x.price !== '') ? tierProblem(form) : null
  return (
    <fieldset className="rounded-2xl border border-brand-100 bg-brand-50/40 p-4 sm:col-span-2">
      <legend className="sr-only">Quantity prices</legend>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="text-sm font-bold text-slate-800">Quantity prices (optional)</div>
          <div className="text-xs text-slate-500">Give a lower price when customers buy more. Example: Rs. 1,000 each, Rs. 900 from 10, Rs. 800 from 50.</div>
        </div>
        <button type="button" role="switch" aria-checked={tiersOn} aria-label="Apply quantity prices" onClick={toggle} className="flex items-center gap-2 text-xs font-semibold text-slate-600">
          {tiersOn ? 'On' : 'Off'}
          <span className={`relative h-6 w-11 rounded-full transition ${tiersOn ? 'bg-brand-600' : 'bg-slate-300'}`}><span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${tiersOn ? 'left-[22px]' : 'left-0.5'}`} /></span>
        </button>
      </div>
      {!tiersOn && saved > 0 && <p className="mt-2 text-xs text-slate-500">Not applied. Your {saved} saved quantity {saved === 1 ? 'price' : 'prices'} will come back when you switch this on.</p>}
      {tiersOn && !base && <p className="mt-2 text-xs text-slate-500">Enter the regular price first.</p>}
      {tiersOn && base > 0 && (
        <div className="mt-4 space-y-2">
          <div className="grid grid-cols-[1fr_1fr_3.5rem_2rem] gap-2 text-xs font-semibold text-slate-500"><span>From quantity</span><span>Price per unit (Rs.)</span><span className="text-center">Discount</span><span /></div>
          <div className="grid grid-cols-[1fr_1fr_3.5rem_2rem] items-center gap-2 px-3 text-sm text-slate-500"><span>{+form.minQty || 1}</span><span>{money(base)}</span><span className="text-center">—</span><span /></div>
          {tiers.map((x, i) => {
            const off = +x.price > 0 && +x.price < base ? Math.round(100 - (x.price / base) * 100) : null
            const bad = problem?.row === i ? 'border-rose-400' : ''
            return (
              <div key={i} className="grid grid-cols-[1fr_1fr_3.5rem_2rem] items-center gap-2">
                <input aria-label={`From quantity, price ${i + 1}`} type="number" min="2" required className={`input bg-white ${bad}`} placeholder={String([10, 50, 100, 250, 500][i])} value={x.min} onChange={(e) => set(i, { min: e.target.value })} />
                <input aria-label={`Price per unit ${i + 1}`} type="number" min="1" required className={`input bg-white ${bad}`} value={x.price} onChange={(e) => set(i, { price: e.target.value })} />
                <span className="text-center text-sm font-bold text-brand-700">{off === null ? '—' : `${off}%`}</span>
                <button type="button" aria-label={`Remove quantity price ${i + 1}`} className="btn-ghost p-2 hover:text-rose-600" onClick={() => remove(i)}><X size={15} /></button>
              </div>
            )
          })}
          {problem && <p role="alert" className="text-xs font-medium text-rose-600">{problem.text}</p>}
          <button type="button" disabled={tiers.length >= MAX_TIERS} onClick={add} className="btn-outline px-3 py-1.5 text-xs"><Plus size={14} /> Add quantity price</button>
        </div>
      )}
    </fieldset>
  )
}

export function SellerProducts() {
  const { settingsOf, saveSettings } = useCustomOrders()
  const { toast, t, lang } = useApp()
  const [list, setList] = useState(myProducts.map((p) => ({ ...p, status: p.status || 'Approved', active: true })))
  const [editing, setEditing] = useState(null)
  const [formLang, setFormLang] = useState('en')
  const [q, setQ] = useState('')
  const open = (p) => { setFormLang('en'); setEditing(p) }
  const live = editing?.id && list.find((p) => p.id === editing.id)
  const toCheck = !!editing && (!live || needsCheck(editing, live))
  const blank = { names: emptyLangs(), descs: emptyLangs(), name: '', category: 'handicrafts', sub: '', price: '', discountPrice: '', unit: 'piece', stock: '', minQty: 1, maxQty: 10, type: 'in-stock', prepDays: 0, noticeHours: 48, harvestDays: [], season: [5, 8], custom: customToForm(blankCustom), description: '', variants: '', tiers: [], tiersOn: false, emoji: '🧺' }

  const save = (e) => {
    e.preventDefault()
    if (!Object.values(editing.names).some((x) => x.trim())) { toast('Add a product name in at least one language', 'error'); return }
    const { names, descs, custom, photos, review: _old, ...rest } = editing
    const problem = tierProblem(rest)
    if (problem) { toast(problem.text, 'error'); return }
    const wrong = availabilityProblem(rest)
    if (wrong) { toast(wrong, 'error'); return }
    const f = {
      ...rest, prepDays: ['weekly', 'notice', 'season'].includes(rest.type) ? 0 : +rest.prepDays || 0, noticeHours: +rest.noticeHours, ...fromLangForm({ names, descs }), variants: parseVariants(rest.variants),
      price: +rest.price, discountPrice: rest.discountPrice ? +rest.discountPrice : null, stock: +rest.stock, minQty: +rest.minQty || 1, maxQty: +rest.maxQty || 1,
      tiers: rest.tiers.filter((x) => x.min && x.price).map((x) => [+x.min, +x.price]),
    }
    f.id ??= `new-${Date.now()}`
    saveSettings(f.id, customFromForm(custom))
    if (live?.status === 'Approved') {
      // The approved text, photos and category stay live until an administrator checks the new ones.
      const { name, description, i18n, category, sub, ...atOnce } = f
      const review = toCheck ? { name, description, i18n, category, sub, photos } : null
      setList((l) => l.map((p) => (p.id === f.id ? { ...p, ...atOnce, review } : p)))
      setEditing(null)
      toast(toCheck ? 'Saved. The new name, photos, description or category will show after an administrator checks them.' : 'Changes saved and live now')
      return
    }
    if (rest.id) setList((l) => l.map((p) => (p.id === f.id ? { ...p, ...f, status: 'Under review' } : p)))
    else setList((l) => [{ ...f, sold: 0, rating: 0, bg: 'from-brand-50 to-sun-50', status: 'Under review', active: true }, ...l])
    setEditing(null)
    toast('Product submitted for administrator approval')
  }

  const rows = list.filter((p) => p.name.toLowerCase().includes(q.toLowerCase()))
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative w-full max-w-xs"><Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" /><input className="input pl-9" placeholder="Search products" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        <button className="btn-primary" onClick={() => open(blank)}><Plus size={16} /> Add product</button>
      </div>
      <div className="card overflow-x-auto">
        <table className="w-full">
          <thead className="bg-slate-50"><tr><th className="table-th">Product</th><th className="table-th">Category</th><th className="table-th">Price</th><th className="table-th">Stock</th><th className="table-th">Availability</th><th className="table-th">Approval</th><th className="table-th">Visible</th><th className="table-th"></th></tr></thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map((p) => (
              <tr key={p.id} className="hover:bg-slate-50/60">
                <td className="table-td"><div className="flex items-center gap-3"><Thumb emoji={p.emoji} bg={p.bg} className="h-11 w-11 rounded-lg" size="text-xl" /><div><div className="flex items-center gap-1.5 font-semibold">{p.name}<span className="flex gap-0.5">{[['en', 'EN'], ['si', 'සි'], ['ta', 'த']].map(([l, short]) => [l, short, hasLang(p, l)]).map(([l, short, on]) => <span key={l} title={on ? 'Has this language' : 'No translation yet'} className={`rounded px-1 text-[10px] font-bold ${on ? 'bg-brand-100 text-brand-700' : 'bg-slate-100 text-slate-300'}`}>{short}</span>)}</span></div><div className="text-xs text-slate-400">per {p.unit}</div></div></div></td>
                <td className="table-td">{categoryById(p.category)?.name}</td>
                <td className="table-td"><div className="font-semibold">{money(p.discountPrice ?? p.price)}</div>{p.discountPrice && <div className="text-xs text-slate-400 line-through">{money(p.price)}</div>}{p.tiersOn && p.tiers.length > 0 && <div className="text-xs font-semibold text-brand-700">{money(p.tiers.at(-1)[1])} from {p.tiers.at(-1)[0]}+</div>}</td>
                <td className="table-td"><span className={p.stock <= 7 ? 'font-semibold text-rose-600' : ''}>{p.stock}</span></td>
                <td className="table-td text-xs text-slate-600">{availabilityText(p, t, lang) || 'Ready stock'}{settingsOf(p.id).on && <div className="font-semibold text-brand-700">Custom orders: yes</div>}</td>
                <td className="table-td"><StatusChip status={p.status} />{p.review && <div className="mt-1 text-xs font-semibold text-sun-600">Changes being checked</div>}</td>
                <td className="table-td"><Toggle checked={p.active} onChange={(v) => setList((l) => l.map((x) => (x.id === p.id ? { ...x, active: v } : x)))} /></td>
                <td className="table-td">
                  <div className="flex justify-end gap-1">
                    {productById(p.id) && <Link to={productPath(p.id)} className="btn-ghost p-2"><Eye size={15} /></Link>}
                    <button className="btn-ghost p-2" onClick={() => open({ ...blank, ...p, ...p.review, custom: customToForm(settingsOf(p.id)), ...toLangForm({ ...p, ...p.review }), variants: variantsText(p.variants), tiersOn: !!p.tiersOn && p.tiers.length > 0, tiers: p.tiers.map(([min, price]) => ({ min, price })) })}><Pencil size={15} /></button>
                    <button className="btn-ghost p-2 hover:text-rose-600" onClick={() => { setList((l) => l.filter((x) => x.id !== p.id)); toast('Product removed') }}><Trash2 size={15} /></button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal open={!!editing} onClose={() => setEditing(null)} title={editing?.id ? 'Edit product' : 'Add new product'} wide>
        {editing && (
          <form onSubmit={save} className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="label">Images & video</label>
              <div className="grid grid-cols-4 gap-3">
                <div className="grid aspect-square place-items-center rounded-xl bg-gradient-to-br from-brand-50 to-sun-50 text-4xl">{editing.emoji}</div>
                {[1, 2, 3].map((i) => <label key={i} className="grid aspect-square cursor-pointer place-items-center rounded-xl border-2 border-dashed border-slate-200 text-slate-400 hover:border-brand-300"><ImageIcon size={20} /><input type="file" className="hidden" accept="image/*,video/*" onChange={(e) => { const names = [...e.target.files].map((x) => x.name); setEditing((f) => ({ ...f, photos: [...(f.photos ?? []), ...names] })) }} /></label>)}
              </div>
              {editing.photos?.length > 0 && <p className="mt-1.5 text-xs text-slate-500">New: {editing.photos.join(', ')}</p>}
            </div>
            <div className="sm:col-span-2 rounded-2xl border border-brand-100 bg-brand-50/40 p-4">
              <label className="label">Name & description</label>
              <LangTabs value={formLang} onChange={setFormLang} filled={Object.fromEntries(FORM_LANGS.map(([l]) => [l, !!editing.names[l].trim()]))} hint="Write in any language — at least one name. Add more languages to reach more customers on Google." />
              <input
                className="input bg-white"
                lang={formLang}
                placeholder={{ en: 'e.g. Handwoven Reed Basket', si: 'උදා: අතින් වියූ පන් කූඩය', ta: 'எ.கா: கையால் நெய்த கூடை' }[formLang]}
                value={editing.names[formLang]}
                onChange={(e) => setEditing({ ...editing, names: { ...editing.names, [formLang]: e.target.value } })}
              />
              <textarea
                rows={3}
                className="input mt-2 bg-white"
                lang={formLang}
                placeholder={{ en: 'Description in English', si: 'සිංහලෙන් විස්තරය', ta: 'தமிழில் விவரம்' }[formLang]}
                value={editing.descs[formLang]}
                onChange={(e) => setEditing({ ...editing, descs: { ...editing.descs, [formLang]: e.target.value } })}
              />
              {formLang !== 'en' && !editing.names[formLang].trim() && (editing.names.en || editing.names.si || editing.names.ta) && (
                <p className="mt-1.5 text-xs text-slate-500">Empty languages show your {editing.names.en ? 'English' : editing.names.si ? 'Sinhala' : 'Tamil'} text to customers until you add a translation.</p>
              )}
            </div>
            <div><label className="label">Category</label><select className="input" value={editing.category} onChange={(e) => setEditing({ ...editing, category: e.target.value })}>{categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
            <div><label className="label">Subcategory</label><select className="input" value={editing.sub} onChange={(e) => setEditing({ ...editing, sub: e.target.value })}><option value="">Select</option>{categoryById(editing.category).subs.map((s) => <option key={s}>{s}</option>)}</select></div>
            <div><label className="label">Regular price (Rs.)</label><input required type="number" className="input" value={editing.price} onChange={(e) => setEditing({ ...editing, price: e.target.value })} /></div>
            <div><label className="label">Discounted price (optional)</label><input type="number" className="input" value={editing.discountPrice ?? ''} onChange={(e) => setEditing({ ...editing, discountPrice: e.target.value })} /></div>
            <div><label className="label">Unit of measure</label><select className="input" value={editing.unit} onChange={(e) => setEditing({ ...editing, unit: e.target.value })}>{['piece', 'set', 'kg', 'g', '500 g', 'litre', 'ml', 'pack', 'box', 'dozen'].map((u) => <option key={u}>{u}</option>)}</select></div>
            <div><label className="label">Available stock</label><input required type="number" className="input" value={editing.stock} onChange={(e) => setEditing({ ...editing, stock: e.target.value })} /></div>
            <div><label className="label">Min order qty</label><input type="number" className="input" value={editing.minQty} onChange={(e) => setEditing({ ...editing, minQty: e.target.value })} /></div>
            <div><label className="label">Max order qty</label><input type="number" className="input" value={editing.maxQty} onChange={(e) => setEditing({ ...editing, maxQty: e.target.value })} /></div>
            <TierEditor form={editing} onChange={(patch) => setEditing({ ...editing, ...patch })} />
            <CustomSettingsEditor value={editing.custom} onChange={(custom) => setEditing((f) => ({ ...f, custom }))} />
            <AvailabilityEditor form={editing} onChange={(patch) => setEditing((f) => ({ ...f, ...patch }))} />
            <div className="sm:col-span-2"><label className="label">Variations</label><input className="input" placeholder="Size: Small, Medium, Large; Colour: Natural, Brown" value={editing.variants} onChange={(e) => setEditing({ ...editing, variants: e.target.value })} /></div>
            <div className="sm:col-span-2 flex items-center justify-between rounded-xl bg-sun-50 p-3 text-xs text-sun-600 ring-1 ring-sun-200">
              {!live || live.status !== 'Approved' ? 'We check every new product before customers can see it.' : toCheck ? 'We check changes to the name, photos, description and category. Customers see the old version until then. Your other changes are live at once.' : 'Price, stock and delivery days change at once. We check changes to the name, photos, description and category first.'}
            </div>
            <div className="sm:col-span-2 flex justify-end gap-2"><button type="button" className="btn-ghost" onClick={() => setEditing(null)}>Cancel</button><button className="btn-primary">{toCheck ? 'Submit for approval' : 'Save changes'}</button></div>
          </form>
        )}
      </Modal>
    </div>
  )
}

export function SellerInventory() {
  const { toast, t, lang } = useApp()
  const [items, setItems] = useState(myProducts.map((p) => ({ ...p, reserved: p.id === 'p1' ? 2 : 0, expiry: p.category === 'food' ? '2027-01-15' : null })))
  const [moves, setMoves] = useState(inventoryMovements)
  const [adjust, setAdjust] = useState(null)

  const apply = (e) => {
    e.preventDefault()
    const f = new FormData(e.target)
    const qty = Number(f.get('qty')) * (f.get('dir') === 'out' ? -1 : 1)
    setItems((l) => l.map((p) => (p.id === adjust.id ? { ...p, stock: Math.max(0, p.stock + qty) } : p)))
    setMoves((m) => [{ id: `m${Date.now()}`, date: new Date().toISOString(), productId: adjust.id, type: qty > 0 ? 'Restock' : 'Adjustment', qty, note: f.get('note') || 'Manual update' }, ...m])
    setAdjust(null)
    toast('Stock updated')
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-4">
        <StatCard icon={Package} label="Total SKUs" value={items.length} />
        <StatCard icon={Package} label="Units in stock" value={items.reduce((s, p) => s + p.stock, 0)} tone="sky" />
        <StatCard icon={Clock} label="Reserved at checkout" value={items.reduce((s, p) => s + p.reserved, 0)} tone="sun" />
        <StatCard icon={AlertTriangle} label="Low / out of stock" value={items.filter((p) => p.stock <= 7).length} tone="rose" />
      </div>
      <div className="card overflow-x-auto">
        <table className="w-full">
          <thead className="bg-slate-50"><tr><th className="table-th">Product</th><th className="table-th">In stock</th><th className="table-th">Reserved</th><th className="table-th">Available</th><th className="table-th">Expiry</th><th className="table-th">When available</th><th className="table-th"></th></tr></thead>
          <tbody className="divide-y divide-slate-100">
            {items.map((p) => {
              const avail = p.stock - p.reserved
              return (
                <tr key={p.id}>
                  <td className="table-td"><div className="flex items-center gap-3"><span className="text-2xl">{p.emoji}</span><span className="font-semibold">{p.name}</span></div></td>
                  <td className="table-td">{p.stock}</td>
                  <td className="table-td">{p.reserved}</td>
                  <td className="table-td">
                    <div className="flex items-center gap-2">
                      <div className="h-2 w-24 overflow-hidden rounded-full bg-slate-100"><div className={`h-full rounded-full ${avail <= 7 ? 'bg-rose-500' : 'bg-brand-500'}`} style={{ width: `${Math.min(100, (avail / 30) * 100)}%` }} /></div>
                      <span className={`text-sm font-semibold ${avail === 0 ? 'text-rose-600' : ''}`}>{avail === 0 ? 'Out of stock' : avail}</span>
                    </div>
                  </td>
                  <td className="table-td text-xs">{p.expiry ? fmtDate(p.expiry) : '—'}</td>
                  <td className="table-td text-xs text-slate-600">{availabilityText(p, t, lang) || 'Ready stock'}</td>
                  <td className="table-td text-right"><button className="btn-outline px-3 py-1.5 text-xs" onClick={() => setAdjust(p)}>Update stock</button></td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      <Panel title="Inventory movement history">
        <div className="divide-y divide-slate-100">
          {moves.map((m) => (
            <div key={m.id} className="flex items-center gap-4 px-5 py-3 text-sm">
              <span className={`grid h-9 w-9 place-items-center rounded-full ${m.qty > 0 ? 'bg-brand-50 text-brand-700' : 'bg-rose-50 text-rose-600'}`}>{m.qty > 0 ? <ArrowUpRight size={16} /> : <ArrowDownRight size={16} />}</span>
              <div className="flex-1"><div className="font-semibold">{productById(m.productId)?.name ?? 'Kandyan Brass Lamp'} <span className="chip ml-1 bg-slate-100 text-slate-600">{m.type}</span></div><div className="text-xs text-slate-500">{m.note}</div></div>
              <div className={`font-bold ${m.qty > 0 ? 'text-brand-700' : 'text-rose-600'}`}>{m.qty > 0 ? '+' : ''}{m.qty}</div>
              <div className="w-36 text-right text-xs text-slate-400">{fmtDate(m.date, true)}</div>
            </div>
          ))}
        </div>
      </Panel>
      <Modal open={!!adjust} onClose={() => setAdjust(null)} title={`Update stock · ${adjust?.name}`}>
        <form onSubmit={apply} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <label className="flex items-center gap-2 rounded-xl border border-slate-200 p-3 text-sm"><input type="radio" name="dir" value="in" defaultChecked className="accent-brand-600" /> Add stock (harvest / batch)</label>
            <label className="flex items-center gap-2 rounded-xl border border-slate-200 p-3 text-sm"><input type="radio" name="dir" value="out" className="accent-brand-600" /> Remove (damaged / sold offline)</label>
          </div>
          <div><label className="label">Quantity</label><input name="qty" required type="number" min="1" className="input" /></div>
          <div><label className="label">Note</label><input name="note" className="input" placeholder="e.g. Today's harvest" /></div>
          <button className="btn-primary w-full">Save</button>
        </form>
      </Modal>
    </div>
  )
}

export function SellerOrders() {
  const { toast, deliveryConfigs, orders: customerOrders, setOrders: setCustomerOrders } = useApp()
  const [sampleOrders, setOrders] = useState(seedOrders)
  // Orders placed at the checkout in this browser, so both sides see the same status.
  const customOrders = customerOrders.flatMap((o) => o.suborders.filter((so) => (so.custom || o.buyer) && so.sellerId === SELLER.id).map((so) => ({ ...so, customer: o.buyer, town: o.address?.town ?? so.shipping.location?.town, district: o.address?.district ?? so.shipping.location?.district, ...so.custom, id: so.id, gift: o.gift, address: so.shipping.method === 'pickup' ? null : o.address, date: o.date, payment: o.payment, unpaid: o.paymentStatus !== 'Paid', total: so.items.reduce((a, i) => a + i.price * i.qty, 0) })))
  const orders = [...customOrders, ...sampleOrders]
  const [tab, setTab] = useState('all')
  const [view, setView] = useState(null)
  const [booking, setBooking] = useState(null)
  const [proof, setProof] = useState(null)
  const [handover, setHandover] = useState(null)
  const tabs = ['all', 'Placed', 'Preparing', 'Ready to dispatch', 'On the way', 'Completed', 'Cancelled']
  const bucket = (o) => ({ Placed: 'Placed', Accepted: 'Preparing', Preparing: 'Preparing', Ready: 'Ready to dispatch', 'Ready for pickup': 'Ready to dispatch', 'Handed to courier': 'On the way', 'In transit': 'On the way', 'Out for delivery': 'On the way', Delivered: 'Completed', Collected: 'Completed', Cancelled: 'Cancelled', Rejected: 'Cancelled', 'Failed delivery': 'On the way' }[o.status])
  const patch = (id, p, msg) => { if (customOrders.some((o) => o.id === id)) setCustomerOrders((l) => l.map((o) => ({ ...o, suborders: o.suborders.map((so) => (so.id === id ? { ...so, ...p, shipping: { ...so.shipping, ...p.shipping } } : so)) }))); else setOrders((l) => l.map((o) => (o.id === id ? { ...o, ...p, shipping: { ...o.shipping, ...(p.shipping || {}) } } : o))); if (msg) toast(msg); setView((v) => (v && v.id === id ? { ...v, ...p } : v)) }
  const list = orders.filter((o) => tab === 'all' || bucket(o) === tab)
  const pay = { card: 'Card', bank: 'Bank transfer', qr: 'LankaQR' }
  const cfg = deliveryConfigs.s1

  return (
    <div className="space-y-5">
      <div className="grid gap-3 sm:grid-cols-3">
        {['seller', 'courier', 'pickup'].map((m) => (
          <div key={m} className="card flex items-center gap-3 p-4">
            <span className="text-2xl">{methodMeta[m].icon}</span>
            <div><div className="font-bold">{orders.filter((o) => o.shipping.method === m && !['Delivered', 'Collected', 'Cancelled', 'Rejected'].includes(o.status)).length} active</div><div className="text-xs text-slate-500">{methodMeta[m].label}</div></div>
          </div>
        ))}
      </div>
      <div className="no-scrollbar flex gap-2 overflow-x-auto">
        {tabs.map((t) => (
          <button key={t} onClick={() => setTab(t)} className={`shrink-0 rounded-full px-4 py-2 text-sm font-semibold ${tab === t ? 'bg-brand-600 text-white' : 'bg-white text-slate-600 ring-1 ring-slate-200'}`}>
            {t === 'all' ? 'All orders' : t} <span className="ml-1 opacity-70">{t === 'all' ? orders.length : orders.filter((o) => bucket(o) === t).length}</span>
          </button>
        ))}
      </div>
      <div className="grid gap-4">
        {list.map((o) => {
          const sh = o.shipping
          const courier = sh.partnerId && courierById(sh.partnerId)
          return (
            <div key={o.id} className="card p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2"><span className="font-bold">{o.id}</span><StatusChip status={o.status} /><ShippingBadge shipping={sh} /></div>
                  <div className="mt-1 text-xs text-slate-500">{fmtDate(o.date, true)} · {o.customer}, {o.town} ({o.district}) · {pay[o.payment]} · Delivery charge {sh.fee ? money(sh.fee) : 'free'}</div>
                </div>
                <div className="text-right"><div className="text-lg font-extrabold text-brand-800">{money(o.total)}</div><div className="text-xs text-slate-400">You earn {money(o.total - b2cCommission(o.total) + (sh.method === 'seller' ? sh.fee : 0))}</div></div>
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                {o.items.map((i) => { const p = productById(i.productId); return <span key={i.productId} className="flex items-center gap-2 rounded-xl bg-slate-50 py-1.5 pl-1.5 pr-3 text-sm"><Thumb emoji={p.emoji} bg={p.bg} className="h-8 w-8 rounded-lg" size="text-base" />{p.name} {i.variant && <span className="text-slate-400">({i.variant})</span>} × {i.qty}</span> })}
              </div>
              {sh.method === 'courier' && sh.tracking && <div className="mt-3 text-xs text-slate-500">{courier.logo} {courier.name} · tracking <b className="font-mono text-slate-700">{sh.tracking}</b></div>}
              {sh.method === 'pickup' && <div className="mt-3 text-xs text-slate-500">🏪 Customer collects at {sh.location.label}, {sh.location.town} · pickup code verified at handover</div>}
              {o.custom && <div className="mt-3 rounded-xl bg-brand-50 p-3 text-sm text-slate-700"><b>Custom order {o.requestId}: {o.title}</b><div>{o.customization}</div></div>}
              {o.unpaid && <div className="mt-3 text-sm font-semibold text-rose-700">The bank payment is not checked yet. Wait before you start.</div>}
              <GiftNote gift={o.gift} seller className="mt-3" />
              {o.readyBy && ['Placed', 'Accepted', 'Preparing'].includes(o.status) && <div className="chip mt-3 bg-sun-100 text-sun-600"><CalendarClock size={12} /> Customer expects it ready from {dayText(o.readyBy)}</div>}
              <div className="mt-4 flex flex-wrap justify-end gap-2 border-t border-slate-100 pt-4">
                <button className="btn-ghost px-3 py-1.5 text-xs" onClick={() => setView(o)}><Eye size={14} /> Details</button>
                {o.status === 'Placed' && <>
                  <button className="btn-danger px-3 py-1.5 text-xs" onClick={() => patch(o.id, { status: 'Rejected' }, `${o.id} rejected · customer refunded`)}><X size={14} /> Reject</button>
                  <button className="btn-primary px-3 py-1.5 text-xs" onClick={() => patch(o.id, { status: 'Accepted' }, `${o.id} accepted`)}><Check size={14} /> Accept order</button>
                </>}
                {o.status === 'Accepted' && <button disabled={o.unpaid} className="btn-primary px-3 py-1.5 text-xs" onClick={() => patch(o.id, { status: 'Preparing' }, 'Marked as preparing')}>Start preparing</button>}
                {o.status === 'Preparing' && sh.method === 'seller' && <button className="btn-primary px-3 py-1.5 text-xs" onClick={() => patch(o.id, { status: 'Ready' }, 'Ready for your delivery run')}>Mark ready</button>}
                {o.status === 'Preparing' && sh.method === 'courier' && <button className="btn-sun px-3 py-1.5 text-xs" onClick={() => setBooking(o)}><Truck size={14} /> Book courier</button>}
                {o.status === 'Preparing' && sh.method === 'pickup' && <button className="btn-primary px-3 py-1.5 text-xs" onClick={() => patch(o.id, { status: 'Ready for pickup' }, 'Customer notified: ready for pickup')}><Store size={14} /> Ready for pickup</button>}
                {o.status === 'Ready' && <button className="btn-primary px-3 py-1.5 text-xs" onClick={() => patch(o.id, { status: 'Out for delivery' }, 'Customer notified: out for delivery')}><Bike size={14} /> Out for delivery</button>}
                {o.status === 'Out for delivery' && <>
                  <button className="btn-danger px-3 py-1.5 text-xs" onClick={() => patch(o.id, { status: 'Failed delivery' }, 'Failed delivery recorded', 'error')}>Failed</button>
                  <button className="btn-sun px-3 py-1.5 text-xs" onClick={() => setProof(o)}><Check size={14} /> Confirm delivered</button>
                </>}
                {o.status === 'Failed delivery' && sh.method === 'seller' && <button className="btn-outline px-3 py-1.5 text-xs" onClick={() => patch(o.id, { status: 'Out for delivery' }, 'Reattempt started')}>Reattempt delivery</button>}
                {['Handed to courier', 'In transit'].includes(o.status) && <button className="btn-outline px-3 py-1.5 text-xs" onClick={() => patch(o.id, { status: o.status === 'Handed to courier' ? 'In transit' : 'Delivered' }, `Courier update: ${o.status === 'Handed to courier' ? 'in transit' : 'delivered'}`)}><RefreshCw size={14} /> Sync courier status</button>}
                {o.status === 'Ready for pickup' && <button className="btn-sun px-3 py-1.5 text-xs" onClick={() => setHandover(o)}><KeyRound size={14} /> Verify & hand over</button>}
              </div>
            </div>
          )
        })}
      </div>

      <Modal open={!!booking} onClose={() => setBooking(null)} title={`Book courier · ${booking?.id}`}>
        {booking && (
          <form className="space-y-4" onSubmit={(e) => {
            e.preventDefault()
            const f = new FormData(e.target)
            const partnerId = f.get('partner')
            const tracking = f.get('tracking') || makeTracking(partnerId)
            patch(booking.id, { status: 'Handed to courier', shipping: { partnerId, tracking } }, `Courier booked · tracking ${tracking} sent to customer`)
            setBooking(null)
          }}>
            <div className="rounded-xl bg-slate-50 p-3 text-sm">Customer chose <b>{courierById(booking.shipping.partnerId).name}</b> at checkout ({money(booking.shipping.fee)}). You can switch to another courier you work with.</div>
            <div><label className="label">Courier</label>
              <select name="partner" defaultValue={booking.shipping.partnerId} className="input">{[...new Set([booking.shipping.partnerId, ...cfg.courier.partners])].map((id) => <option key={id} value={id}>{courierById(id).name}</option>)}</select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div><label className="label">Pickup from</label><select className="input">{cfg.pickupLocations.map((l) => <option key={l.id}>{l.label}</option>)}</select></div>
              <div><label className="label">Pickup date</label><input type="date" defaultValue="2026-12-20" className="input" /></div>
              <div><label className="label">Parcel weight (kg)</label><input type="number" step="0.1" defaultValue="1.2" className="input" /></div>
            </div>
            <div><label className="label">Tracking number</label><input name="tracking" className="input font-mono" placeholder="Leave blank to generate from courier booking" /></div>
            <button className="btn-primary w-full">Confirm booking & print label</button>
          </form>
        )}
      </Modal>
      <Modal open={!!proof} onClose={() => setProof(null)} title={`Proof of delivery · ${proof?.id}`}>
        {proof && (
          <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); patch(proof.id, { status: 'Delivered' }, 'Delivery confirmed · proof saved'); setProof(null) }}>
            <div><label className="label">Received by</label><input required className="input" defaultValue={proof.customer} /></div>
            <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-dashed border-slate-300 p-5 text-sm text-slate-500 hover:border-brand-300"><Camera size={18} /> Photo of parcel / signature<input type="file" accept="image/*" className="hidden" /></label>
            <button className="btn-primary w-full">Confirm delivered</button>
          </form>
        )}
      </Modal>
      <Modal open={!!handover} onClose={() => setHandover(null)} title={`Customer pickup · ${handover?.id}`}>
        {handover && (
          <form className="space-y-4" onSubmit={(e) => {
            e.preventDefault()
            if (new FormData(e.target).get('code') !== handover.shipping.pickupCode) return toast('Pickup code does not match', 'error')
            patch(handover.id, { status: 'Collected' }, 'Order collected by customer'); setHandover(null)
          }}>
            <div><label className="label">Customer's 4-digit pickup code</label><input name="code" required maxLength={4} className="input text-center text-lg tracking-[0.6em]" placeholder={`demo: ${handover.shipping.pickupCode}`} /></div>
            <button className="btn-primary w-full">Confirm handover</button>
          </form>
        )}
      </Modal>
      <Modal open={!!view} onClose={() => setView(null)} title={`Suborder ${view?.id}`}>
        {view && (
          <div className="space-y-4 text-sm">
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl bg-slate-50 p-3"><div className="text-xs text-slate-500">Customer</div><div className="font-semibold">{view.customer}</div><div className="text-xs">{view.gift ? 'Bought this as a gift' : `${view.town}, ${view.district}`}</div></div>
              <div className="rounded-xl bg-slate-50 p-3"><div className="text-xs text-slate-500">Payment · Delivery</div><div className="font-semibold">{pay[view.payment]}</div><ShippingBadge shipping={view.shipping} /></div>
            </div>
            {view.address && <div className="rounded-xl bg-slate-50 p-3"><div className="text-xs text-slate-500">Send to</div><div className="font-semibold">{view.address.name} · {view.address.phone}</div><div className="text-xs">{view.address.line}, {view.address.town}, {view.address.district}</div></div>}
            <GiftNote gift={view.gift} seller />
            <div className="rounded-xl border border-slate-100 p-3">
              <div className="flex justify-between"><span>Order value</span><b>{money(view.total)}</b></div>
              <div className="flex justify-between text-rose-600"><span>Platform commission ({b2cRate(view.total)}%)</span><span>− {money(b2cCommission(view.total))}</span></div>
              {view.shipping.method === 'seller' && <div className="flex justify-between text-brand-700"><span>Delivery charge (kept by you)</span><span>+ {money(view.shipping.fee)}</span></div>}
              {view.shipping.method === 'courier' && <div className="flex justify-between text-slate-500"><span>Delivery charge (paid to courier)</span><span>{money(view.shipping.fee)}</span></div>}
              <div className="mt-1 flex justify-between border-t border-slate-100 pt-1 font-bold text-brand-700"><span>Your earnings</span><span>{money(view.total - b2cCommission(view.total) + (view.shipping.method === 'seller' ? view.shipping.fee : 0))}</span></div>
              {view.payment !== 'bank' && <p className="mt-1 text-xs text-slate-500">{PAYMENT_FEE_NOTE}</p>}
            </div>
            <button className="btn-outline w-full" onClick={() => toast('Packing slip printed (demo)')}>{view.gift?.hidePrice ? 'Print packing slip without prices' : 'Print packing slip'}</button>
          </div>
        )}
      </Modal>
    </div>
  )
}

export function SellerDelivery() {
  const { deliveryConfigs, updateDeliveryConfig, toast } = useApp()
  const [cfg, setCfg] = useState(deliveryConfigs.s1)
  const [newArea, setNewArea] = useState({ district: 'Galle', fee: 400, eta: '1–2 days' })
  const [loc, setLoc] = useState(null)
  const set = (p) => setCfg((c) => ({ ...c, ...p }))
  const sd = cfg.sellerDelivery
  const save = () => { updateDeliveryConfig('s1', cfg); toast('Delivery settings saved — checkout now uses them') }
  const covered = sd.areas.map((a) => a.district)

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-sun-50 p-5 ring-1 ring-sun-200">
        <div>
          <div className="font-bold text-slate-800">How do you want to get orders to customers?</div>
          <div className="text-sm text-slate-600">Offer any combination. Customers see only the options available for their district, with your charges.</div>
        </div>
        <button className="btn-primary" onClick={save}><Check size={16} /> Save settings</button>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {[
          ['sellerDelivery', '🛵', 'I deliver myself', 'Use your own bike, three-wheeler or van within the areas you choose.', sd.enabled, (v) => set({ sellerDelivery: { ...sd, enabled: v } })],
          ['courier', '🚚', 'Third-party courier', 'Hand parcels to a courier partner for areas you can\'t reach.', cfg.courier.enabled, (v) => set({ courier: { ...cfg.courier, enabled: v } })],
          ['selfPickup', '🏪', 'Customer self-pickup', 'Customers collect from your pickup location — free, no delivery cost.', cfg.selfPickup, (v) => set({ selfPickup: v })],
        ].map(([k, icon, title, text, on, change]) => (
          <div key={k} className={`card p-5 transition ${on ? 'ring-2 ring-brand-400' : 'opacity-80'}`}>
            <div className="flex items-start justify-between"><span className="text-3xl">{icon}</span><Toggle checked={on} onChange={change} /></div>
            <div className="mt-3 font-bold">{title}</div>
            <div className="text-sm text-slate-500">{text}</div>
          </div>
        ))}
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <Panel title="📍 Pickup locations" action={<button className="btn-outline px-3 py-1.5 text-xs" onClick={() => setLoc({ id: `pl${Date.now()}`, label: '', address: '', town: '', district: SELLER.district, hours: 'Mon–Sat · 9 am – 5 pm' })}><Plus size={14} /> Add location</button>}>
          <div className="divide-y divide-slate-100">
            {cfg.pickupLocations.map((l, i) => (
              <div key={l.id} className="flex items-start gap-3 px-5 py-4">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-700"><MapPin size={18} /></span>
                <div className="flex-1 text-sm">
                  <div className="font-semibold">{l.label} {i === 0 && <span className="chip ml-1 bg-sun-100 text-sun-600">Primary · courier pickup</span>}</div>
                  <div className="text-slate-500">{l.address}, {l.town}, {l.district}</div>
                  <div className="text-xs text-slate-400">{l.hours}</div>
                </div>
                <button className="btn-ghost p-1.5" onClick={() => setLoc(l)}><Pencil size={14} /></button>
                {cfg.pickupLocations.length > 1 && <button className="btn-ghost p-1.5 hover:text-rose-600" onClick={() => set({ pickupLocations: cfg.pickupLocations.filter((x) => x.id !== l.id) })}><Trash2 size={14} /></button>}
              </div>
            ))}
          </div>
          <div className="border-t border-slate-100 px-5 py-3 text-xs text-slate-500">Used for customer self-pickup and courier collections. Preparation time: <select className="ml-1 rounded border border-slate-200 px-1" value={cfg.handlingDays} onChange={(e) => set({ handlingDays: +e.target.value })}>{[0, 1, 2, 3, 5].map((d) => <option key={d} value={d}>{d === 0 ? 'same day' : `${d} day(s)`}</option>)}</select></div>
        </Panel>

        <Panel title="🛵 My delivery coverage & charges" action={<span className={`chip ${sd.enabled ? 'bg-brand-50 text-brand-700' : 'bg-slate-100 text-slate-500'}`}>{sd.enabled ? 'Enabled' : 'Off'}</span>}>
          <div className={sd.enabled ? '' : 'pointer-events-none opacity-50'}>
            <table className="w-full">
              <thead className="bg-slate-50"><tr><th className="table-th">District</th><th className="table-th">Charge</th><th className="table-th">Delivery time</th><th className="table-th"></th></tr></thead>
              <tbody className="divide-y divide-slate-100">
                {sd.areas.map((a, i) => (
                  <tr key={a.district}>
                    <td className="table-td font-semibold">{a.district}</td>
                    <td className="table-td"><input type="number" className="input w-24 py-1.5" value={a.fee} onChange={(e) => set({ sellerDelivery: { ...sd, areas: sd.areas.map((x, j) => (j === i ? { ...x, fee: +e.target.value } : x)) } })} /></td>
                    <td className="table-td"><input className="input w-36 py-1.5" value={a.eta} onChange={(e) => set({ sellerDelivery: { ...sd, areas: sd.areas.map((x, j) => (j === i ? { ...x, eta: e.target.value } : x)) } })} /></td>
                    <td className="table-td text-right"><button className="btn-ghost p-1.5 hover:text-rose-600" onClick={() => set({ sellerDelivery: { ...sd, areas: sd.areas.filter((_, j) => j !== i) } })}><Trash2 size={14} /></button></td>
                  </tr>
                ))}
                <tr className="bg-brand-50/40">
                  <td className="table-td"><select className="input py-1.5" value={newArea.district} onChange={(e) => setNewArea({ ...newArea, district: e.target.value })}>{districtsOf().filter((d) => !covered.includes(d)).map((d) => <option key={d}>{d}</option>)}</select></td>
                  <td className="table-td"><input type="number" className="input w-24 py-1.5" value={newArea.fee} onChange={(e) => setNewArea({ ...newArea, fee: +e.target.value })} /></td>
                  <td className="table-td"><input className="input w-36 py-1.5" value={newArea.eta} onChange={(e) => setNewArea({ ...newArea, eta: e.target.value })} /></td>
                  <td className="table-td text-right"><button className="btn-primary px-3 py-1.5 text-xs" onClick={() => { if (!covered.includes(newArea.district)) set({ sellerDelivery: { ...sd, areas: [...sd.areas, newArea] } }); setNewArea({ ...newArea, district: districtsOf().find((d) => !covered.includes(d) && d !== newArea.district) }) }}><Plus size={14} /></button></td>
                </tr>
              </tbody>
            </table>
            <div className="flex items-center gap-2 border-t border-slate-100 px-5 py-3 text-sm">
              Free seller delivery for orders over Rs.
              <input type="number" className="input w-28 py-1.5" value={sd.freeOver ?? ''} placeholder="never" onChange={(e) => set({ sellerDelivery: { ...sd, freeOver: e.target.value ? +e.target.value : null } })} />
            </div>
          </div>
        </Panel>
      </div>

      <Panel title="🚚 Courier partners I use" action={<span className="text-xs text-slate-500">Rates are set by each courier · charged to the customer at checkout</span>}>
        <div className={`grid gap-4 p-5 md:grid-cols-3 ${cfg.courier.enabled ? '' : 'pointer-events-none opacity-50'}`}>
          {courierPartners.map((c) => {
            const on = cfg.courier.partners.includes(c.id)
            return (
              <div key={c.id} className={`rounded-2xl border-2 p-4 transition ${on ? 'border-brand-500 bg-brand-50/50' : 'border-slate-200'}`}>
                <div className="flex items-start justify-between"><span className="text-3xl">{c.logo}</span><Toggle checked={on} onChange={(v) => set({ courier: { ...cfg.courier, partners: v ? [...cfg.courier.partners, c.id] : cfg.courier.partners.filter((x) => x !== c.id) } })} /></div>
                <div className="mt-2 font-bold">{c.name}</div>
                <div className="text-xs text-slate-500">{c.coverage} · {c.perishable ? 'Perishables OK' : 'No perishables'}</div>
                <div className="mt-3 grid grid-cols-3 gap-1 text-center text-xs">
                  {Object.entries(c.rates).map(([z, r]) => <div key={z} className="rounded-lg bg-white p-1.5 ring-1 ring-slate-100"><div className="text-slate-400">{zoneLabel[z]}</div><div className="font-bold">{r == null ? '—' : money(r)}</div></div>)}
                </div>
              </div>
            )
          })}
        </div>
      </Panel>

      <Panel title="👀 Customer preview — what buyers see at checkout">
        <div className="grid gap-3 p-5 sm:grid-cols-2 lg:grid-cols-4">
          {['Ratnapura', 'Kegalle', 'Colombo', 'Badulla'].map((d) => {
            const opts = deliveryOptions(cfg, SELLER.district, d, 2500)
            return (
              <div key={d} className="rounded-xl bg-slate-50 p-3 text-sm">
                <div className="mb-2 flex items-center gap-1 font-semibold"><MapPin size={14} className="text-brand-600" /> Customer in {d}</div>
                {opts.length ? opts.map((o) => <div key={o.key} className="flex justify-between text-xs"><span>{methodMeta[o.method].icon} {o.method === 'courier' ? courierById(o.partnerId).short : o.method === 'pickup' ? `Pickup · ${o.location.town}` : 'You deliver'}</span><b>{o.fee ? money(o.fee) : 'Free'}</b></div>) : <div className="text-xs text-rose-600">Not available — can't order</div>}
              </div>
            )
          })}
        </div>
      </Panel>

      <Modal open={!!loc} onClose={() => setLoc(null)} title="Pickup location">
        {loc && (
          <form className="grid gap-3 sm:grid-cols-2" onSubmit={(e) => {
            e.preventDefault()
            const f = Object.fromEntries(new FormData(e.target))
            const next = { ...loc, ...f }
            set({ pickupLocations: cfg.pickupLocations.some((x) => x.id === loc.id) ? cfg.pickupLocations.map((x) => (x.id === loc.id ? next : x)) : [...cfg.pickupLocations, next] })
            setLoc(null)
          }}>
            <div className="sm:col-span-2"><label className="label">Name</label><input name="label" required defaultValue={loc.label} className="input" placeholder="e.g. Home workshop" /></div>
            <div className="sm:col-span-2"><label className="label">Address</label><input name="address" required defaultValue={loc.address} className="input" /></div>
            <div><label className="label">Town / village</label><input name="town" required defaultValue={loc.town} className="input" /></div>
            <div><label className="label">District</label><select name="district" defaultValue={loc.district} className="input">{districtsOf().map((d) => <option key={d}>{d}</option>)}</select></div>
            <div className="sm:col-span-2"><label className="label">Opening hours</label><input name="hours" defaultValue={loc.hours} className="input" /></div>
            <button className="btn-primary sm:col-span-2">Save location</button>
          </form>
        )}
      </Modal>
    </div>
  )
}

export function SellerStorefront() {
  const { reviewsOfStore } = useReviews()
  const { toast } = useApp()
  const [active, setActive] = useState(true)
  const [form, setForm] = useState({ name: SELLER.name, desc: { en: SELLER.story, si: SELLER.i18n?.si?.story ?? '', ta: SELLER.i18n?.ta?.story ?? '' }, hours: SELLER.hours })
  const [descLang, setDescLang] = useState('en')
  const link = storeLink(SELLER)
  return (
    <div className="grid gap-6 xl:grid-cols-[1fr_380px]">
      <div className="card p-6">
        <h3 className="text-lg font-bold">Storefront profile</h3>
        <div className="mt-5 grid gap-4">
          <div>
            <label className="label">Cover image</label>
            <label className={`relative flex h-36 cursor-pointer items-center justify-center overflow-hidden rounded-2xl bg-gradient-to-r ${SELLER.cover}`}>
              <div className="leaf-pattern absolute inset-0" /><span className="relative btn bg-white/90 text-slate-700"><Upload size={15} /> Change cover</span><input type="file" className="hidden" />
            </label>
          </div>
          <div className="flex items-center gap-4">
            <div className="grid h-20 w-20 place-items-center rounded-2xl bg-sun-50 text-4xl ring-1 ring-slate-200">{SELLER.emoji}</div>
            <label className="btn-outline cursor-pointer"><Upload size={15} /> Upload logo<input type="file" className="hidden" /></label>
          </div>
          <div><label className="label">Store name</label><input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
          <div>
            <label className="label">Store description</label>
            <LangTabs value={descLang} onChange={setDescLang} filled={Object.fromEntries(FORM_LANGS.map(([l]) => [l, !!form.desc[l].trim()]))} />
            <textarea rows={4} className="input" lang={descLang} placeholder={{ en: 'Tell customers your story', si: 'ඔබේ කතාව පාරිභෝගිකයින්ට කියන්න', ta: 'உங்கள் கதையை வாடிக்கையாளர்களிடம் சொல்லுங்கள்' }[descLang]} value={form.desc[descLang]} onChange={(e) => setForm({ ...form, desc: { ...form.desc, [descLang]: e.target.value } })} />
          </div>
          <div><label className="label">Operating hours</label>
            <div className="grid grid-cols-7 gap-1.5">{['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => <button key={i} type="button" className={`rounded-lg py-2 text-xs font-bold ${i < 6 ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-400'}`}>{d}</button>)}</div>
            <div className="mt-2 grid grid-cols-2 gap-2"><input type="time" defaultValue="08:00" className="input" /><input type="time" defaultValue="18:00" className="input" /></div>
          </div>
          <div><label className="label">Location</label><input className="input" disabled value={`${SELLER.town}, ${SELLER.district}, ${SELLER.province} Province`} /></div>
          <button className="btn-primary w-fit" onClick={() => toast('Storefront updated')}>Save changes</button>
        </div>
      </div>
      <div className="space-y-6">
        <div className="card p-6">
          <h3 className="font-bold">Store status</h3>
          <div className="mt-4 flex items-center justify-between rounded-xl bg-slate-50 p-4">
            <div><div className="font-semibold">{active ? 'Open for orders' : 'Temporarily closed'}</div><div className="text-xs text-slate-500">{active ? 'Customers can buy your products' : 'Your store shows "On holiday"'}</div></div>
            <Toggle checked={active} onChange={(v) => { setActive(v); toast(v ? 'Store activated' : 'Store temporarily deactivated') }} />
          </div>
        </div>
        <MyStoreQr seller={SELLER} />
        <MyVerification id={SELLER.id} />
        <div className="card p-6">
          <h3 className="font-bold">Share your storefront</h3>
          <div className="mt-3 flex items-center gap-2 rounded-xl bg-brand-50 p-3 text-sm text-brand-800"><span className="flex-1 truncate">{link}</span><button onClick={() => { navigator.clipboard?.writeText(link); toast('Link copied') }}><Copy size={16} /></button></div>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <button className="btn-outline text-xs" onClick={() => toast('Opening WhatsApp share (demo)')}>Share on WhatsApp</button>
            <button className="btn-outline text-xs" onClick={() => toast('Opening Facebook share (demo)')}>Share on Facebook</button>
          </div>
          <Link to={`/stores/${SELLER.slug}`} className="btn-ghost mt-2 w-full text-xs"><ExternalLink size={14} /> View public storefront</Link>
        </div>
        <div className="card p-6">
          <h3 className="font-bold">Customer reviews</h3>
          <p className="mt-1 text-xs text-slate-500"><StoreRating /></p>
          <div className="max-h-[36rem] divide-y divide-slate-100 overflow-y-auto">
            {reviewsOfStore(SELLER.id).map((r) => <CustomerReview key={r.id} r={r} showProduct sellerView className="py-4" />)}
          </div>
        </div>
      </div>
    </div>
  )
}

export function SellerSettlements() {
  const { toast } = useApp()
  const [payouts, setPayouts, loaded] = usePersistent('gh.settlements', settlementRequests)
  const mine = payouts.filter((s) => s.seller === SELLER.name)
  const total = (list) => list.reduce((a, x) => a + x.amount, 0)
  const paid = mine.filter((s) => s.status === 'Paid')
  const open = mine.find((s) => ['Requested', 'Processing'].includes(s.status))
  // Requested and paid money leaves the available balance, so it can never be requested twice. A rejected payout returns to it.
  const available = total(sellerStatement.filter((x) => x.status !== 'Pending')) - total(mine.filter((s) => s.status !== 'Rejected'))
  const lines = [...paid.map((s) => ({ id: s.id, date: s.paidOn, ref: s.id, type: 'Payout', amount: -s.amount, status: 'Paid' })), ...sellerStatement]
  const request = () => {
    const id = `SET-${String(Math.max(...payouts.map((s) => Number(s.id.slice(4)))) + 1).padStart(4, '0')}`
    setPayouts((l) => [{ id, seller: SELLER.name, amount: available, bank: 'BOC · 0081234567', requested: today(), status: 'Requested' }, ...l])
    toast(`Payout request ${id} sent`)
  }
  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-3">
        <div className="card bg-gradient-to-br from-brand-600 to-brand-800 p-6 text-white">
          <div className="text-sm text-brand-100">Available balance</div>
          <div className="mt-1 text-3xl font-extrabold">{money(available)}</div>
          <button disabled={!loaded || !!open || available < MIN_PAYOUT} onClick={request} className="btn-sun mt-4">{open ? 'Payout requested' : 'Request payout'}</button>
          {!open && available < MIN_PAYOUT && <div className="mt-2 text-xs text-brand-100">You can request a payout from {money(MIN_PAYOUT)}.</div>}
          <div className="mt-2 text-xs text-brand-200">To BOC · ****4567 · paid within 3 working days after you ask</div>
        </div>
        <StatCard icon={Clock} label="Pending (in delivery / return window)" value={money(total(sellerStatement.filter((x) => x.status === 'Pending')))} tone="sun" hint="Released when the return period ends" />
        <StatCard icon={Wallet} label="Total paid out (2026)" value={money(486200 + total(paid))} tone="sky" />
      </div>
      {mine.length > 0 && (
        <Panel title="My payouts">
          <div className="divide-y divide-slate-100">
            {mine.map((s) => (
              <div key={s.id} className="flex flex-wrap items-start justify-between gap-3 px-5 py-4 text-sm">
                <div><b>{s.id}</b> · {money(s.amount)}<div className="text-xs text-slate-500">Requested {fmtDate(s.requested)}{s.paidOn && ` · Paid ${fmtDate(s.paidOn)} · Bank ref: ${s.bankRef}`}</div>
                  {s.reason && <div className="mt-1 text-xs text-rose-600"><b>Why it was rejected:</b> {s.reason}<div className="text-slate-500">The money is back in your available balance.</div></div>}</div>
                <StatusChip status={s.status} />
              </div>
            ))}
          </div>
        </Panel>
      )}
      <div className="card p-6">
        <h3 className="font-bold">How your earnings are calculated</h3>
        <div className="mt-4 grid items-center gap-3 text-center text-sm md:grid-cols-[1fr_auto_1fr_auto_1fr_auto_1fr_auto_1fr]">
          {[['Product sale', 'Rs. 1,000', 'bg-slate-50'], ['+'], ['Delivery charge', 'Rs. 200', 'bg-slate-50'], ['−'], ['Commission (8% of the sale)', 'Rs. 80', 'bg-rose-50 text-rose-700'], ['−'], ['Payment company fee', money(1200 * SAMPLE_FEE_RATE / 100), 'bg-rose-50 text-rose-700'], ['='], ['Your earnings', money(1120 - 1200 * SAMPLE_FEE_RATE / 100), 'bg-brand-50 text-brand-800']].map((x, i) => x.length === 1 ? <div key={i} className="text-2xl font-bold text-slate-300">{x[0]}</div> : <div key={i} className={`rounded-xl p-4 ${x[2]}`}><div className="text-xs opacity-70">{x[0]}</div><div className="text-lg font-extrabold">{x[1]}</div></div>)}
        </div>
        <p className="mt-4 text-xs text-slate-500">Retail (B2C) orders: {B2C.rate}% up to {money(B2C.limit)}, and {B2C.highRate}% on orders above that. Wholesale (B2B) orders on the Business plan: 0%. The payment company charges its fee on card and LankaQR orders, not bank transfers. {SAMPLE_FEE_RATE}% is a sample rate. Refunds are taken off too.</p>
      </div>
      <Panel title="Transaction statement" action={<button className="btn-outline px-3 py-1.5 text-xs" onClick={() => toast('Statement exported (demo)')}>Export CSV</button>}>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-slate-50"><tr><th className="table-th">Date</th><th className="table-th">Reference</th><th className="table-th">Type</th><th className="table-th text-right">Amount</th><th className="table-th">Status</th></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {lines.map((t) => (
                <tr key={t.id}>
                  <td className="table-td">{fmtDate(t.date)}</td><td className="table-td font-semibold">{t.ref}</td><td className="table-td">{t.type}</td>
                  <td className={`table-td text-right font-bold ${t.amount < 0 ? 'text-rose-600' : 'text-brand-700'}`}>{money(t.amount)}</td>
                  <td className="table-td"><span className={`chip ${t.status === 'Available' ? 'bg-brand-50 text-brand-700' : t.status === 'Paid' ? 'bg-slate-100 text-slate-600' : 'bg-sun-100 text-sun-600'}`}>{t.status}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>
    </div>
  )
}

'use client'
// FR-17 — Business-to-Business communication & wholesale inquiries (seller portal + admin moderation)
import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate } from '@/lib/router'
import {
  Search, BadgeCheck, MessageSquare, Lock, MapPin, Clock, Package, Paperclip, Send, FileText, Image as ImageIcon, ShoppingBag, ClipboardList,
  Receipt, Flag, Ban, Pin, Archive, ArchiveRestore, ChevronLeft, Check, X, Plus, Trash2, Crown, Factory, Building2, ShieldAlert, Eye, Undo2, Star, MessageCircleReply,
} from 'lucide-react'
import { useApp, money, fmtDate } from '@/context/AppContext'
import { useB2B, quoteTotal } from '@/context/B2BContext'
import {
  ME, businesses, businessById, businessBySlug, offerName, offerUnit, tierPrice, planById, B2C, b2cCommission, WO_STEPS, reviewCriteria,
  reportReasons, paymentTermOptions, deliveryTermOptions,
} from '@/data/b2b'
import { byFairScore, categories, categoryById, districtsOf, productsBySeller, productById, productPath, effectivePrice } from '@/data/catalog'
import { Modal, StatusChip, StatCard, EmptyState, Thumb, Toggle, Stars } from '@/components/ui'
import { ReportReviewModal, StarInput, STAR_WORDS } from '@/components/reviews'
import { VerificationInfo, VerifiedTick } from '@/components/verification'
import { OffersTable } from '@/components/offers'
import { PlanCards, PlanComparison } from '@/components/plans'

const fmtTime = (iso) => new Date(iso).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
const fmtSize = (b) => (b > 1e6 ? `${(b / 1e6).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1000))} KB`)
const orderTotal = (o) => o.items.reduce((a, i) => a + i.qty * i.unitPrice, 0) + (o.deliveryFee || 0)

const Panel = ({ title, action, children, className = '' }) => (
  <div className={`card ${className}`}>
    {title && <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-4"><h3 className="font-bold text-slate-800">{title}</h3>{action}</div>}
    {children}
  </div>
)

export function BizAvatar({ biz, size = 'h-11 w-11 text-xl' }) {
  return <span className={`grid shrink-0 place-items-center rounded-xl bg-gradient-to-br from-sun-100 to-brand-50 ring-1 ring-slate-200 ${size}`}>{biz?.emoji ?? '🏢'}</span>
}

export function PlanBadge({ id }) {
  const { subOf } = useB2B()
  const s = subOf(id)
  if (!s) return null
  const active = s.status === 'active'
  return (
    <span className={`chip gap-1 ${s.plan === 'business' && active ? 'bg-brand-600 text-white' : s.plan === 'business' ? 'bg-rose-50 text-rose-600' : 'bg-slate-100 text-slate-500'}`}>
      {s.plan === 'business' && <Crown size={11} />}{planById(s.plan).name}{!active && ' · expired'}
    </span>
  )
}

/** Shown instead of B2B features when the logged-in business can't use them. */
export function UpgradeGate({ compact = false }) {
  const { mySub } = useB2B()
  const expired = mySub.plan === 'business' && mySub.status !== 'active'
  return (
    <div className={`card flex flex-col items-center text-center ${compact ? 'p-6' : 'p-10'}`}>
      <span className="grid h-14 w-14 place-items-center rounded-2xl bg-sun-100 text-sun-600"><Lock /></span>
      <h2 className="mt-4 text-xl font-extrabold text-slate-900">{expired ? 'Your Business subscription has expired' : 'B2B network is a Business plan feature'}</h2>
      <p className="mt-2 max-w-lg text-sm text-slate-500">
        {expired
          ? 'Renew to search businesses and send new messages. Your conversation history stays available, and previously confirmed wholesale orders continue as normal.'
          : 'Connect with other Business members for wholesale inquiries, quotations and supply deals — with 0% commission on B2B orders.'}
      </p>
      <Link to="/seller/subscription" className="btn-primary mt-5"><Crown size={16} /> {expired ? 'Renew Business plan' : 'Upgrade to Business'}</Link>
    </div>
  )
}

// ================= Reviews & ratings =================
function RatingInline({ id, role, className = '' }) {
  const { ratingOf } = useB2B()
  const r = ratingOf(id, role)
  if (!r.count) return <span className={`text-xs text-slate-400 ${className}`}>No reviews yet</span>
  return <span className={`inline-flex items-center gap-1 text-xs ${className}`}><Star size={13} className="fill-sun-400 text-sun-400" /><b className="text-slate-800">{r.avg.toFixed(1)}</b><span className="text-slate-400">({r.count} review{r.count > 1 ? 's' : ''})</span></span>
}

function ReviewCard({ r, onReport, onReply }) {
  const by = businessById(r.by)
  const crit = reviewCriteria[r.role]
  const [replying, setReplying] = useState(false)
  const [reply, setReply] = useState('')
  return (
    <div className="py-4">
      <div className="flex flex-wrap items-start gap-3">
        <BizAvatar biz={by} size="h-9 w-9 text-base" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2"><span className="font-semibold text-slate-800">{by?.name}</span><span className="text-xs text-slate-400">{by?.type}</span><span className="chip gap-1 bg-brand-50 text-brand-700"><BadgeCheck size={11} /> Verified order {r.orderId}</span></div>
          <div className="mt-0.5 flex flex-wrap items-center gap-2"><Stars value={r.rating} size={13} /><span className="text-xs text-slate-400">{fmtDate(r.at)} · {r.items}</span></div>
        </div>
        {onReport && <button className="btn-ghost px-2 py-1 text-xs text-slate-400" onClick={() => onReport(r)}><Flag size={12} /> Report</button>}
      </div>
      <p className="mt-2 text-sm text-slate-700">{r.text}</p>
      <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-slate-500">{crit.map(([k, l]) => r.scores?.[k] && <span key={k}>{l} <b className="text-slate-700">{r.scores[k]}/5</b></span>)}</div>
      {r.reply && <div className="mt-3 rounded-xl bg-slate-50 p-3 text-sm"><div className="text-xs font-semibold text-slate-600">Reply from {businessById(r.about)?.name} · {fmtDate(r.reply.at)}</div><p className="mt-1 text-slate-600">{r.reply.text}</p></div>}
      {onReply && !r.reply && (replying ? (
        <form className="mt-3 flex gap-2" onSubmit={(e) => { e.preventDefault(); if (reply.trim()) { onReply(r, reply.trim()); setReplying(false) } }}>
          <input autoFocus className="input py-2 text-sm" placeholder="Write a public reply…" value={reply} onChange={(e) => setReply(e.target.value)} />
          <button className="btn-primary px-3 py-2 text-sm">Post</button><button type="button" className="btn-ghost px-3 py-2 text-sm" onClick={() => setReplying(false)}>Cancel</button>
        </form>
      ) : <button className="btn-ghost mt-2 px-2 py-1 text-xs" onClick={() => setReplying(true)}><MessageCircleReply size={13} /> Reply publicly</button>)}
    </div>
  )
}

function ReviewsPanel({ biz, mine = false }) {
  const { reviewsOf, ratingOf, replyReview, reportReview } = useB2B()
  const both = ['supplier', 'buyer'].filter((r) => reviewsOf(biz.id, r).length)
  const [role, setRole] = useState(both[0] ?? 'supplier')
  const [sort, setSort] = useState('new')
  const [stars, setStars] = useState(0)
  const [reporting, setReporting] = useState(null)
  const sum = ratingOf(biz.id, role)
  const list = reviewsOf(biz.id, role).filter((r) => !stars || r.rating === stars)
    .sort((a, b) => (sort === 'high' ? b.rating - a.rating : sort === 'low' ? a.rating - b.rating : b.at.localeCompare(a.at)))
  return (
    <Panel title={mine ? 'Reviews about your business' : 'Ratings & reviews'} action={both.length > 1 && <div className="flex gap-1">{both.map((r) => <button key={r} onClick={() => { setRole(r); setStars(0) }} className={`chip ${role === r ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-600'}`}>As {r} ({reviewsOf(biz.id, r).length})</button>)}</div>}>
      {sum.count === 0 ? (
        <div className="p-6 text-center text-sm text-slate-500"><Star className="mx-auto mb-2 text-slate-300" />No reviews yet. Reviews can only be written by businesses that completed a wholesale order with {mine ? 'you' : biz.name}.</div>
      ) : (
        <div className="grid gap-6 p-5 lg:grid-cols-[280px_1fr]">
          <div className="space-y-4">
            <div className="flex items-center gap-3"><span className="text-5xl font-extrabold text-slate-900">{sum.avg.toFixed(1)}</span><div><Stars value={sum.avg} size={16} /><div className="mt-0.5 text-xs text-slate-500">{sum.count} verified review{sum.count > 1 ? 's' : ''}</div></div></div>
            <div className="space-y-1">
              {sum.dist.map(([n, c]) => (
                <button key={n} onClick={() => setStars(stars === n ? 0 : n)} className={`flex w-full items-center gap-2 rounded-md px-1 text-xs ${stars === n ? 'bg-sun-50' : 'hover:bg-slate-50'}`} aria-label={`Show ${n}-star reviews`}>
                  <span className="w-6 text-slate-600">{n}★</span>
                  <span className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100"><span className="block h-full rounded-full bg-sun-400" style={{ width: `${(c / sum.count) * 100}%` }} /></span>
                  <span className="w-5 text-right text-slate-400">{c}</span>
                </button>
              ))}
            </div>
            <div className="space-y-2 border-t border-slate-100 pt-3">
              {reviewCriteria[role].map(([k, l]) => sum.criteria[k] != null && (
                <div key={k} className="flex items-center justify-between text-xs"><span className="text-slate-600">{l}</span><span className="flex items-center gap-1"><Stars value={sum.criteria[k]} size={11} /><b className="w-6 text-right">{sum.criteria[k].toFixed(1)}</b></span></div>
              ))}
            </div>
            <p className="text-[11px] text-slate-400">Only businesses that completed a delivered wholesale order can leave a review — one per order.</p>
          </div>
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <span className="text-sm text-slate-500">{stars ? `${list.length} × ${stars}-star` : `${list.length} review${list.length === 1 ? '' : 's'}`}{stars > 0 && <button className="ml-2 text-xs font-semibold text-brand-700" onClick={() => setStars(0)}>Clear</button>}</span>
              <select className="input w-auto py-1.5 text-xs" value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort reviews"><option value="new">Newest</option><option value="high">Highest rated</option><option value="low">Lowest rated</option></select>
            </div>
            <div className="divide-y divide-slate-100">{list.map((r) => <ReviewCard key={r.id} r={r} onReport={r.by !== ME ? setReporting : null} onReply={mine ? (rv, t) => replyReview(rv.id, t) : null} />)}</div>
          </div>
        </div>
      )}
      {reporting && <ReportReviewModal review={reporting} onReport={(reason, details) => reportReview(reporting.id, reason, details)} onClose={() => setReporting(null)} />}
    </Panel>
  )
}

function ReviewModal({ order, onClose }) {
  const { addReview } = useB2B()
  const iSupply = order?.supplier === ME
  const role = iSupply ? 'buyer' : 'supplier'
  const partner = order && businessById(iSupply ? order.buyer : order.supplier)
  const [rating, setRating] = useState(0)
  const [scores, setScores] = useState({})
  const [text, setText] = useState('')
  const [err, setErr] = useState('')
  if (!order) return null
  const submit = (e) => {
    e.preventDefault()
    if (!rating) return setErr('Choose an overall star rating.')
    if (reviewCriteria[role].some(([k]) => !scores[k])) return setErr('Rate each item below.')
    if (text.trim().length < 20) return setErr('Write at least 20 characters so other businesses can learn from your experience.')
    if (addReview(order, { rating, scores, text: text.trim() })) onClose()
  }
  return (
    <Modal open onClose={onClose} title={`Review ${partner?.name} as a ${role}`}>
      <form className="space-y-4" onSubmit={submit}>
        <div className="rounded-xl bg-slate-50 p-3 text-xs text-slate-500">Order {order.id} · {order.items.map((i) => `${i.qty.toLocaleString()} × ${i.name}`).join(', ')} · delivered</div>
        <div className="text-center"><StarInput value={rating} onChange={(v) => { setRating(v); setErr('') }} size={32} label="Overall rating" /><div className="h-5 text-sm font-semibold text-sun-600">{STAR_WORDS[rating]}</div></div>
        <div className="space-y-2">{reviewCriteria[role].map(([k, l]) => <div key={k} className="flex items-center justify-between gap-3 text-sm"><span className="text-slate-600">{l}</span><StarInput value={scores[k] ?? 0} onChange={(v) => { setScores((cur) => ({ ...cur, [k]: v })); setErr('') }} size={18} label={l} /></div>)}</div>
        <div><label className="label">Your review</label><textarea rows={4} className="input" placeholder={iSupply ? 'Were requirements clear? Did they pay on time?' : 'How was the quality, packing and delivery? Did it match the quotation?'} value={text} onChange={(e) => { setText(e.target.value); setErr('') }} /><div className="mt-1 text-right text-[11px] text-slate-400">{text.trim().length}/20 min</div></div>
        {err && <p className="text-sm text-rose-600">{err}</p>}
        <p className="text-xs text-slate-500">Your business name and the order number are shown with the review. {partner?.name} can reply publicly.</p>
        <div className="flex justify-end gap-2"><button type="button" className="btn-ghost" onClick={onClose}>Cancel</button><button className="btn-primary"><Star size={15} /> Publish review</button></div>
      </form>
    </Modal>
  )
}

// ================= Directory =================
export function B2BDirectory() {
  const { meEligible, isEligible, blocked, startConversation, offersOf } = useB2B()
  const navigate = useNavigate()
  const [q, setQ] = useState('')
  const [cat, setCat] = useState('')
  const [district, setDistrict] = useState('')
  const [suppliersOnly, setSuppliersOnly] = useState(false)
  const [sort, setSort] = useState('recommended')
  const { ratingOf } = useB2B()
  const [inquiryFor, setInquiryFor] = useState(null)

  const list = useMemo(() => businesses
    .filter((b) => b.id !== ME && isEligible(b.id) && !blocked.includes(b.id))
    .filter((b) => !cat || b.categories.includes(cat))
    .filter((b) => !district || b.district === district)
    .filter((b) => !suppliersOnly || offersOf(b.id).length)
    .filter((b) => {
      if (!q) return true
      const hay = [b.name, b.type, b.town, b.district, b.description, ...offersOf(b.id).map(offerName)].join(' ').toLowerCase()
      return hay.includes(q.toLowerCase())
    })
    .sort((a, b) => (sort === 'rating' ? byFairScore(ratingOf)(a, b) : sort === 'reviews' ? ratingOf(b.id).count - ratingOf(a.id).count : 0)), [q, cat, district, suppliersOnly, sort, isEligible, blocked, ratingOf, offersOf])

  if (!meEligible) return <UpgradeGate />

  const message = (b) => {
    const id = startConversation(b.id, `Business inquiry — ${b.name}`)
    if (id) navigate(`/seller/b2b/messages/${id}`)
  }

  return (
    <div className="space-y-5">
      <div className="card relative overflow-hidden bg-gradient-to-br from-brand-800 to-brand-600 p-6 text-white">
        <div className="leaf-pattern absolute inset-0 opacity-30" />
        <div className="relative flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="chip bg-sun-400 text-brand-950"><Crown size={12} /> Business members only</span>
            <h2 className="mt-3 text-2xl font-extrabold">Find wholesale suppliers & business buyers</h2>
            <p className="mt-1 max-w-xl text-sm text-brand-50/90">Only businesses with an active Business subscription appear here. Chat privately, send wholesale inquiries and agree quotations — 0% platform commission.</p>
          </div>
          <Link to="/seller/b2b/messages" className="btn bg-white text-brand-800 hover:bg-brand-50"><MessageSquare size={16} /> My B2B messages</Link>
        </div>
      </div>

      <div className="card flex flex-wrap items-center gap-3 p-4">
        <div className="relative min-w-56 flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input className="input pl-9" placeholder="Search businesses, products, towns…" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <select className="input w-auto" value={cat} onChange={(e) => setCat(e.target.value)} aria-label="Category">
          <option value="">All categories</option>{categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <select className="input w-auto" value={district} onChange={(e) => setDistrict(e.target.value)} aria-label="District">
          <option value="">All districts</option>{districtsOf().map((d) => <option key={d}>{d}</option>)}
        </select>
        <select className="input w-auto" value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort"><option value="recommended">Recommended</option><option value="rating">Top rated</option><option value="reviews">Most reviewed</option></select>
        <label className="flex items-center gap-2 text-sm font-medium text-slate-600"><input type="checkbox" className="accent-brand-600" checked={suppliersOnly} onChange={(e) => setSuppliersOnly(e.target.checked)} /> Wholesale suppliers only</label>
      </div>

      <p className="text-sm text-slate-500">{list.length} Business member{list.length === 1 ? '' : 's'}</p>
      {list.length === 0 ? <EmptyState emoji="🔎" title="No businesses match" text="Try another category or district." /> : (
        <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
          {list.map((b) => {
            const offers = offersOf(b.id)
            return (
              <div key={b.id} className="card flex flex-col p-5">
                <div className="flex items-start gap-3">
                  <BizAvatar biz={b} />
                  <div className="min-w-0 flex-1">
                    <Link to={`/seller/b2b/${b.slug}`} className="flex items-center gap-1 font-bold text-slate-800 hover:text-brand-700">{b.name}<VerifiedTick id={b.id} size={15} /></Link>
                    <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-slate-500"><span>{b.type}</span><span className="flex items-center gap-0.5"><MapPin size={11} />{b.town}, {b.district}</span></div>
                    <RatingInline id={b.id} className="mt-1" />
                  </div>
                  <PlanBadge id={b.id} />
                </div>
                <p className="mt-3 line-clamp-2 text-sm text-slate-600">{b.description}</p>
                <div className="mt-3 flex flex-wrap gap-1.5">{b.categories.map((c) => <span key={c} className="chip bg-slate-100 text-slate-600">{categoryById(c)?.name}</span>)}</div>
                <div className="mt-3 rounded-xl bg-brand-50/60 p-3 text-xs text-slate-600">
                  {offers.length ? (
                    <><b className="text-brand-800">{offers.length} wholesale offer{offers.length > 1 ? 's' : ''}</b> · from {money(Math.min(...offers.map((o) => o.tiers.at(-1)[1])))} · MOQ from {Math.min(...offers.map((o) => o.moq))}</>
                  ) : <><b className="text-brand-800">Business buyer</b> · looking for {b.categories.map((c) => categoryById(c)?.name.toLowerCase()).join(', ')}</>}
                </div>
                <div className="mt-4 flex gap-2 pt-1">
                  <Link to={`/seller/b2b/${b.slug}`} className="btn-outline flex-1 py-2 text-sm">View profile</Link>
                  {offers.length > 0 && <button className="btn-sun flex-1 py-2 text-sm" onClick={() => setInquiryFor(b)}><ClipboardList size={15} /> Inquiry</button>}
                  <button className="btn-primary px-3 py-2" onClick={() => message(b)} title="Message" aria-label={`Message ${b.name}`}><MessageSquare size={16} /></button>
                </div>
              </div>
            )
          })}
        </div>
      )}
      <InquiryModal supplier={inquiryFor} onClose={() => setInquiryFor(null)} />
    </div>
  )
}

// ================= Business profile =================
export function B2BProfile({ slug }) {
  const { meEligible, isEligible, startConversation, blocked, block, unblock, offersOf } = useB2B()
  const navigate = useNavigate()
  const biz = businessBySlug(slug)
  const [inquiry, setInquiry] = useState(null)
  const [reporting, setReporting] = useState(false)
  if (!meEligible) return <UpgradeGate />
  if (!biz) return <EmptyState title="Business not found" action={<Link to="/seller/b2b" className="btn-primary">Back to directory</Link>} />
  const mine = biz.id === ME // preview of my own profile
  const eligible = isEligible(biz.id)
  const offers = offersOf(biz.id)
  const retail = biz.seller ? productsBySeller(biz.id) : []
  const message = () => { const id = startConversation(biz.id, `Business inquiry — ${biz.name}`); if (id) navigate(`/seller/b2b/messages/${id}`) }

  return (
    <div className="space-y-5">
      <Link to={mine ? '/seller/b2b/offers' : '/seller/b2b'} className="inline-flex items-center gap-1 text-sm font-semibold text-brand-700 hover:underline"><ChevronLeft size={16} /> {mine ? 'My wholesale offers' : 'Business directory'}</Link>
      {mine && <div className="flex items-center gap-2 rounded-xl bg-sun-50 p-3 text-sm text-sun-600 ring-1 ring-sun-200"><Eye size={16} className="shrink-0" /> Preview: this is what other Business members see.</div>}
      <div className="card p-6">
        <div className="flex flex-wrap items-start gap-4">
          <BizAvatar biz={biz} size="h-16 w-16 text-3xl" />
          <div className="min-w-0 flex-1">
            <h2 className="flex items-center gap-2 text-2xl font-extrabold text-slate-900">{biz.name}</h2>
            <div className="mt-1 flex flex-wrap items-center gap-3 text-sm text-slate-500">
              <span className="flex items-center gap-1">{offers.length ? <Factory size={14} /> : <Building2 size={14} />}{biz.type}</span>
              <span className="flex items-center gap-1"><MapPin size={14} />{biz.town}, {biz.district}</span>
              <span className="flex items-center gap-1"><Clock size={14} />Replies {biz.responseTime}</span>
              <VerificationInfo id={biz.id} name={biz.name} />
              <PlanBadge id={biz.id} />
            </div>
            <a href="#reviews" className="mt-1.5 inline-block hover:underline"><RatingInline id={biz.id} /></a>
            <p className="mt-3 max-w-3xl text-slate-600">{biz.description}</p>
          </div>
          {!mine && <div className="flex flex-wrap gap-2">
            {eligible && !blocked.includes(biz.id) && <button className="btn-primary" onClick={message}><MessageSquare size={16} /> Message</button>}
            {eligible && offers.length > 0 && !blocked.includes(biz.id) && <button className="btn-sun" onClick={() => setInquiry({})}><ClipboardList size={16} /> Wholesale inquiry</button>}
            <button className="btn-ghost text-slate-500" onClick={() => setReporting(true)}><Flag size={15} /> Report</button>
            {blocked.includes(biz.id) ? <button className="btn-ghost" onClick={() => unblock(biz.id)}><Undo2 size={15} /> Unblock</button> : <button className="btn-ghost text-rose-600" onClick={() => block(biz.id)}><Ban size={15} /> Block</button>}
          </div>}
        </div>
        {!eligible && <div className="mt-4 rounded-xl bg-sun-50 p-3 text-sm text-sun-600 ring-1 ring-sun-200">This business does not have an active Business subscription, so B2B chat isn't available.</div>}
      </div>

      {offers.length > 0 && (
        <Panel title="Wholesale offerings">
          <OffersTable offers={offers} actionLabel="Request quote" action={(o) => eligible && !mine && !blocked.includes(biz.id) && <button className="btn-outline px-3 py-1.5 text-xs" onClick={() => setInquiry({ offer: o })}>Request quote</button>} />
        </Panel>
      )}

      <div id="reviews" className="scroll-mt-20"><ReviewsPanel key={biz.id} biz={biz} mine={mine} /></div>

      {retail.length > 0 && (
        <Panel title="Retail products on ApePola">
          <div className="grid gap-3 p-5 sm:grid-cols-2 lg:grid-cols-4">
            {retail.map((p) => (
              <Link key={p.id} to={productPath(p.id)} className="flex items-center gap-3 rounded-xl border border-slate-100 p-3 hover:border-brand-200">
                <Thumb emoji={p.emoji} bg={p.bg} className="h-12 w-12 rounded-lg" size="text-2xl" />
                <div className="min-w-0"><div className="truncate text-sm font-semibold">{p.name}</div><div className="text-xs text-slate-500">{money(effectivePrice(p))} / {p.unit}</div></div>
              </Link>
            ))}
          </div>
        </Panel>
      )}
      <InquiryModal supplier={inquiry ? biz : null} preset={inquiry?.offer} onClose={() => setInquiry(null)} />
      <ReportModal biz={reporting ? biz : null} onClose={() => setReporting(false)} />
    </div>
  )
}

// ================= Inquiry form (buyer → supplier) =================
function InquiryModal({ supplier, preset, onClose, conversationId }) {
  const { startConversation, send, offersOf } = useB2B()
  const navigate = useNavigate()
  const offers = supplier ? offersOf(supplier.id) : []
  const empty = () => ({ offerIndex: preset ? offers.indexOf(preset) : offers.length ? 0 : -1, custom: '', qty: preset?.moq ?? offers[0]?.moq ?? 10, unit: preset ? offerUnit(preset) : offers[0] ? offerUnit(offers[0]) : 'piece', targetPrice: '', customisation: '', requiredBy: '', deliveryTo: 'Ratnapura', notes: '' })
  const [f, setF] = useState(empty)
  useEffect(() => { if (supplier) setF(empty()) }, [supplier, preset]) // eslint-disable-line react-hooks/exhaustive-deps
  if (!supplier) return null
  const offer = offers[f.offerIndex]
  const belowMoq = offer && Number(f.qty) < offer.moq
  const submit = (e) => {
    e.preventDefault()
    const name = offer ? offerName(offer) : f.custom.trim()
    if (!name) return
    const convId = conversationId ?? startConversation(supplier.id, `${name} — ${f.qty} ${f.unit}`, 'buyer')
    if (!convId) return
    const ok = send(convId, 'inquiry', { inquiry: { items: [{ name, productId: offer?.productId ?? null, qty: Number(f.qty), unit: f.unit }], targetPrice: f.targetPrice ? Number(f.targetPrice) : null, customisation: f.customisation, requiredBy: f.requiredBy, deliveryTo: f.deliveryTo, notes: f.notes } })
    if (ok) { onClose(); navigate(`/seller/b2b/messages/${convId}`) }
  }
  return (
    <Modal open onClose={onClose} title={`Wholesale inquiry to ${supplier.name}`} wide>
      <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label className="label">Product</label>
          <select className="input" value={f.offerIndex} onChange={(e) => { const i = Number(e.target.value); setF({ ...f, offerIndex: i, qty: offers[i]?.moq ?? f.qty, unit: offers[i] ? offerUnit(offers[i]) : f.unit }) }}>
            {offers.map((o, i) => <option key={i} value={i}>{offerName(o)} — MOQ {o.moq}, from {money(o.tiers.at(-1)[1])}</option>)}
            <option value={-1}>Something else / custom product…</option>
          </select>
          {f.offerIndex === -1 && <input required className="input mt-2" placeholder="Describe the product you need" value={f.custom} onChange={(e) => setF({ ...f, custom: e.target.value })} />}
        </div>
        <div><label className="label">Quantity</label><div className="flex gap-2"><input required type="number" min="1" className="input" value={f.qty} onChange={(e) => setF({ ...f, qty: e.target.value })} /><input className="input w-28" value={f.unit} onChange={(e) => setF({ ...f, unit: e.target.value })} aria-label="Unit" /></div>
          {offer && <p className={`mt-1 text-xs ${belowMoq ? 'text-rose-600' : 'text-slate-500'}`}>{belowMoq ? `Below the minimum order of ${offer.moq}` : `List price at this quantity: ${money(tierPrice(offer, Number(f.qty)))} / ${offerUnit(offer)}`}</p>}
        </div>
        <div><label className="label">Target price per unit (optional)</label><input type="number" className="input" placeholder="Rs." value={f.targetPrice} onChange={(e) => setF({ ...f, targetPrice: e.target.value })} /></div>
        <div className="sm:col-span-2"><label className="label">Customisation / specification</label><input className="input" placeholder={offer?.customisation ?? 'Size, colour, branding, packing…'} value={f.customisation} onChange={(e) => setF({ ...f, customisation: e.target.value })} /></div>
        <div><label className="label">Needed by</label><input type="date" className="input" value={f.requiredBy} onChange={(e) => setF({ ...f, requiredBy: e.target.value })} /></div>
        <div><label className="label">Deliver to (district)</label><select className="input" value={f.deliveryTo} onChange={(e) => setF({ ...f, deliveryTo: e.target.value })}>{districtsOf().map((d) => <option key={d}>{d}</option>)}</select></div>
        <div className="sm:col-span-2"><label className="label">Notes (delivery schedule, payment preference…)</label><textarea rows={2} className="input" value={f.notes} onChange={(e) => setF({ ...f, notes: e.target.value })} /></div>
        <div className="flex justify-end gap-2 sm:col-span-2"><button type="button" className="btn-ghost" onClick={onClose}>Cancel</button><button className="btn-primary" disabled={belowMoq}><Send size={15} /> Send inquiry</button></div>
      </form>
    </Modal>
  )
}

// ================= Quotation form (supplier → buyer) =================
function QuoteModal({ conv, inquiry, onClose }) {
  const { send, myOffers: offers } = useB2B()
  const fromInquiry = () => (inquiry?.items ?? [{ name: '', qty: 1 }]).map((it) => {
    const o = offers.find((x) => x.productId && x.productId === it.productId)
    return { name: it.name, qty: it.qty, unitPrice: o ? tierPrice(o, it.qty) : '' }
  })
  const [items, setItems] = useState(fromInquiry)
  const [f, setF] = useState({ deliveryFee: 0, leadTimeDays: offers.find((o) => o.productId === inquiry?.items?.[0]?.productId)?.leadDays ?? 7, deliverySchedule: inquiry?.frequency && inquiry.frequency !== 'One time' ? inquiry.frequency : '', paymentTerms: paymentTermOptions[1], deliveryTerms: deliveryTermOptions[0], validUntil: new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10), notes: '' })
  const subtotal = items.reduce((a, i) => a + (Number(i.qty) || 0) * (Number(i.unitPrice) || 0), 0)
  const total = subtotal + (Number(f.deliveryFee) || 0)
  const setItem = (i, k, v) => setItems((xs) => xs.map((x, j) => (j === i ? { ...x, [k]: v } : x)))
  const submit = (e) => {
    e.preventDefault()
    const quote = { id: `Q-${Math.floor(1100 + Math.random() * 800)}`, items: items.filter((i) => i.name && i.qty && i.unitPrice).map((i) => ({ name: i.name, qty: Number(i.qty), unitPrice: Number(i.unitPrice) })), ...f, deliveryFee: Number(f.deliveryFee) || 0, leadTimeDays: Number(f.leadTimeDays) || 0, status: 'pending' }
    if (!quote.items.length) return
    if (send(conv.id, 'quote', { quote })) onClose()
  }
  return (
    <Modal open onClose={onClose} title={`Quotation for ${businessById(conv.with)?.name}`} wide>
      <form onSubmit={submit} className="space-y-4">
        <div className="overflow-x-auto rounded-xl ring-1 ring-slate-100">
          <table className="w-full min-w-[520px]">
            <thead><tr><th className="table-th">Item</th><th className="table-th w-28">Qty</th><th className="table-th w-36">Unit price (Rs.)</th><th className="table-th w-32 text-right">Line total</th><th className="table-th w-10" /></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {items.map((it, i) => (
                <tr key={i}>
                  <td className="table-td"><input required className="input" value={it.name} onChange={(e) => setItem(i, 'name', e.target.value)} /></td>
                  <td className="table-td"><input required type="number" min="1" className="input" value={it.qty} onChange={(e) => setItem(i, 'qty', e.target.value)} /></td>
                  <td className="table-td"><input required type="number" min="0" className="input" value={it.unitPrice} onChange={(e) => setItem(i, 'unitPrice', e.target.value)} /></td>
                  <td className="table-td text-right font-semibold">{money((Number(it.qty) || 0) * (Number(it.unitPrice) || 0))}</td>
                  <td className="table-td">{items.length > 1 && <button type="button" className="btn-ghost p-1.5 text-rose-600" onClick={() => setItems((xs) => xs.filter((_, j) => j !== i))} aria-label="Remove line"><Trash2 size={15} /></button>}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <button type="button" className="btn-ghost m-2 text-sm" onClick={() => setItems((xs) => [...xs, { name: '', qty: 1, unitPrice: '' }])}><Plus size={15} /> Add line</button>
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <div><label className="label">Delivery charge (Rs.)</label><input type="number" min="0" className="input" value={f.deliveryFee} onChange={(e) => setF({ ...f, deliveryFee: e.target.value })} /></div>
          <div><label className="label">Production lead time (days)</label><input type="number" min="0" className="input" value={f.leadTimeDays} onChange={(e) => setF({ ...f, leadTimeDays: e.target.value })} /></div>
          <div><label className="label">Valid until</label><input type="date" className="input" value={f.validUntil} onChange={(e) => setF({ ...f, validUntil: e.target.value })} /></div>
          <div><label className="label">Payment terms</label><select className="input" value={f.paymentTerms} onChange={(e) => setF({ ...f, paymentTerms: e.target.value })}>{paymentTermOptions.map((x) => <option key={x}>{x}</option>)}</select></div>
          <div><label className="label">Delivery</label><select className="input" value={f.deliveryTerms} onChange={(e) => setF({ ...f, deliveryTerms: e.target.value })}>{deliveryTermOptions.map((x) => <option key={x}>{x}</option>)}</select></div>
          <div><label className="label">Delivery schedule</label><input className="input" placeholder="e.g. 2 batches, 10 & 24 Jan" value={f.deliverySchedule} onChange={(e) => setF({ ...f, deliverySchedule: e.target.value })} /></div>
          <div className="sm:col-span-3"><label className="label">Notes</label><textarea rows={2} className="input" value={f.notes} onChange={(e) => setF({ ...f, notes: e.target.value })} /></div>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-brand-50 p-4">
          <div className="text-sm text-slate-600">Subtotal {money(subtotal)} · Delivery {money(Number(f.deliveryFee) || 0)}<div className="text-xs text-brand-700">0% platform commission on Business-plan wholesale orders</div></div>
          <div className="text-2xl font-extrabold text-brand-800">{money(total)}</div>
        </div>
        <div className="flex justify-end gap-2"><button type="button" className="btn-ghost" onClick={onClose}>Cancel</button><button className="btn-primary"><Receipt size={15} /> Send quotation</button></div>
      </form>
    </Modal>
  )
}

function AcceptQuoteModal({ conv, quote, onClose }) {
  const { acceptQuote } = useB2B()
  const navigate = useNavigate()
  const [address, setAddress] = useState('Village Craft House, 45/2 Temple Road, Kuruwita')
  const submit = (e) => {
    e.preventDefault()
    const id = acceptQuote(conv.id, quote.id, { address })
    if (id) { onClose(); navigate('/seller/b2b/orders') }
  }
  return (
    <Modal open onClose={onClose} title={`Accept quotation ${quote.id}`}>
      <form onSubmit={submit} className="space-y-4">
        <div className="rounded-xl bg-slate-50 p-4 text-sm">
          {quote.items.map((i) => <div key={i.name} className="flex justify-between"><span>{i.name} × {i.qty}</span><b>{money(i.qty * i.unitPrice)}</b></div>)}
          {quote.deliveryFee > 0 && <div className="flex justify-between text-slate-500"><span>Delivery</span><span>{money(quote.deliveryFee)}</span></div>}
          <div className="mt-2 flex justify-between border-t border-slate-200 pt-2 text-base font-extrabold"><span>Total</span><span className="text-brand-800">{money(quoteTotal(quote))}</span></div>
          <div className="mt-1 text-xs text-slate-500">{quote.paymentTerms} · {quote.deliveryTerms} · ready in ~{quote.leadTimeDays} days</div>
        </div>
        <div><label className="label">Delivery address</label><input required className="input" value={address} onChange={(e) => setAddress(e.target.value)} /></div>
        <p className="rounded-xl bg-sun-50 p-3 text-sm text-slate-700"><b>Pay the supplier directly.</b> Agreed terms: {quote.paymentTerms}. ApePola records this agreement but does not collect, hold or refund the money.</p>
        <p className="text-xs text-slate-500">A wholesale order is created for both businesses. Both Business members pay 0% platform sales commission.</p>
        <div className="flex justify-end gap-2"><button type="button" className="btn-ghost" onClick={onClose}>Cancel</button><button className="btn-primary"><Check size={15} /> Accept & create order</button></div>
      </form>
    </Modal>
  )
}

function ReportModal({ biz, onClose, then }) {
  const { report, block } = useB2B()
  const [reason, setReason] = useState(reportReasons[0])
  const [details, setDetails] = useState('')
  const [alsoBlock, setAlsoBlock] = useState(true)
  if (!biz) return null
  const submit = (e) => { e.preventDefault(); report(biz.id, reason, details); if (alsoBlock) block(biz.id); onClose(); then?.() }
  return (
    <Modal open onClose={onClose} title={`Report ${biz.name}`}>
      <form onSubmit={submit} className="space-y-4">
        <div><label className="label">Reason</label><select className="input" value={reason} onChange={(e) => setReason(e.target.value)}>{reportReasons.map((r) => <option key={r}>{r}</option>)}</select></div>
        <div><label className="label">What happened?</label><textarea required rows={3} className="input" value={details} onChange={(e) => setDetails(e.target.value)} /></div>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="accent-brand-600" checked={alsoBlock} onChange={(e) => setAlsoBlock(e.target.checked)} /> Also block this business</label>
        <p className="text-xs text-slate-500">Our trust & safety team may review this conversation to investigate. Access is logged.</p>
        <div className="flex justify-end gap-2"><button type="button" className="btn-ghost" onClick={onClose}>Cancel</button><button className="btn-danger"><Flag size={15} /> Send report</button></div>
      </form>
    </Modal>
  )
}

function ShareProductModal({ open, onClose, onPick }) {
  const mine = productsBySeller(ME)
  return (
    <Modal open={open} onClose={onClose} title="Share a product listing">
      <div className="space-y-2">
        {mine.map((p) => (
          <button key={p.id} type="button" onClick={() => onPick(p)} className="flex w-full items-center gap-3 rounded-xl border border-slate-100 p-3 text-left hover:border-brand-300 hover:bg-brand-50/40">
            <Thumb emoji={p.emoji} bg={p.bg} className="h-12 w-12 rounded-lg" size="text-2xl" />
            <div className="flex-1"><div className="font-semibold">{p.name}</div><div className="text-xs text-slate-500">{money(effectivePrice(p))} / {p.unit} · {p.stock} in stock</div></div>
            <Plus size={16} className="text-brand-600" />
          </button>
        ))}
      </div>
    </Modal>
  )
}

// ================= Messages =================
const FILTERS = [['all', 'All'], ['unread', 'Unread'], ['inquiry', 'Inquiries'], ['quote', 'Quotations'], ['order', 'Orders'], ['closed', 'Closed']]

export function B2BMessages({ id }) {
  const b2b = useB2B()
  const { conversations, blocked, meEligible } = b2b
  const navigate = useNavigate()
  const [q, setQ] = useState('')
  const [filter, setFilter] = useState('all')
  const [role, setRole] = useState('')

  const list = useMemo(() => conversations
    .filter((c) => {
      if (filter === 'unread') return c.unread > 0
      if (filter === 'inquiry') return ['New inquiry', 'Negotiating'].includes(c.status)
      if (filter === 'quote') return c.status.startsWith('Quotation')
      if (filter === 'order') return c.status === 'Order created'
      if (filter === 'closed') return c.status === 'Closed'
      return true
    })
    .filter((c) => !role || c.role === role)
    .filter((c) => {
      if (!q) return true
      const b = businessById(c.with)
      return [b?.name, c.subject, ...c.messages.map((m) => m.text ?? m.quote?.id ?? '')].join(' ').toLowerCase().includes(q.toLowerCase())
    })
    .sort((a, b) => (b.pinned - a.pinned) || (b.messages.at(-1)?.at ?? '').localeCompare(a.messages.at(-1)?.at ?? '')), [conversations, filter, role, q])

  const active = conversations.find((c) => c.id === id)

  return (
    <div className="space-y-4">
      {!meEligible && <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-sun-50 p-4 text-sm text-sun-600 ring-1 ring-sun-200"><span className="flex items-center gap-2"><Lock size={16} /> Your Business subscription is not active. You can read your history, but you can't send new B2B messages.</span><Link to="/seller/subscription" className="btn-sun py-1.5 text-xs">Renew</Link></div>}
      <div className="card grid h-[calc(100vh-11rem)] min-h-[560px] overflow-hidden lg:grid-cols-[340px_1fr]">
        {/* Conversation list */}
        <div className={`flex min-h-0 flex-col border-r border-slate-100 ${active ? 'hidden lg:flex' : 'flex'}`}>
          <div className="space-y-2 border-b border-slate-100 p-3">
            <div className="relative"><Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" /><input className="input py-2 pl-9 text-sm" placeholder="Search conversations" value={q} onChange={(e) => setQ(e.target.value)} /></div>
            <div className="no-scrollbar flex gap-1 overflow-x-auto">
              {FILTERS.map(([k, l]) => <button key={k} onClick={() => setFilter(k)} className={`chip shrink-0 ${filter === k ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-600'}`}>{l}{k === 'unread' && b2b.unreadTotal > 0 && ` (${b2b.unreadTotal})`}</button>)}
            </div>
            <select className="input py-1.5 text-xs" value={role} onChange={(e) => setRole(e.target.value)} aria-label="Role">
              <option value="">I'm buying or supplying</option><option value="supplier">I'm the supplier</option><option value="buyer">I'm the buyer</option>
            </select>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto">
            {list.length === 0 && <p className="p-6 text-center text-sm text-slate-400">No conversations</p>}
            {list.map((c) => {
              const b = businessById(c.with)
              const last = c.messages.at(-1)
              const isBlocked = blocked.includes(c.with)
              return (
                <button key={c.id} onClick={() => navigate(`/seller/b2b/messages/${c.id}`)} className={`flex w-full gap-3 border-b border-slate-50 px-3 py-3 text-left transition ${c.id === id ? 'bg-brand-50' : 'hover:bg-slate-50'} ${isBlocked ? 'opacity-50' : ''}`}>
                  <BizAvatar biz={b} size="h-10 w-10 text-lg" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1"><span className={`truncate text-sm ${c.unread ? 'font-extrabold text-slate-900' : 'font-semibold text-slate-700'}`}>{b?.name}</span>{c.pinned && <Pin size={11} className="shrink-0 text-sun-500" />}<span className="ml-auto shrink-0 text-[10px] text-slate-400">{last ? fmtTime(last.at) : ''}</span></div>
                    <div className="truncate text-xs text-slate-500">{c.subject}</div>
                    <div className="mt-1 flex items-center gap-1.5">
                      <StatusChip status={isBlocked ? 'Blocked' : c.status} />
                      <span className="chip bg-slate-100 text-[10px] text-slate-500">{c.role === 'supplier' ? 'Supplying' : 'Buying'}</span>
                      {c.unread > 0 && !isBlocked && <span className="ml-auto grid h-5 min-w-5 place-items-center rounded-full bg-rose-500 px-1.5 text-[10px] font-bold text-white">{c.unread}</span>}
                    </div>
                  </div>
                </button>
              )
            })}
          </div>
        </div>
        {/* Thread */}
        {active ? <Thread key={active.id} conv={active} /> : (
          <div className="hidden flex-col items-center justify-center p-10 text-center lg:flex">
            <span className="grid h-16 w-16 place-items-center rounded-2xl bg-brand-50 text-brand-600"><MessageSquare size={28} /></span>
            <h3 className="mt-4 font-bold text-slate-800">Select a conversation</h3>
            <p className="mt-1 max-w-xs text-sm text-slate-500">Or find a new supplier or buyer in the business directory.</p>
            {meEligible && <Link to="/seller/b2b" className="btn-primary mt-4"><Search size={15} /> Find businesses</Link>}
          </div>
        )}
      </div>
    </div>
  )
}

function Thread({ conv }) {
  const b2b = useB2B()
  const { send, markRead, leave, canMessage, closeConversation, togglePin, blocked, block, unblock, declineQuote, offersOf } = b2b
  const biz = businessById(conv.with)
  const [text, setText] = useState('')
  const [modal, setModal] = useState(null) // 'quote' | 'inquiry' | 'product' | 'report' | {accept: quote}
  const fileRef = useRef(null)
  const endRef = useRef(null)
  const check = canMessage(conv)
  const lastInquiry = [...conv.messages].reverse().find((m) => m.type === 'inquiry')?.inquiry

  useEffect(() => { markRead(conv.id); return () => leave() }, [conv.id, conv.messages.length, markRead, leave])
  useEffect(() => { endRef.current?.scrollIntoView({ block: 'end' }) }, [conv.messages.length])

  const submitText = (e) => { e.preventDefault(); if (!text.trim()) return; if (send(conv.id, 'text', { text: text.trim() })) setText('') }
  const onFile = (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    send(conv.id, 'file', { file: { name: file.name, size: file.size, kind: file.type.startsWith('image/') ? 'image' : 'doc', url: file.type.startsWith('image/') ? URL.createObjectURL(file) : null } })
    e.target.value = ''
  }

  return (
    <div className="flex min-h-0 flex-col">
      <div className="flex flex-wrap items-center gap-3 border-b border-slate-100 px-4 py-3">
        <Link to="/seller/b2b/messages" className="btn-ghost p-1.5 lg:hidden" aria-label="Back"><ChevronLeft size={18} /></Link>
        <BizAvatar biz={biz} size="h-10 w-10 text-lg" />
        <div className="min-w-0 flex-1">
          <Link to={`/seller/b2b/${biz?.slug}`} className="flex items-center gap-1 font-bold text-slate-800 hover:text-brand-700">{biz?.name}<VerifiedTick id={biz?.id} size={14} /></Link>
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500"><span className="truncate">{conv.subject}</span><StatusChip status={conv.status} /><PlanBadge id={conv.with} /></div>
        </div>
        <div className="flex items-center gap-1">
          <button className="btn-ghost p-2" title={conv.pinned ? 'Unpin' : 'Pin'} onClick={() => togglePin(conv.id)}><Pin size={16} className={conv.pinned ? 'fill-sun-400 text-sun-500' : ''} /></button>
          <button className="btn-ghost p-2" title={conv.status === 'Closed' ? 'Reopen' : 'Close conversation'} onClick={() => closeConversation(conv.id, conv.status === 'Closed')}>{conv.status === 'Closed' ? <ArchiveRestore size={16} /> : <Archive size={16} />}</button>
          <button className="btn-ghost p-2 text-slate-500" title="Report" onClick={() => setModal('report')}><Flag size={16} /></button>
          {blocked.includes(conv.with)
            ? <button className="btn-ghost p-2" title="Unblock" onClick={() => unblock(conv.with)}><Undo2 size={16} /></button>
            : <button className="btn-ghost p-2 text-rose-600" title="Block" onClick={() => block(conv.with)}><Ban size={16} /></button>}
        </div>
      </div>

      <div className="min-h-0 flex-1 space-y-3 overflow-y-auto bg-slate-50/70 px-4 py-4">
        <div className="mx-auto w-fit rounded-full bg-white px-3 py-1 text-[11px] text-slate-400 ring-1 ring-slate-100">🔒 Private conversation between {businessById(ME).name} and {biz?.name}</div>
        {conv.messages.map((m) => <MessageItem key={m.id} m={m} conv={conv} onAccept={(quote) => setModal({ accept: quote })} onDecline={(quote, revise) => declineQuote(conv.id, quote.id, revise)} canAct={check.ok} />)}
        <div ref={endRef} />
      </div>

      {check.ok ? (
        <div className="border-t border-slate-100 p-3">
          <div className="mb-2 flex flex-wrap gap-1.5">
            {conv.role === 'supplier'
              ? <button className="chip bg-brand-50 text-brand-700 hover:bg-brand-100" onClick={() => setModal('quote')}><Receipt size={13} /> Create quotation</button>
              : <button className="chip bg-sun-100 text-brand-800 hover:bg-sun-200" onClick={() => setModal('inquiry')} disabled={!(offersOf(conv.with).length)}><ClipboardList size={13} /> Wholesale inquiry</button>}
            <button className="chip bg-slate-100 text-slate-600 hover:bg-slate-200" onClick={() => setModal('product')}><Package size={13} /> Share product</button>
            <button className="chip bg-slate-100 text-slate-600 hover:bg-slate-200" onClick={() => fileRef.current?.click()}><Paperclip size={13} /> Image / document</button>
            <input ref={fileRef} type="file" className="hidden" accept="image/*,.pdf,.doc,.docx,.xls,.xlsx,.csv,.txt" onChange={onFile} />
          </div>
          <form onSubmit={submitText} className="flex gap-2">
            <input className="input" placeholder={`Message ${biz?.name}…`} value={text} onChange={(e) => setText(e.target.value)} />
            <button className="btn-primary px-4" aria-label="Send"><Send size={16} /></button>
          </form>
        </div>
      ) : (
        <div className="flex items-center gap-2 border-t border-slate-100 bg-slate-50 p-4 text-sm text-slate-500"><Lock size={16} className="shrink-0" /> {check.reason}</div>
      )}

      {modal === 'quote' && <QuoteModal conv={conv} inquiry={lastInquiry} onClose={() => setModal(null)} />}
      {modal === 'inquiry' && <InquiryModal supplier={biz} conversationId={conv.id} onClose={() => setModal(null)} />}
      <ShareProductModal open={modal === 'product'} onClose={() => setModal(null)} onPick={(p) => { send(conv.id, 'product', { productId: p.id }); setModal(null) }} />
      <ReportModal biz={modal === 'report' ? biz : null} onClose={() => setModal(null)} />
      {modal?.accept && <AcceptQuoteModal conv={conv} quote={modal.accept} onClose={() => setModal(null)} />}
    </div>
  )
}

function MessageItem({ m, conv, onAccept, onDecline, canAct }) {
  if (m.type === 'system') return <div className="mx-auto w-fit max-w-md rounded-xl bg-sun-50 px-3 py-1.5 text-center text-xs text-sun-600 ring-1 ring-sun-200">{m.text}</div>
  const mine = m.from === ME
  const shell = (children, wide = false) => (
    <div className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
      <div className={`${wide ? 'w-full max-w-md' : 'max-w-[75%]'}`}>
        {children}
        <div className={`mt-0.5 text-[10px] text-slate-400 ${mine ? 'text-right' : ''}`}>{mine ? 'You' : businessById(m.from)?.name} · {fmtTime(m.at)}</div>
      </div>
    </div>
  )
  if (m.type === 'text') return shell(<div className={`rounded-2xl px-3.5 py-2 text-sm ${mine ? 'rounded-br-md bg-brand-600 text-white' : 'rounded-bl-md bg-white text-slate-700 ring-1 ring-slate-100'}`}>{m.text}</div>)
  if (m.type === 'product') {
    const p = productById(m.productId)
    return shell(
      <div className="overflow-hidden rounded-2xl bg-white ring-1 ring-slate-200">
        <Link to={productPath(p.id)} className="flex items-center gap-3 p-3 hover:bg-slate-50">
          <Thumb emoji={p.emoji} bg={p.bg} className="h-14 w-14 rounded-xl" size="text-3xl" />
          <div className="min-w-0"><div className="text-[10px] font-bold uppercase tracking-wider text-brand-600">Product listing</div><div className="truncate font-semibold text-slate-800">{p.name}</div><div className="text-xs text-slate-500">{money(effectivePrice(p))} / {p.unit} retail</div></div>
        </Link>
        {m.text && <div className="border-t border-slate-100 px-3 py-2 text-sm text-slate-600">{m.text}</div>}
      </div>,
    )
  }
  if (m.type === 'file') {
    return shell(
      <div className="overflow-hidden rounded-2xl bg-white ring-1 ring-slate-200">
        {m.file.kind === 'image' && m.file.url && <img src={m.file.url} alt={m.file.name} className="max-h-48 w-full object-cover" />}
        <div className="flex items-center gap-3 p-3">
          <span className="grid h-10 w-10 place-items-center rounded-lg bg-brand-50 text-brand-600">{m.file.kind === 'image' ? <ImageIcon size={18} /> : <FileText size={18} />}</span>
          <div className="min-w-0"><div className="truncate text-sm font-semibold">{m.file.name}</div><div className="text-xs text-slate-400">{fmtSize(m.file.size)} · {m.file.kind === 'image' ? 'Image' : 'Document'}</div></div>
        </div>
      </div>,
    )
  }
  if (m.type === 'inquiry') {
    const i = m.inquiry
    return shell(
      <div className="rounded-2xl bg-white p-4 ring-2 ring-sun-300">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-sun-600"><ClipboardList size={14} /> {i.requirementId ? `Buying requirement ${i.requirementId}` : 'Wholesale inquiry'}</div>
        {i.items.map((it) => <div key={it.name} className="mt-2 text-lg font-extrabold text-slate-800">{it.qty.toLocaleString()} {it.unit} · {it.name}</div>)}
        <dl className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1 text-xs">
          {i.frequency && <><dt className="text-slate-400">How often</dt><dd className="font-semibold">{i.frequency}</dd></>}
          {i.targetPrice && <><dt className="text-slate-400">Target price</dt><dd className="font-semibold">{money(i.targetPrice)} / unit</dd></>}
          {i.requiredBy && <><dt className="text-slate-400">Needed by</dt><dd className="font-semibold">{fmtDate(i.requiredBy)}</dd></>}
          {i.deliveryTo && <><dt className="text-slate-400">Deliver to</dt><dd className="font-semibold">{i.deliveryTo}</dd></>}
        </dl>
        {i.customisation && <p className="mt-2 text-sm text-slate-600"><b>Customisation:</b> {i.customisation}</p>}
        {i.notes && <p className="mt-1 text-sm text-slate-500">{i.notes}</p>}
      </div>, true,
    )
  }
  if (m.type === 'quote') {
    const qt = m.quote
    const incoming = !mine
    const tone = { pending: 'Quotation pending', accepted: 'Accepted', declined: 'Declined', 'revision requested': 'Revision requested' }[qt.status]
    return shell(
      <div className="overflow-hidden rounded-2xl bg-white ring-2 ring-brand-300">
        <div className="flex items-center justify-between bg-brand-600 px-4 py-2 text-white"><span className="flex items-center gap-2 text-sm font-bold"><Receipt size={15} /> Quotation {qt.id}</span><span className="chip bg-white/20 text-white">{tone}</span></div>
        <div className="space-y-1 p-4 text-sm">
          {qt.items.map((i) => <div key={i.name} className="flex justify-between gap-3"><span>{i.name} <span className="text-slate-400">× {i.qty.toLocaleString()} @ {money(i.unitPrice)}</span></span><b>{money(i.qty * i.unitPrice)}</b></div>)}
          {qt.deliveryFee > 0 && <div className="flex justify-between text-slate-500"><span>Delivery</span><span>{money(qt.deliveryFee)}</span></div>}
          <div className="flex justify-between border-t border-slate-100 pt-2 text-base font-extrabold"><span>Total</span><span className="text-brand-800">{money(quoteTotal(qt))}</span></div>
          <dl className="grid grid-cols-2 gap-x-3 gap-y-1 pt-2 text-xs">
            <dt className="text-slate-400">Lead time</dt><dd className="font-semibold">{qt.leadTimeDays} days</dd>
            <dt className="text-slate-400">Payment</dt><dd className="font-semibold">{qt.paymentTerms}</dd>
            <dt className="text-slate-400">Delivery</dt><dd className="font-semibold">{qt.deliveryTerms}{qt.deliverySchedule ? ` — ${qt.deliverySchedule}` : ''}</dd>
            <dt className="text-slate-400">Valid until</dt><dd className="font-semibold">{fmtDate(qt.validUntil)}</dd>
          </dl>
          {qt.notes && <p className="pt-1 text-xs text-slate-500">{qt.notes}</p>}
          <p className="pt-1 text-[11px] text-brand-700">0% platform commission · Business plan</p>
        </div>
        {incoming && qt.status === 'pending' && canAct && (
          <div className="flex flex-wrap gap-2 border-t border-slate-100 p-3">
            <button className="btn-primary flex-1 py-2 text-sm" onClick={() => onAccept(qt)}><Check size={15} /> Accept</button>
            <button className="btn-outline py-2 text-sm" onClick={() => onDecline(qt, true)}>Ask to revise</button>
            <button className="btn-ghost py-2 text-sm text-rose-600" onClick={() => onDecline(qt, false)}><X size={15} /> Decline</button>
          </div>
        )}
      </div>, true,
    )
  }
  return null
}

// ================= Wholesale orders =================
export function B2BOrders() {
  const { orders, advanceOrder, canReview, myReviewFor } = useB2B()
  const [tab, setTab] = useState('supplier')
  const [view, setView] = useState(null)
  const [reviewing, setReviewing] = useState(null)
  const list = orders.filter((o) => (tab === 'supplier' ? o.supplier === ME : o.buyer === ME))
  const supplied = orders.filter((o) => o.supplier === ME)
  const saved = supplied.reduce((a, o) => a + b2cCommission(orderTotal(o)), 0)
  const next = (o) => WO_STEPS[WO_STEPS.indexOf(o.status) + 1]
  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={ShoppingBag} label="Wholesale orders (supplying)" value={supplied.length} />
        <StatCard icon={Receipt} label="Wholesale sales value" value={money(supplied.reduce((a, o) => a + orderTotal(o), 0))} tone="sun" />
        <StatCard icon={Crown} label="Commission saved (Business plan)" value={money(saved)} hint="vs. standard B2C commission" />
        <StatCard icon={Package} label="Buying from suppliers" value={orders.filter((o) => o.buyer === ME).length} tone="sun" />
      </div>
      <Panel title="Wholesale orders" action={<div className="flex gap-1">{[['supplier', 'I supply'], ['buyer', 'I buy']].map(([k, l]) => <button key={k} onClick={() => setTab(k)} className={`chip ${tab === k ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-600'}`}>{l}</button>)}</div>}>
        {list.length === 0 ? <div className="p-8"><EmptyState emoji="📦" title="No wholesale orders yet" text="Accepted quotations become wholesale orders here." /></div> : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[860px]">
              <thead><tr><th className="table-th">Order</th><th className="table-th">{tab === 'supplier' ? 'Buyer' : 'Supplier'}</th><th className="table-th">Items</th><th className="table-th">Total</th><th className="table-th">Commission</th><th className="table-th">Terms</th><th className="table-th">Due</th><th className="table-th">Status</th><th className="table-th" /></tr></thead>
              <tbody className="divide-y divide-slate-100">
                {list.map((o) => {
                  const partner = businessById(tab === 'supplier' ? o.buyer : o.supplier)
                  return (
                    <tr key={o.id} className="hover:bg-slate-50/60">
                      <td className="table-td"><button className="font-bold text-brand-700 hover:underline" onClick={() => setView(o)}>{o.id}</button><div className="text-xs text-slate-400">{o.quoteId} · {fmtDate(o.created)}</div></td>
                      <td className="table-td"><div className="flex items-center gap-2"><BizAvatar biz={partner} size="h-8 w-8 text-base" /><span className="font-semibold">{partner?.name}</span></div></td>
                      <td className="table-td text-sm">{o.items.map((i) => `${i.qty.toLocaleString()} × ${i.name}`).join(', ')}</td>
                      <td className="table-td font-semibold">{money(orderTotal(o))}</td>
                      <td className="table-td"><span className="chip bg-brand-50 text-brand-700">0%</span></td>
                      <td className="table-td text-xs text-slate-500">{o.paymentTerms}<br />{o.deliveryTerms}</td>
                      <td className="table-td text-sm">{fmtDate(o.due)}</td>
                      <td className="table-td"><StatusChip status={o.status} /></td>
                      <td className="table-td">
                        {tab === 'supplier' && next(o) && next(o) !== 'Delivered' && <button className="btn-outline px-3 py-1.5 text-xs" onClick={() => advanceOrder(o.id, next(o))}>Mark {next(o).toLowerCase()}</button>}
                        {tab === 'supplier' && o.status === 'Dispatched' && <span className="text-xs text-slate-400">Awaiting buyer</span>}
                        {tab === 'buyer' && o.status === 'Dispatched' && <button className="btn-primary px-3 py-1.5 text-xs" onClick={() => advanceOrder(o.id, 'Delivered')}>Confirm received</button>}
                        {o.status === 'Delivered' && (myReviewFor(o.id)
                          ? <span className="inline-flex items-center gap-1 text-xs text-slate-500"><Star size={12} className="fill-sun-400 text-sun-400" /> You rated {myReviewFor(o.id).rating}/5</span>
                          : canReview(o).ok && <button className="btn-sun px-3 py-1.5 text-xs" onClick={() => setReviewing(o)}><Star size={13} /> Rate {tab === 'supplier' ? 'buyer' : 'supplier'}</button>)}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
      <p className="text-xs text-slate-500">Confirmed wholesale orders are always fulfilled, even if a subscription later expires.</p>
      <ReviewsPanel biz={businessById(ME)} mine />
      {reviewing && <ReviewModal key={reviewing.id} order={reviewing} onClose={() => setReviewing(null)} />}
      <Modal open={!!view} onClose={() => setView(null)} title={view ? `Wholesale order ${view.id}` : ''} wide>
        {view && (
          <div className="space-y-5">
            <div className="flex items-center justify-between">
              {WO_STEPS.map((s, i) => {
                const done = WO_STEPS.indexOf(view.status) >= i
                return (
                  <div key={s} className="flex flex-1 flex-col items-center text-center">
                    <span className={`grid h-9 w-9 place-items-center rounded-full text-sm font-bold ${done ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-400'}`}>{done ? <Check size={16} /> : i + 1}</span>
                    <span className={`mt-1 text-[11px] ${done ? 'font-semibold text-brand-700' : 'text-slate-400'}`}>{s}</span>
                  </div>
                )
              })}
            </div>
            <div className="grid gap-4 text-sm sm:grid-cols-2">
              <div className="rounded-xl bg-slate-50 p-4"><div className="text-xs text-slate-400">Supplier</div><div className="font-bold">{businessById(view.supplier)?.name}</div><div className="mt-2 text-xs text-slate-400">Buyer</div><div className="font-bold">{businessById(view.buyer)?.name}</div>{view.address && <div className="text-xs text-slate-500">{view.address}</div>}</div>
              <div className="rounded-xl bg-slate-50 p-4"><div className="text-xs text-slate-400">Payment</div><div className="font-semibold">{view.paymentTerms}</div><div className="text-xs text-slate-500">Paid directly between the two businesses</div><div className="mt-2 text-xs text-slate-400">Delivery</div><div className="font-semibold">{view.deliveryTerms}</div><div className="text-xs text-slate-500">{view.deliverySchedule} · due {fmtDate(view.due)}</div></div>
            </div>
            <div className="rounded-xl ring-1 ring-slate-100">
              {view.items.map((i) => <div key={i.name} className="flex justify-between border-b border-slate-50 px-4 py-2 text-sm"><span>{i.name} × {i.qty.toLocaleString()} @ {money(i.unitPrice)}</span><b>{money(i.qty * i.unitPrice)}</b></div>)}
              <div className="flex justify-between px-4 py-2 text-sm text-slate-500"><span>Delivery</span><span>{money(view.deliveryFee)}</span></div>
              <div className="flex justify-between px-4 py-2 text-sm text-slate-500"><span>Platform commission (Business plan)</span><span>Rs. 0</span></div>
              <div className="flex justify-between bg-brand-50 px-4 py-3 font-extrabold"><span>Total</span><span className="text-brand-800">{money(orderTotal(view))}</span></div>
            </div>
            {view.conversationId && <Link to={`/seller/b2b/messages/${view.conversationId}`} className="btn-outline w-fit"><MessageSquare size={15} /> Open conversation</Link>}
          </div>
        )}
      </Modal>
    </div>
  )
}

// ================= Subscription =================
export function SellerSubscription() {
  const { mySub, setMySub } = useB2B()
  const { toast } = useApp()
  const current = planById(mySub.plan)
  const active = mySub.status === 'active'
  const choose = (p) => {
    const day = (n) => new Date(Date.now() + n * 86400000).toISOString().slice(0, 10)
    setMySub({ plan: p.id, status: 'active', since: day(0), expires: p.b2b ? day(30) : null })
    toast(`${p.name} plan activated`)
  }
  const action = (p) => {
    const isCurrent = p.id === mySub.plan
    if (isCurrent && active) return <button disabled className="btn-outline w-full">Current plan</button>
    return <button onClick={() => choose(p)} className={`w-full ${p.id === 'business' ? 'btn-primary' : 'btn-outline'}`}>{isCurrent ? 'Renew' : `Switch to ${p.name}`}</button>
  }
  return (
    <div className="space-y-6">
      <div className="card flex flex-wrap items-center gap-4 p-6">
        <span className={`grid h-14 w-14 place-items-center rounded-2xl ${active ? 'bg-brand-600 text-white' : 'bg-rose-100 text-rose-600'}`}><Crown /></span>
        <div className="flex-1">
          <div className="text-sm text-slate-500">Current plan</div>
          <div className="text-2xl font-extrabold text-slate-900">{current.name} <StatusChip status={active ? 'Active' : 'Expired'} /></div>
          <div className="text-sm text-slate-500">
            {B2C.rate}% B2C commission ({B2C.highRate}% over {money(B2C.limit)}){current.b2b && ` · ${current.b2bRate}% B2B commission`} · {current.listings} active listings{mySub.expires && ` · ${active ? 'renews' : 'expired'} ${fmtDate(mySub.expires)}`}
          </div>
        </div>
        {current.b2b && <div className="rounded-xl bg-slate-50 p-3 text-xs text-slate-500">
          <div className="mb-1 font-semibold text-slate-700">Demo: subscription expiry</div>
          <Toggle checked={!active} onChange={(v) => { setMySub({ ...mySub, status: v ? 'expired' : 'active' }); toast(v ? 'Subscription expired — B2B messaging is now restricted' : 'Subscription active again') }} label="Simulate expired" />
        </div>}
      </div>
      <h2 className="text-xl font-extrabold text-slate-900">Subscription packages</h2>
      <PlanCards currentId={mySub.plan} action={action} />
      <PlanComparison currentId={mySub.plan} />
      <p className="text-xs text-slate-500">When a Business subscription expires, existing conversations stay readable and confirmed wholesale orders continue, but new B2B messages, inquiries and quotations are paused until renewal.</p>
    </div>
  )
}

// ================= Admin: B2B moderation =================
export function AdminB2B() {
  const { reports, resolveReport, conversations, orders, subOf, reviews } = useB2B()
  const { toast } = useApp()
  const [review, setReview] = useState(null)
  const members = businesses.filter((b) => subOf(b.id)?.plan === 'business')
  const open = reports.filter((r) => r.status === 'Open')
  const value = orders.reduce((a, o) => a + orderTotal(o), 0)
  const act = (r, status, msg) => { resolveReport(r.id, status); toast(msg) }
  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={Crown} label="Business subscribers" value={members.filter((b) => subOf(b.id).status === 'active').length} hint={`${members.filter((b) => subOf(b.id).status !== 'active').length} expired`} />
        <StatCard icon={MessageSquare} label="B2B conversations" value={conversations.length} tone="sun" />
        <StatCard icon={ShoppingBag} label="Wholesale order value" value={money(value)} hint="0% commission" />
        <StatCard icon={ShieldAlert} label="Open reports" value={open.length} tone="sun" />
      </div>
      <Panel title="Reported business contacts">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px]">
            <thead><tr><th className="table-th">Report</th><th className="table-th">Reported business</th><th className="table-th">By</th><th className="table-th">Reason</th><th className="table-th">Status</th><th className="table-th" /></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {reports.map((r) => (
                <tr key={r.id}>
                  <td className="table-td"><b>{r.id}</b><div className="text-xs text-slate-400">{fmtDate(r.at, true)}</div></td>
                  <td className="table-td font-semibold">{businessById(r.reported)?.name}</td>
                  <td className="table-td">{businessById(r.reporter)?.name}</td>
                  <td className="table-td"><div className="font-medium">{r.reason}</div><div className="max-w-xs truncate text-xs text-slate-500">{r.details}</div></td>
                  <td className="table-td"><StatusChip status={r.status} /></td>
                  <td className="table-td">
                    <div className="flex flex-wrap gap-1">
                      <button className="btn-ghost px-2 py-1 text-xs" onClick={() => setReview(r)}><Eye size={14} /> Review</button>
                      {r.status === 'Open' && <>
                        {r.reviewId && <Link to="/admin/reviews?type=b2b" className="btn-outline px-2 py-1 text-xs"><Star size={13} /> Open in Reviews</Link>}
                        <button className="btn-outline px-2 py-1 text-xs" onClick={() => act(r, 'Warned', 'Warning sent to the business')}>Warn</button>
                        <button className="btn-danger px-2 py-1 text-xs" onClick={() => act(r, 'Suspended', 'B2B access suspended')}>Suspend B2B</button>
                        <button className="btn-ghost px-2 py-1 text-xs" onClick={() => act(r, 'Dismissed', 'Report dismissed')}>Dismiss</button>
                      </>}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>
      <Panel title="Business subscribers">
        <div className="grid gap-3 p-5 sm:grid-cols-2 xl:grid-cols-3">
          {members.map((b) => (
            <div key={b.id} className="flex items-center gap-3 rounded-xl border border-slate-100 p-3">
              <BizAvatar biz={b} size="h-10 w-10 text-lg" />
              <div className="min-w-0 flex-1"><div className="truncate font-semibold">{b.name}</div><div className="text-xs text-slate-500">{b.type} · {b.district}</div></div>
              <div className="text-right text-xs"><StatusChip status={subOf(b.id).status === 'active' ? 'Active' : 'Expired'} /><div className="mt-0.5 text-slate-400">{subOf(b.id).expires && fmtDate(subOf(b.id).expires)}</div></div>
            </div>
          ))}
        </div>
      </Panel>
      <Modal open={!!review} onClose={() => setReview(null)} title={review ? `Review ${review.id}` : ''} wide>
        {review && (() => {
          const conv = conversations.find((c) => [review.reporter, review.reported].includes(ME) && c.with === (review.reporter === ME ? review.reported : review.reporter))
          return (
            <div className="space-y-4 text-sm">
              <div className="flex items-start gap-2 rounded-xl bg-sun-50 p-3 text-sun-600 ring-1 ring-sun-200"><ShieldAlert size={16} className="mt-0.5 shrink-0" /> B2B conversations are private. Authorised trust & safety staff can open them only to investigate a report — this access is recorded in the audit log.</div>
              <div><b>{businessById(review.reporter)?.name}</b> reported <b>{businessById(review.reported)?.name}</b>: {review.reason}</div>
              <p className="rounded-xl bg-slate-50 p-3 text-slate-600">{review.details}</p>
              {review.reviewId && (() => { const rv = reviews.find((x) => x.id === review.reviewId); return rv && <div className="rounded-xl p-3 ring-1 ring-sun-200"><div className="text-xs font-semibold text-slate-500">Reported review on {businessById(rv.about)?.name} {rv.hidden && '· hidden'}</div><Stars value={rv.rating} size={12} /><p className="mt-1">{rv.text}</p><div className="mt-1 text-xs text-slate-400">Order {rv.orderId}</div></div> })()}
              {conv ? (
                <div className="max-h-72 space-y-2 overflow-y-auto rounded-xl ring-1 ring-slate-100 p-3">
                  {conv.messages.map((m) => <div key={m.id} className="text-xs"><b>{m.from === 'system' ? 'System' : businessById(m.from)?.name}</b> <span className="text-slate-400">{fmtTime(m.at)}</span>: {m.text ?? (m.quote ? `Quotation ${m.quote.id} (${money(quoteTotal(m.quote))})` : m.inquiry ? `Inquiry: ${m.inquiry.items[0].qty} × ${m.inquiry.items[0].name}` : m.file ? `File: ${m.file.name}` : 'Product listing')}</div>)}
                </div>
              ) : <p className="text-slate-500">The conversation is held on the participants' accounts (not available in this demo).</p>}
            </div>
          )
        })()}
      </Modal>
    </div>
  )
}

'use client'
// Parts that the wholesale pages share.
import { useRef, useState } from 'react'
import { BadgeCheck, Ban, Crown, Flag, MapPin, MessageCircleReply, Star, Undo2 } from 'lucide-react'
import { NotHere, Problem } from '@/components/finance'
import LoginGate from '@/components/LoginGate'
import { Wait, NEWS } from '@/components/order'
import { ReportReviewModal, STAR_WORDS, StarInput } from '@/components/reviews'
import { StoreLogo } from '@/components/shop'
import { useSite } from '@/components/SiteData'
import { EmptyState, Modal, Stars } from '@/components/ui'
import { VerifiedTick } from '@/components/verification'
import { fmtDate, useApp } from '@/context/AppContext'
import { rs } from '@/lib/product'
import { Link } from '@/lib/router'
import { pick } from '@/lib/site'
import { amount, REPORT_REASONS, typeName } from '@/lib/wholesale'
import { problemText, useSellerApplicationQuery } from '@/store/api'
import { useB2bProfileQuery, useBusinessReviewsQuery, useReplyBusinessReviewMutation, useReportBusinessMutation, useReportBusinessReviewMutation, useReviewBusinessMutation, useSetBlockedMutation } from '@/store/wholesale'

/** Runs one thing at a time, also when a button is clicked twice. */
export function useOnce() {
  const busy = useRef(false)
  return (work) => async (...args) => {
    if (busy.current) return
    busy.current = true
    try { await work(...args) } finally { busy.current = false }
  }
}

function Approved({ children }) {
  const { data, error, refetch } = useB2bProfileQuery(undefined, NEWS) // a plan can start or end while the website is open
  if (data) return children
  const code = error?.data?.code
  if (code === 'NO_APPLICATION' || code === 'NOT_APPROVED') return <EmptyState emoji="🤝" title={code === 'NOT_APPROVED' ? 'We did not approve your business yet' : 'Wholesale is for businesses'} text="First tell us about your business. A hotel or a restaurant that only buys can join too." action={<Link to="/sell/register" className="btn-primary">{code === 'NOT_APPROVED' ? 'See your application' : 'Register your business'}</Link>} />
  return <NotHere error={error} retry={refetch} />
}
/** Every business that ApePola approved, with a shop or without one. The backend checks this again every time. */
export const BusinessGate = ({ path, children }) => <LoginGate path={path} text="Log in with the account of your business."><Approved>{children}</Approved></LoginGate>

/** Instead of a page that needs an active Business plan (B2B-01). */
export function PlanNeeded() {
  const { data: app } = useSellerApplicationQuery()
  if (!app) return <Wait />
  const hidden = app.plan?.name === 'business'
  return (
    <div className="card flex flex-col items-center p-8 text-center sm:p-10">
      <span className="grid h-14 w-14 place-items-center rounded-2xl bg-sun-100 text-sun-600"><Crown /></span>
      <h1 className="mt-4 text-xl font-extrabold">{hidden ? 'Wholesale waits for your documents' : 'This is part of the Business plan'}</h1>
      <p className="mt-2 max-w-lg text-sm text-slate-600">{hidden ? 'Your plan is paid, but customers can’t see your shop now. After we accept your documents, wholesale works again too.' : 'Find suppliers and business buyers, chat with them, and agree on prices. ApePola takes no commission from wholesale orders. Your old chats and orders stay open without the plan.'}</p>
      <Link to={hidden ? '/sell/register' : '/seller/subscription'} className="btn-primary mt-5">{hidden ? 'See your documents' : 'See the Business plan'}</Link>
    </div>
  )
}
/** For pages that show nothing without an active plan. */
export function PlanGate({ path, children }) {
  return <BusinessGate path={path}><Active>{children}</Active></BusinessGate>
}
const Active = ({ children }) => (useB2bProfileQuery().data.isActive ? children : <PlanNeeded />)

export const BizLogo = ({ biz, className = 'h-11 w-11 rounded-xl text-lg' }) => <StoreLogo store={biz} className={className} />
export const BizRating = ({ biz }) => (biz.reviews ? <span className="inline-flex items-center gap-1 text-xs"><Star size={13} className="fill-sun-400 text-sun-400" /><b className="text-slate-800">{biz.rating}</b><span className="text-slate-500">({biz.reviews} review{biz.reviews === 1 ? '' : 's'})</span></span> : <span className="text-xs text-slate-500">No reviews yet</span>)
export function BizLine({ biz }) {
  const { lang } = useApp()
  const site = useSite()
  return <span className="flex flex-wrap items-center gap-x-2 text-xs text-slate-500"><span>{typeName(biz.type)}</span><span className="flex items-center gap-0.5"><MapPin size={11} />{site.districtName(biz.districtId, lang)}</span></span>
}
/** The name with its badge. Without an active plan there is no page behind it. */
export function BizName({ biz, link = true, className = '' }) {
  const name = <><span className="min-w-0 break-words">{biz.name}</span><VerifiedTick level={biz.badge} size={14} /></>
  return link ? <Link to={`/seller/b2b/${biz.id}`} className={`inline-flex min-w-0 items-center gap-1 font-bold hover:text-brand-700 hover:underline ${className}`}>{name}</Link> : <span className={`inline-flex min-w-0 items-center gap-1 font-bold ${className}`}>{name}</span>
}

export function DistrictSelect({ label, empty = 'Choose', ...props }) {
  const { lang } = useApp()
  const site = useSite()
  const select = <select aria-label={label} className="input" {...props}><option value="">{empty}</option>{site.provinces.map((p) => <optgroup key={p.id} label={pick(p.name, lang)}>{p.districts.map((d) => <option key={d.id} value={d.id}>{pick(d.name, lang)}</option>)}</optgroup>)}</select>
  return props.required ? <label className="block"><span className="label">{label}</span>{select}</label> : select
}

/** `action(offer)` fills the last column. */
export function OffersTable({ offers, action }) {
  const { lang } = useApp()
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[720px]">
        <thead><tr>{['Product', 'Smallest order', 'Wholesale price', 'Time to make', 'Most in a month', 'What can change'].map((x) => <th key={x} className="table-th">{x}</th>)}<th className="table-th"><span className="sr-only">Action</span></th></tr></thead>
        <tbody className="divide-y divide-slate-100">
          {offers.map((o) => (
            <tr key={o.id} data-offer={pick(o.name)} className={o.isHidden ? 'bg-slate-50 text-slate-500' : ''}>
              <td className="table-td"><div className="flex items-center gap-3">{o.imageUrl ? <img src={o.imageUrl} alt="" loading="lazy" className="h-10 w-10 shrink-0 rounded-lg object-cover" /> : <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-slate-100" aria-hidden="true">📦</span>}<span className="font-semibold">{pick(o.name, lang)}</span></div></td>
              <td className="table-td">{amount(o.minQty, o.unit)}</td>
              <td className="table-td"><div className="space-y-0.5 whitespace-nowrap text-xs">{o.tiers.map((t) => <div key={t.minQty}><b className="text-brand-800">{rs(t.unitPrice)}</b> <span className="text-slate-500">for {t.minQty.toLocaleString('en-LK')}+</span></div>)}</div></td>
              <td className="table-td">{o.productionDays ? `${o.productionDays} day${o.productionDays === 1 ? '' : 's'}` : 'Ready now'}</td>
              <td className="table-td">{o.monthlyCapacity ? amount(o.monthlyCapacity, o.unit) : '—'}</td>
              <td className="table-td max-w-xs text-xs">{o.customisation || '—'}</td>
              <td className="table-td">{action?.(o)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

/** Tells ApePola about a business. `chatId` lets our staff read that chat while they handle the report (B2B-08). */
export function ReportBusiness({ biz, chatId, blocked, onClose }) {
  const { toast } = useApp()
  const once = useOnce()
  const [report, { isLoading, error }] = useReportBusinessMutation()
  const [block] = useSetBlockedMutation()
  const [reason, setReason] = useState('')
  const [also, setAlso] = useState(!blocked)
  const submit = once(async () => {
    const text = reason.trim()
    if (!text) return
    if ((await report({ id: biz.id, reason: text, conversationId: chatId })).error) return
    const no = also && !blocked ? (await block({ id: biz.id, on: true })).error : null
    toast(no ? 'We got your report, but we could not block this business.' : 'We got your report', no ? 'error' : undefined)
    onClose()
  })
  return (
    <Modal open onClose={onClose} title={`Report ${biz.name}`}>
      <form onSubmit={(e) => { e.preventDefault(); submit() }} className="space-y-4">
        <label className="block"><span className="label">What happened?</span><textarea required rows={4} maxLength={500} className="input" value={reason} onChange={(e) => setReason(e.target.value)} /></label>
        <div className="flex flex-wrap gap-1.5">{REPORT_REASONS.map((r) => <button key={r} type="button" onClick={() => setReason((old) => (old.includes(r) ? old : `${old.trim()} ${r}`.trim()))} className="chip bg-slate-100 text-slate-600 hover:bg-brand-50">{r}</button>)}</div>
        {!blocked && <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="accent-brand-600" checked={also} onChange={(e) => setAlso(e.target.checked)} /> Also block this business</label>}
        <p className="text-xs text-slate-500">{chatId ? 'Our staff can read this chat only while they check your report. We write down every time that they look.' : 'To show us a chat, open the chat and report from there.'}</p>
        <Problem error={error} />
        <div className="flex justify-end gap-2"><button type="button" className="btn-ghost" onClick={onClose}>Cancel</button><button disabled={isLoading} className="btn-danger"><Flag size={15} /> Send report</button></div>
      </form>
    </Modal>
  )
}
export function BlockButton({ biz, blocked, className = 'btn-ghost', short = false }) {
  const { toast } = useApp()
  const once = useOnce()
  const [set, { isLoading }] = useSetBlockedMutation()
  const [asking, setAsking] = useState(false)
  const change = once(async () => {
    const { error } = await set({ id: biz.id, on: !blocked })
    if (error) return toast(problemText(error), 'error')
    toast(blocked ? `You can write to ${biz.name} again` : `${biz.name} is blocked`)
    setAsking(false)
  })
  const label = blocked ? 'Unblock' : 'Block'
  return (
    <>
      <button type="button" disabled={isLoading} aria-label={`${label} ${biz.name}`} title={label} onClick={() => (blocked ? change() : setAsking(true))} className={`${className} ${blocked ? '' : 'text-rose-600'}`}>{blocked ? <Undo2 size={16} /> : <Ban size={16} />}{!short && ` ${label}`}</button>
      <Modal open={asking} onClose={() => setAsking(false)} title={`Block ${biz.name}?`}>
        <p className="text-sm text-slate-600">You will not find each other, and nobody can send new messages. Your old chat stays, and orders that you already agreed on continue. You can unblock them at any time.</p>
        <div className="mt-5 flex justify-end gap-2"><button type="button" className="btn-ghost" onClick={() => setAsking(false)}>Cancel</button><button type="button" disabled={isLoading} className="btn-danger" onClick={change}><Ban size={15} /> Block</button></div>
      </Modal>
    </>
  )
}

function Reply({ r }) {
  const { toast } = useApp()
  const once = useOnce()
  const [reply, { isLoading, error }] = useReplyBusinessReviewMutation()
  const [text, setText] = useState(null)
  if (text === null) return <button type="button" className="btn-outline mt-3 px-3 py-1.5 text-xs" onClick={() => setText('')}><MessageCircleReply size={14} /> Answer</button>
  const send = once(async () => { if (text.trim() && !(await reply({ id: r.id, text: text.trim() })).error) toast('Other businesses can read your answer now') })
  return (
    <form className="mt-3 space-y-2" onSubmit={(e) => { e.preventDefault(); send() }}>
      <label className="block"><span className="label">Your answer</span><textarea autoFocus required rows={2} maxLength={2000} className="input text-sm" value={text} onChange={(e) => setText(e.target.value)} /></label>
      <p className="text-xs text-slate-500">You can answer only once, and you cannot change it later.</p>
      <Problem error={error} />
      <div className="flex gap-2"><button disabled={isLoading} className="btn-primary px-3 py-1.5 text-xs">Post answer</button><button type="button" className="btn-ghost px-3 py-1.5 text-xs" onClick={() => setText(null)}>Cancel</button></div>
    </form>
  )
}
/** What other businesses wrote after a delivered wholesale order. */
export function BusinessReviews({ id, name, mine = false }) {
  const { toast } = useApp()
  const [page, setPage] = useState(1)
  const { data, error, refetch } = useBusinessReviewsQuery({ id, page, size: 10 }, { refetchOnMountOrArgChange: true })
  const [report] = useReportBusinessReviewMutation()
  const [bad, setBad] = useState(null)
  const send = async (reason, details) => {
    const { error: no } = await report({ id: bad.id, reason: [reason, details].filter(Boolean).join(': ').slice(0, 500) })
    toast(no ? problemText(no) : 'Review reported to our team', no ? 'error' : undefined)
  }
  if (!data) return <NotHere error={error} retry={refetch} />
  return (
    <section className="card p-5">
      <h2 className="font-bold">{mine ? 'Reviews about your business' : 'Reviews from other businesses'}</h2>
      {!data.total && <p className="mt-2 text-sm text-slate-500">No reviews yet. Only a business with a delivered wholesale order {mine ? 'from or to you' : `with ${name}`} can write one.</p>}
      <div className="divide-y divide-slate-100">
        {data.items.map((r) => (
          <article key={r.id} data-review={r.id} className="py-4">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1"><b>{r.by.name}</b><span className="text-xs text-slate-500">{typeName(r.by.type)}</span><span className="chip gap-1 bg-brand-50 text-brand-700"><BadgeCheck size={11} /> Real order</span><time dateTime={r.createdAt} className="ml-auto text-xs text-slate-500">{fmtDate(r.createdAt)}</time></div>
            <Stars value={r.rating} size={13} />
            <p className={`mt-1 whitespace-pre-line break-words text-sm ${r.text ? 'text-slate-700' : 'text-slate-500'}`}>{r.text || 'Only stars, no words.'}</p>
            {r.reply && <div className="mt-3 rounded-xl bg-brand-50 p-3 text-sm"><b className="text-brand-800">Answer from {mine ? 'you' : name}</b><p className="whitespace-pre-line break-words">{r.reply}</p></div>}
            {mine && !r.reply && <Reply r={r} />}
            <button type="button" className="mt-2 block text-xs text-slate-500 hover:text-rose-600" onClick={() => setBad(r)}>Report review</button>
          </article>
        ))}
      </div>
      {data.total > data.size && <div className="flex items-center justify-center gap-3 text-sm"><button type="button" className="btn-outline px-3 py-1.5" disabled={page === 1} onClick={() => setPage(page - 1)}>Newer</button><button type="button" className="btn-outline px-3 py-1.5" disabled={page * data.size >= data.total} onClick={() => setPage(page + 1)}>Older</button></div>}
      {bad && <ReportReviewModal review={bad} onReport={send} onClose={() => setBad(null)} />}
    </section>
  )
}
/** One review for each side of a delivered order (B2B-15). */
export function WriteBusinessReview({ order: o, onClose }) {
  const { toast } = useApp()
  const once = useOnce()
  const [write, { isLoading, error }] = useReviewBusinessMutation()
  const [rating, setRating] = useState(0)
  const [text, setText] = useState('')
  const [noStars, setNoStars] = useState(false)
  const send = once(async () => {
    if (!rating) return setNoStars(true)
    if ((await write({ id: o.id, rating, text: text.trim() || undefined })).error) return
    toast('Thank you! Other businesses can read it now.')
    onClose()
  })
  return (
    <Modal open onClose={onClose} title={`How was it with ${o.with.name}?`}>
      <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); send() }}>
        <div className="text-center"><StarInput value={rating} onChange={(v) => { setRating(v); setNoStars(false) }} size={34} label="Stars" /><div className="h-5 text-sm font-semibold text-sun-600" aria-live="polite">{STAR_WORDS[rating]}</div></div>
        <label className="block"><span className="label">Your review (if you want)</span><textarea rows={4} maxLength={2000} className="input" placeholder={o.as === 'supplier' ? 'Was the order clear? Did they pay on time?' : 'How were the products, the packing and the delivery?'} value={text} onChange={(e) => setText(e.target.value)} /></label>
        <Problem error={error}>{noStars && 'Choose the stars first.'}</Problem>
        <p className="text-xs text-slate-500">Other businesses can read it with the name of your business. You can write one for each order, and you cannot change it later.</p>
        <button disabled={isLoading} className="btn-primary w-full">{isLoading ? 'Sending…' : 'Post review'}</button>
      </form>
    </Modal>
  )
}

'use client'
// Review building blocks shared by the customer, seller and B2B screens.
import { useState } from 'react'
import { Flag, MessageCircle, MessageCircleReply, ShieldCheck, Star } from 'lucide-react'
import { useApp, fmtDate } from '@/context/AppContext'
import { useReviews } from '@/context/ReviewsContext'
import { productById, sellerById } from '@/data/catalog'
import { Modal, Stars } from '@/components/ui'

export const STAR_WORDS = ['', 'Poor', 'Below expectations', 'OK', 'Good', 'Excellent']
/** Why a review may be reported or hidden. A low rating alone is never a reason. */
export const REVIEW_REASONS = ['Fake review / no real order', 'Abusive or offensive language', 'Contains private information', 'About a different product or business', 'Advertising or spam', 'Other']

export function StarInput({ value, onChange, size = 26, label }) {
  const [hover, setHover] = useState(0)
  return (
    <span className="inline-flex" role="radiogroup" aria-label={label} onMouseLeave={() => setHover(0)}>
      {[1, 2, 3, 4, 5].map((i) => (
        <button key={i} type="button" role="radio" aria-checked={value === i} aria-label={`${i} star${i > 1 ? 's' : ''}`} onMouseEnter={() => setHover(i)} onClick={() => onChange(i)} className="p-0.5">
          <Star size={size} className={i <= (hover || value) ? 'fill-sun-400 text-sun-400' : 'fill-slate-100 text-slate-300'} />
        </button>
      ))}
    </span>
  )
}

/** `onReport(reason, details)`. Render it only while a review is being reported. */
export function ReportReviewModal({ review, onReport, onClose }) {
  const [reason, setReason] = useState(REVIEW_REASONS[0])
  const [details, setDetails] = useState('')
  return (
    <Modal open onClose={onClose} title="Report this review">
      <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); onReport(reason, details.trim()); onClose() }}>
        <div className="rounded-xl bg-slate-50 p-3 text-sm text-slate-600"><Stars value={review.rating} size={12} /> {review.text && `“${review.text}”`}</div>
        <div><label className="label" htmlFor="rr-reason">Reason</label><select id="rr-reason" className="input" value={reason} onChange={(e) => setReason(e.target.value)}>{REVIEW_REASONS.map((r) => <option key={r}>{r}</option>)}</select></div>
        <div><label className="label" htmlFor="rr-details">Details (optional)</label><textarea id="rr-details" rows={2} className="input" value={details} onChange={(e) => setDetails(e.target.value)} /></div>
        <p className="text-xs text-slate-500">Our team checks every report. Honest reviews stay, even when the rating is low.</p>
        <div className="flex justify-end gap-2"><button type="button" className="btn-ghost" onClick={onClose}>Cancel</button><button className="btn-danger"><Flag size={15} /> Report review</button></div>
      </form>
    </Modal>
  )
}

/** Customer review form for one product in a delivered suborder. */
export function WriteReviewModal({ suborder, product, onClose }) {
  const { addReview } = useReviews()
  const [rating, setRating] = useState(0)
  const [text, setText] = useState('')
  const [err, setErr] = useState('')
  const submit = (e) => {
    e.preventDefault()
    if (!rating) return setErr('Choose a star rating.')
    addReview(suborder, product.id, { rating, text: text.trim() })
    onClose()
  }
  return (
    <Modal open onClose={onClose} title={`Review ${product.name}`}>
      <form className="space-y-4" onSubmit={submit}>
        <div className="text-center"><StarInput value={rating} onChange={(v) => { setRating(v); setErr('') }} size={34} label="Star rating" /><div className="h-5 text-sm font-semibold text-sun-600">{STAR_WORDS[rating]}</div></div>
        <div><label className="label" htmlFor="wr-text">Your review (optional)</label><textarea id="wr-text" className="input" rows={4} maxLength={1000} placeholder="How was the product, packing and delivery?" value={text} onChange={(e) => setText(e.target.value)} /></div>
        {err && <p role="alert" className="text-sm text-rose-600">{err}</p>}
        <p className="text-xs text-slate-500">Everyone can see your review with your first name. You can review each purchase once.</p>
        <button className="btn-primary w-full">Post review</button>
      </form>
    </Modal>
  )
}

/** One customer review. `sellerView` lets the shop owner reply; `showProduct` names the product. */
export function CustomerReview({ r, showProduct = false, sellerView = false, className = 'card p-5' }) {
  const { user, toast } = useApp()
  const { replyReview, reportReview } = useReviews()
  const [reporting, setReporting] = useState(false)
  const [replying, setReplying] = useState(false)
  const [reply, setReply] = useState('')
  const store = sellerById(r.sellerId)
  const reporter = sellerView ? store.name : user?.name
  return (
    <div className={className}>
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-brand-100 font-bold text-brand-700">{r.user[0]}</span>
          <div>
            <div className="flex flex-wrap items-center gap-1.5 font-semibold text-slate-800">{r.user} <span className="chip bg-brand-50 text-brand-700"><ShieldCheck size={11} /> Verified purchase</span></div>
            <Stars value={r.rating} size={12} />
          </div>
        </div>
        <span className="shrink-0 text-xs text-slate-400">{fmtDate(r.at)}</span>
      </div>
      {showProduct && <div className="mt-2 text-xs text-slate-500">{productById(r.productId)?.name}</div>}
      <p className={`mt-3 ${r.text ? 'text-slate-600' : 'text-sm text-slate-400'}`}>{r.text || 'Rated without a comment.'}</p>
      {r.reply && (
        <div className="mt-3 rounded-xl bg-brand-50 p-3 text-sm">
          <div className="mb-1 flex items-center gap-1 font-semibold text-brand-800"><MessageCircle size={14} /> Response from {store.name}</div>
          <p className="text-brand-900/80">{r.reply.text}</p>
        </div>
      )}
      {replying && (
        <form className="mt-3 space-y-2" onSubmit={(e) => { e.preventDefault(); if (reply.trim()) { replyReview(r.id, reply.trim()); setReplying(false) } }}>
          <textarea autoFocus aria-label="Public reply" className="input py-2 text-sm" rows={2} maxLength={500} placeholder="Write a public reply…" value={reply} onChange={(e) => setReply(e.target.value)} />
          <div className="flex gap-2"><button className="btn-primary px-3 py-1.5 text-xs" disabled={!reply.trim()}>Post reply</button><button type="button" className="btn-ghost px-3 py-1.5 text-xs" onClick={() => setReplying(false)}>Cancel</button></div>
        </form>
      )}
      <div className="mt-3 flex items-center gap-4 text-xs">
        {sellerView && !r.reply && !replying && <button className="flex items-center gap-1 font-semibold text-brand-700" onClick={() => setReplying(true)}><MessageCircleReply size={13} /> Reply</button>}
        {r.by === 'me' && !sellerView
          ? <span className="text-slate-400">Your review</span>
          : <button className="text-slate-400 hover:text-rose-600" onClick={() => (reporter ? setReporting(true) : toast('Please sign in to report a review', 'error'))}>Report review</button>}
      </div>
      {reporting && <ReportReviewModal review={r} onReport={(reason, details) => reportReview(r.id, reason, details, reporter)} onClose={() => setReporting(false)} />}
    </div>
  )
}

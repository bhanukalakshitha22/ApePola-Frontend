'use client'
// Review building blocks shared by the customer, seller and B2B screens.
import { useRef, useState } from 'react'
import { Flag, Star } from 'lucide-react'
import { useApp } from '@/context/AppContext'
import { Modal, Stars } from '@/components/ui'
import { pick } from '@/lib/site'
import { problemText, useWriteReviewMutation } from '@/store/api'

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

/** The review form for one product of a delivered parcel. `item` has parcelId, productId and name. */
export function WriteReviewModal({ item, onClose }) {
  const { lang, toast } = useApp()
  const [write, { isLoading, error }] = useWriteReviewMutation()
  const [rating, setRating] = useState(0)
  const [text, setText] = useState('')
  const [noStars, setNoStars] = useState(false)
  const sent = useRef(false)
  const submit = async (e) => {
    e.preventDefault()
    if (!rating) return setNoStars(true)
    if (sent.current) return
    sent.current = true
    const done = await write({ parcelId: item.parcelId, productId: item.productId, rating, text: text.trim() || undefined })
    sent.current = false
    if (done.error) return
    toast('Thank you! Your review shows on the product page in about a minute.')
    onClose()
  }
  return (
    <Modal open onClose={onClose} title={`Review ${pick(item.name, lang)}`}>
      <form className="space-y-4" onSubmit={submit}>
        <div className="text-center"><StarInput value={rating} onChange={(v) => { setRating(v); setNoStars(false) }} size={34} label="Stars" /><div className="h-5 text-sm font-semibold text-sun-600" aria-live="polite">{STAR_WORDS[rating]}</div></div>
        <label className="block"><span className="label">Your review (if you want)</span><textarea className="input" rows={4} maxLength={2000} placeholder="How was the product, the packing and the delivery?" value={text} onChange={(e) => setText(e.target.value)} /></label>
        {(noStars || error) && <p role="alert" className="text-sm text-rose-700">{noStars ? 'Choose the stars first.' : problemText(error)}</p>}
        <p className="text-xs text-slate-500">Everyone can read it, with your first name only. You can write one review for each purchase, and you cannot change it later.</p>
        <button className="btn-primary w-full" disabled={isLoading}>{isLoading ? 'Sending…' : 'Post review'}</button>
      </form>
    </Modal>
  )
}

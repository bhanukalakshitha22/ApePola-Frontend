'use client'
// Admin: check customer (B2C) and business (B2B) reviews. An admin can hide a review or show it again,
// always with a reason and a record, but can never edit the words or stars.
import { useState } from 'react'
import { Eye, EyeOff, Flag, Search, Star } from 'lucide-react'
import { useApp, fmtDate } from '@/context/AppContext'
import { useReviews } from '@/context/ReviewsContext'
import { useB2B } from '@/context/B2BContext'
import { businessById } from '@/data/b2b'
import { productById, sellerById } from '@/data/catalog'
import { EmptyState, Modal, StatCard, Stars } from '@/components/ui'
import { REVIEW_REASONS } from '@/components/reviews'

const TYPES = [['b2c', 'Customer reviews (B2C)'], ['b2b', 'Business reviews (B2B)']]

/** Both kinds of review in one shape, so the page has a single list. */
function useModeration(type) {
  const b2c = useReviews()
  const b2b = useB2B()
  const source = type === 'b2c' ? b2c : b2b
  const rows = source.reviews.map((r) => ({
    ...r,
    ...(type === 'b2c'
      ? { author: r.user, about: sellerById(r.sellerId).name, item: productById(r.productId).name }
      : { author: businessById(r.by).name, about: businessById(r.about).name, item: r.items }),
    reports: source.reports
      .filter((x) => x.reviewId === r.id && x.status === 'Open')
      .map((x) => ({ ...x, reporter: type === 'b2c' ? x.reporter : businessById(x.reporter).name })),
  }))
  const name = (r) => `${type === 'b2c' ? 'customer' : 'B2B'} review by ${r.author} about ${r.about} (${r.orderId})`
  return {
    rows,
    log: b2c.log.filter((x) => (x.area ?? 'reviews') === 'reviews'),
    hide: (r, reason, note) => {
      source.setReviewHidden(r.id, { reason, note, by: b2c.admin, at: new Date().toISOString() })
      source.resolveReviewReports(r.id, 'Review hidden')
      b2c.record(`Hid ${name(r)}. Reason: ${reason}${note ? `. ${note}` : ''}`)
    },
    show: (r) => { source.setReviewHidden(r.id, null); b2c.record(`Showed again ${name(r)}`) },
    keep: (r) => { source.resolveReviewReports(r.id, 'Dismissed'); b2c.record(`Kept ${name(r)} after a report`) },
  }
}

export function AdminReviews({ initialType }) {
  const { toast } = useApp()
  const [type, setType] = useState(initialType)
  const [q, setQ] = useState('')
  const [stars, setStars] = useState('')
  const [status, setStatus] = useState('all')
  const [hiding, setHiding] = useState(null)
  const { rows, log, hide, show, keep } = useModeration(type)

  const tests = { all: () => true, reported: (r) => r.reports.length > 0, shown: (r) => !r.hidden, hidden: (r) => !!r.hidden }
  const list = rows
    .filter(tests[status])
    .filter((r) => !stars || (stars === 'low' ? r.rating <= 2 : r.rating === +stars))
    .filter((r) => `${r.author} ${r.about} ${r.item} ${r.text} ${r.orderId}`.toLowerCase().includes(q.trim().toLowerCase()))
    .sort((a, b) => !!b.reports.length - !!a.reports.length || b.at.localeCompare(a.at))
  const count = (key) => rows.filter(tests[key]).length

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2" role="group" aria-label="Review type">
        {TYPES.map(([k, l]) => <button key={k} aria-pressed={type === k} onClick={() => { setType(k); setStatus('all') }} className={`btn ${type === k ? 'bg-brand-600 text-white' : 'bg-white text-slate-600 ring-1 ring-slate-200'}`}>{l}</button>)}
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard icon={Star} label="Written reviews" value={rows.length} />
        <StatCard icon={Flag} label="Reported, waiting for a decision" value={count('reported')} tone="rose" />
        <StatCard icon={EyeOff} label="Hidden" value={count('hidden')} tone="sun" />
      </div>

      <div className="card">
        <div className="flex flex-wrap items-center gap-3 border-b border-slate-100 p-4">
          <div className="relative min-w-56 flex-1">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input className="input pl-9" aria-label="Search reviews" placeholder="Search by name, product, order or words…" value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
          <select className="input w-auto" aria-label="Stars" value={stars} onChange={(e) => setStars(e.target.value)}>
            <option value="">All stars</option><option value="low">Low (1–2 stars)</option>{[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} star{n > 1 && 's'}</option>)}
          </select>
          <select className="input w-auto" aria-label="Status" value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="all">All reviews</option><option value="reported">Reported</option><option value="shown">Shown</option><option value="hidden">Hidden</option>
          </select>
        </div>
        {list.length === 0 ? <EmptyState emoji="⭐" title="No reviews match" text="Try another search or filter." /> : (
          <div className="divide-y divide-slate-100">
            {list.map((r) => (
              <article key={r.id} className="flex flex-col gap-3 p-5 lg:flex-row lg:items-start lg:justify-between lg:gap-8">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Stars value={r.rating} size={14} />
                    <span className="font-semibold text-slate-800">{r.author}</span>
                    <span className="text-sm text-slate-500">about <b className="font-semibold text-slate-700">{r.about}</b></span>
                    {r.hidden && <span className="chip bg-slate-200 text-slate-600"><EyeOff size={11} /> Hidden</span>}
                  </div>
                  <div className="mt-0.5 text-xs text-slate-500">{r.item} · Order {r.orderId} · {fmtDate(r.at)}</div>
                  <p className={`mt-2 text-sm ${r.text ? 'text-slate-700' : 'text-slate-400'}`}>{r.text || 'Rated without a comment.'}</p>
                  {r.reply && <p className="mt-2 rounded-xl bg-slate-50 p-3 text-sm text-slate-600"><b>Reply:</b> {r.reply.text}</p>}
                  {r.reports.map((x) => <div key={x.id} className="mt-2 rounded-xl bg-rose-50 p-3 text-sm text-rose-800"><b><Flag size={12} className="mr-1 inline" />Reported by {x.reporter}: {x.reason.replace(/^Review: /, '')}</b>{x.details && <p className="mt-0.5">{x.details}</p>}</div>)}
                  {r.hidden && <p className="mt-2 text-xs text-slate-500">Hidden{r.hidden.by && ` by ${r.hidden.by} on ${fmtDate(r.hidden.at, true)}`}. Reason: {r.hidden.reason ?? 'not recorded'}{r.hidden.note && `. ${r.hidden.note}`}</p>}
                </div>
                <div className="flex shrink-0 flex-wrap gap-2">
                  {r.hidden
                    ? <button className="btn-outline px-3 py-1.5 text-xs" onClick={() => { show(r); toast('Review is shown again') }}><Eye size={14} /> Show again</button>
                    : <>
                      {r.reports.length > 0 && <button className="btn-outline px-3 py-1.5 text-xs" onClick={() => { keep(r); toast('Review kept. The report is closed.') }}>Keep review</button>}
                      <button className="btn-danger px-3 py-1.5 text-xs" onClick={() => setHiding(r)}><EyeOff size={14} /> Hide</button>
                    </>}
                </div>
              </article>
            ))}
          </div>
        )}
      </div>

      <div className="card">
        <h3 className="border-b border-slate-100 px-5 py-4 font-bold text-slate-800">Moderation record</h3>
        {log.length === 0 ? <p className="p-5 text-sm text-slate-500">No decisions yet. Every review you hide, keep or show again is listed here.</p> : (
          <div className="max-h-80 divide-y divide-slate-100 overflow-y-auto">{log.map((a, i) => <div key={i} className="px-5 py-3 text-sm"><div className="text-slate-700">{a.action}</div><div className="text-xs text-slate-500">{a.who} · {fmtDate(a.at, true)}</div></div>)}</div>
        )}
      </div>

      {hiding && <HideModal review={hiding} onClose={() => setHiding(null)} onHide={(reason, note) => { hide(hiding, reason, note); setHiding(null); toast('Review hidden. It no longer counts in the rating.') }} />}
    </div>
  )
}

function HideModal({ review, onHide, onClose }) {
  const [reason, setReason] = useState('')
  const [note, setNote] = useState('')
  const needsNote = reason === 'Other'
  return (
    <Modal open onClose={onClose} title="Hide this review?">
      <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); onHide(reason, note.trim()) }}>
        <div className="rounded-xl bg-slate-50 p-3 text-sm text-slate-600"><Stars value={review.rating} size={12} /> <b>{review.author}</b>{review.text && `: “${review.text}”`}</div>
        <p className="rounded-xl bg-sun-50 p-3 text-sm text-slate-700 ring-1 ring-sun-200">Don&apos;t hide a review only because the rating is low. Honest bad reviews must stay.</p>
        <div><label className="label" htmlFor="hide-reason">Reason</label><select id="hide-reason" required className="input" value={reason} onChange={(e) => setReason(e.target.value)}><option value="">Select a reason</option>{REVIEW_REASONS.map((x) => <option key={x}>{x}</option>)}</select></div>
        <div><label className="label" htmlFor="hide-note">Note{needsNote ? '' : ' (optional)'}</label><textarea id="hide-note" rows={2} required={needsNote} className="input" value={note} onChange={(e) => setNote(e.target.value)} /></div>
        <div className="flex justify-end gap-2"><button type="button" className="btn-ghost" onClick={onClose}>Cancel</button><button className="btn-danger"><EyeOff size={15} /> Hide review</button></div>
      </form>
    </Modal>
  )
}

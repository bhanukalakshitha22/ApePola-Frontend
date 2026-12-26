'use client'
// An administrator keeps, hides or shows a review, always with a reason, but never changes its words or stars (REV-05 to REV-08).
import { useRef, useState } from 'react'
import { Eye, EyeOff, Flag, Search } from 'lucide-react'
import { StaffGate, Tabs } from '@/components/finance'
import { NEWS, Wait } from '@/components/order'
import { Pages } from '@/components/Pages'
import { REVIEW_REASONS } from '@/components/reviews'
import { EmptyState, Modal, Stars } from '@/components/ui'
import { fmtDate, useApp } from '@/context/AppContext'
import { Link, useSearchParams } from '@/lib/router'
import { problemText, useAllReviewsQuery, useDecideReviewMutation } from '@/store/api'

const TABS = [['reported', 'Reported'], ['all', 'All reviews'], ['hidden', 'Hidden']]
const DID = { keep: 'Kept', hide: 'Hidden', show: 'Shown again' }
const STEPS = {
  keep: { title: 'Keep this review?', button: 'Keep review', done: 'Kept. The reports are closed.', why: 'Why does it stay? Only administrators read this.' },
  show: { title: 'Show this review again?', button: 'Show again', done: 'Everyone can see it again', why: 'Why do we show it again? Only administrators read this.' },
  hide: { title: 'Hide this review?', button: 'Hide review', done: 'Hidden. It no longer counts in the stars.' },
}

function Decide({ step, review: r, onClose }) {
  const { toast } = useApp()
  const [decide, { isLoading, error }] = useDecideReviewMutation()
  const [reason, setReason] = useState('')
  const [note, setNote] = useState('')
  const sent = useRef(false)
  const s = STEPS[step]
  const hide = step === 'hide'
  const submit = async (e) => {
    e.preventDefault()
    const why = hide ? [reason !== 'Other' && `${reason}.`, note.trim()].filter(Boolean).join(' ') : note.trim()
    if (sent.current || !why) return
    sent.current = true
    const done = await decide({ kind: r.kind, id: r.id, step, reason: why })
    sent.current = false
    if (done.error) return
    toast(s.done)
    onClose()
  }
  return (
    <Modal open onClose={onClose} title={s.title}>
      <form className="space-y-4" onSubmit={submit}>
        <div className="max-h-40 overflow-y-auto break-words rounded-xl bg-slate-50 p-3 text-sm text-slate-600"><Stars value={r.rating} size={12} /> <b>{r.writer}</b>{r.text && `: “${r.text}”`}</div>
        {hide && <>
          <p className="rounded-xl bg-sun-50 p-3 text-sm ring-1 ring-sun-200">Never hide a review only because the stars are low. Honest bad reviews must stay.</p>
          <label className="block"><span className="label">Reason</span><select required className="input" value={reason} onChange={(e) => setReason(e.target.value)}><option value="">Choose a reason</option>{REVIEW_REASONS.map((x) => <option key={x}>{x}</option>)}</select></label>
        </>}
        <label className="block"><span className="label">{hide ? `Note${reason === 'Other' ? '' : ' (if you want)'}` : s.why}</span><textarea rows={2} maxLength={400} required={!hide || reason === 'Other'} className="input" value={note} onChange={(e) => setNote(e.target.value)} /></label>
        {hide && <p className="text-xs text-slate-500">{r.writer} gets a message with the reason and the note.</p>}
        {error && <p role="alert" className="text-sm text-rose-700">{problemText(error)}</p>}
        <div className="flex justify-end gap-2"><button type="button" className="btn-ghost" disabled={isLoading} onClick={onClose}>Cancel</button><button disabled={isLoading} className={hide ? 'btn-danger' : 'btn-primary'}>{s.button}</button></div>
      </form>
    </Modal>
  )
}

function Card({ r, onAsk }) {
  return (
    <article data-review={r.id} className="flex flex-col gap-3 p-5 lg:flex-row lg:items-start lg:justify-between lg:gap-8">
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <Stars value={r.rating} size={14} />
          <b className="break-words text-slate-800">{r.writer}</b>
          <span className="text-sm text-slate-500">about {r.slug ? <Link to={`/products/${r.slug}`} className="font-semibold text-brand-700 hover:underline">{r.about}</Link> : <b className="text-slate-700">{r.about}</b>}{r.shop && ` from ${r.shop}`}</span>
          {r.hiddenAt && <span className="chip bg-slate-200 text-slate-600"><EyeOff size={11} /> Hidden</span>}
        </div>
        <div className="mt-0.5 text-xs text-slate-500">{r.kind === 'business' ? 'Business review' : 'Customer review'} · {r.number} · {fmtDate(r.createdAt, true)}</div>
        <p className={`mt-2 whitespace-pre-line break-words text-sm ${r.text ? 'text-slate-700' : 'text-slate-500'}`}>{r.text || 'Stars without words.'}</p>
        {r.reply && <p className="mt-2 whitespace-pre-line break-words rounded-xl bg-slate-50 p-3 text-sm text-slate-600"><b>Answer:</b> {r.reply}</p>}
        {r.reports?.map((x) => <p key={x.at + x.by} className="mt-2 break-words rounded-xl bg-rose-50 p-3 text-sm text-rose-800"><Flag size={12} className="mr-1 inline" /><b>{x.by} reported it:</b> {x.reason}</p>)}
        {r.decisions && <ul className="mt-2 space-y-0.5 text-xs text-slate-500">{r.decisions.map((d) => <li key={d.at} className="break-words"><b>{DID[d.what]}</b> by {d.by}, {fmtDate(d.at, true)}: {d.reason}</li>)}</ul>}
      </div>
      <div className="flex shrink-0 flex-wrap gap-2">
        {r.hiddenAt ? <button className="btn-outline px-3 py-1.5 text-xs" onClick={() => onAsk('show', r)}><Eye size={14} /> Show again</button> : <>
          {r.reports && <button className="btn-outline px-3 py-1.5 text-xs" onClick={() => onAsk('keep', r)}>Keep</button>}
          <button className="btn-danger px-3 py-1.5 text-xs" onClick={() => onAsk('hide', r)}><EyeOff size={14} /> Hide</button>
        </>}
      </div>
    </article>
  )
}

function Reviews() {
  const [params, setParams] = useSearchParams()
  const [asking, setAsking] = useState(null)
  const show = TABS.some(([x]) => x === params.get('show')) ? params.get('show') : 'reported'
  const kind = ['customer', 'business'].includes(params.get('kind')) ? params.get('kind') : ''
  const stars = /^[1-5]$/.test(params.get('stars') ?? '') ? params.get('stars') : ''
  const q = params.get('q') ?? ''
  const page = Math.max(1, Number(params.get('page')) || 1)
  const { data, currentData, error, refetch } = useAllReviewsQuery({ ...(show !== 'all' && { state: show }), ...(kind && { kind }), ...(stars && { stars }), ...(q && { q }), page, size: 20 }, { ...NEWS, pollingInterval: 60_000 })
  /** A new choice starts at the first page. */
  const choose = (patch) => setParams(Object.entries({ show, kind, stars, q, ...patch }).filter(([k, v]) => v && !(k === 'show' && v === 'reported')))
  if (!data) return error ? <EmptyState emoji="🌧️" title="We can’t show this now" text={problemText(error)} action={<button className="btn-primary" onClick={refetch}>Try again</button>} /> : <Wait />
  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-extrabold">Reviews</h1>
      <Tabs label="Show reviews" tabs={TABS} value={show} counts={data.counts} onChange={(x) => choose({ show: x })} />
      <div className="flex flex-wrap gap-3">
        <form key={q} onSubmit={(e) => { e.preventDefault(); choose({ q: new FormData(e.target).get('q').trim() }) }} className="flex w-full max-w-md gap-2"><input name="q" defaultValue={q} maxLength={100} className="input" aria-label="Search reviews" placeholder="Name, product, order or words" /><button className="btn-outline" aria-label="Search"><Search size={16} /></button></form>
        <select className="input w-auto" aria-label="Who wrote it" value={kind} onChange={(e) => choose({ kind: e.target.value })}><option value="">Customers and businesses</option><option value="customer">Customers</option><option value="business">Businesses</option></select>
        <select className="input w-auto" aria-label="Stars" value={stars} onChange={(e) => choose({ stars: e.target.value })}><option value="">All stars</option>{[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} star{n > 1 && 's'}</option>)}</select>
      </div>
      {data.items.length ? <div className={`card divide-y divide-slate-100 ${currentData ? '' : 'opacity-60'}`} aria-busy={!currentData}>{data.items.map((r) => <Card key={r.id} r={r} onAsk={(step, review) => setAsking({ step, review })} />)}</div>
        : <EmptyState emoji="⭐" title={q || kind || stars ? 'Nothing found' : show === 'reported' ? 'No reported reviews' : 'No reviews here'} />}
      <Pages list={data} />
      {asking && <Decide {...asking} onClose={() => setAsking(null)} />}
    </div>
  )
}
export const AdminReviews = () => <StaffGate role="admin" path="/admin/reviews"><Reviews /></StaffGate>

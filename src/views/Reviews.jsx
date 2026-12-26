'use client'
import { useState } from 'react'
import { MessageCircle, Star } from 'lucide-react'
import { NEWS, Wait } from '@/components/order'
import { Pages } from '@/components/Pages'
import { WriteReviewModal } from '@/components/reviews'
import { ProductPicture } from '@/components/shop'
import { EmptyState, Stars } from '@/components/ui'
import { fmtDate, useApp } from '@/context/AppContext'
import { pick } from '@/lib/site'
import { Link, useSearchParams } from '@/lib/router'
import { problemText, useMyReviewsQuery, useReviewsToWriteQuery } from '@/store/api'

/** The customer's reviews, and the products that wait for one (REV-01). */
export function MyReviews() {
  const { lang } = useApp()
  const page = Math.max(1, Number(useSearchParams()[0].get('page')) || 1)
  const mine = useMyReviewsQuery({ page, size: 10 }, NEWS)
  const open = useReviewsToWriteQuery(undefined, NEWS)
  const [writing, setWriting] = useState(null)
  if (!mine.data || !open.data) {
    const error = mine.error ?? open.error
    return error ? <EmptyState emoji="🌧️" title="We can’t show this now" text={problemText(error)} action={<button className="btn-primary" onClick={() => { mine.refetch(); open.refetch() }}>Try again</button>} /> : <Wait />
  }
  const { items } = mine.data
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold">My reviews</h1>
      {open.data.length > 0 && (
        <section aria-labelledby="to-write">
          <h2 id="to-write" className="mb-3 font-bold">How were these?</h2>
          <ul className="card divide-y divide-slate-100">
            {open.data.map((x) => (
              <li key={x.parcelId + x.productId} data-write={x.productId} className="flex flex-wrap items-center gap-4 px-5 py-4">
                <ProductPicture src={x.imageUrl} className="h-14 w-14 shrink-0 rounded-xl" size="text-2xl" />
                <span className="min-w-0 flex-1 basis-40"><b className="block break-words">{pick(x.name, lang)}</b><span className="text-xs text-slate-500">{x.number} · You got it on {fmtDate(x.deliveredAt)}</span></span>
                <button className="btn-outline px-3 py-2 text-xs" onClick={() => setWriting(x)}><Star size={14} /> Write a review</button>
              </li>
            ))}
          </ul>
        </section>
      )}
      {items.length > 0 && (
        <section aria-labelledby="written">
          <h2 id="written" className="mb-3 font-bold">What you wrote</h2>
          <ul className="space-y-4">
            {items.map((r) => (
              <li key={r.id} data-review={r.id} className="card p-5">
                <div className="flex flex-wrap items-start justify-between gap-2"><Link to={`/products/${r.product.slug}`} className="min-w-0 break-words font-semibold hover:text-brand-700">{pick(r.product.name, lang)}</Link><span className="text-xs text-slate-500">{fmtDate(r.createdAt)}</span></div>
                <Stars value={r.rating} size={13} />
                <p className={`mt-2 whitespace-pre-line break-words text-sm ${r.text ? 'text-slate-700' : 'text-slate-500'}`}>{r.text || 'Stars without words.'}</p>
                {r.reply && <div className="mt-3 rounded-xl bg-brand-50 p-3 text-sm"><div className="mb-1 flex items-center gap-1 font-semibold text-brand-800"><MessageCircle size={14} /> {r.shop} answered</div><p className="whitespace-pre-line break-words">{r.reply}</p></div>}
                {r.removed && <p className="mt-3 break-words rounded-xl bg-rose-50 p-3 text-sm text-rose-800"><b>We removed this review.</b> Reason: {r.removedReason} Others can’t see it, and it does not count in the stars.</p>}
              </li>
            ))}
          </ul>
        </section>
      )}
      {!items.length && !open.data.length && <EmptyState emoji="⭐" title="No reviews yet" text="After a parcel arrives, you can review its products here." action={<Link to="/shop" className="btn-primary">Shop now</Link>} />}
      <Pages list={mine.data} />
      {writing && <WriteReviewModal item={writing} onClose={() => setWriting(null)} />}
    </div>
  )
}

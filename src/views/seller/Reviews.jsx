'use client'
import { useRef, useState } from 'react'
import { MessageCircleReply } from 'lucide-react'
import { Tabs } from '@/components/finance'
import { NEWS, Wait } from '@/components/order'
import { Pages } from '@/components/Pages'
import { PublicReview } from '@/components/shop'
import { ShopGate } from '@/components/ShopGate'
import { EmptyState } from '@/components/ui'
import { useApp } from '@/context/AppContext'
import { pick } from '@/lib/site'
import { useSearchParams } from '@/lib/router'
import { problemText, useReplyReviewMutation, useSellerStoreQuery, useShopReviewsQuery } from '@/store/api'

const TABS = [['to-answer', 'To answer'], ['all', 'All reviews']]

/** The shop can answer once (REV-03). */
function Reply({ r }) {
  const { toast } = useApp()
  const [reply, { isLoading, error }] = useReplyReviewMutation()
  const [text, setText] = useState(null)
  const sent = useRef(false)
  if (text === null) return <button className="btn-outline mt-3 px-3 py-1.5 text-xs" onClick={() => setText('')}><MessageCircleReply size={14} /> Answer</button>
  const submit = async (e) => {
    e.preventDefault()
    if (sent.current || !text.trim()) return
    sent.current = true
    const done = await reply({ id: r.id, text: text.trim() })
    sent.current = false
    if (!done.error) toast('Your answer is on the product page in about a minute')
  }
  return (
    <form className="mt-3 space-y-2" onSubmit={submit}>
      <label className="block"><span className="label">Your answer</span><textarea autoFocus required rows={3} maxLength={2000} className="input text-sm" value={text} onChange={(e) => setText(e.target.value)} /></label>
      <p className="text-xs text-slate-500">Everyone can read it. You can answer only once, and you cannot change it later.</p>
      {error && <p role="alert" className="text-sm text-rose-700">{problemText(error)}</p>}
      <div className="flex gap-2"><button className="btn-primary px-3 py-1.5 text-xs" disabled={isLoading}>{isLoading ? 'Sending…' : 'Post answer'}</button><button type="button" className="btn-ghost px-3 py-1.5 text-xs" disabled={isLoading} onClick={() => setText(null)}>Cancel</button></div>
    </form>
  )
}

function Reviews() {
  const { lang } = useApp()
  const [params, setParams] = useSearchParams()
  const tab = params.get('show') === 'all' ? 'all' : 'to-answer'
  const page = Math.max(1, Number(params.get('page')) || 1)
  const { data: store } = useSellerStoreQuery()
  const { data, currentData, error, refetch } = useShopReviewsQuery({ ...(tab !== 'all' && { list: tab }), page, size: 20 }, { ...NEWS, pollingInterval: 60_000 })
  if (!data) return error ? <EmptyState emoji="🌧️" title="We can’t show this now" text={problemText(error)} action={<button className="btn-primary" onClick={refetch}>Try again</button>} /> : <Wait />
  return (
    <div className="space-y-5">
      <div><h1 className="text-2xl font-extrabold">Customer reviews</h1><p className="text-sm text-slate-600">Only people who bought from you can write one. Is a review false or rude? Choose “Report review”, and ApePola checks it.</p></div>
      <Tabs label="Show reviews" tabs={TABS} value={tab} counts={data.counts} onChange={(x) => setParams(x === 'all' ? { show: x } : {})} />
      {data.items.length ? (
        <div className={`space-y-4 ${currentData ? '' : 'opacity-60'}`} aria-busy={!currentData}>
          {data.items.map((r) => <div key={r.id} data-review={r.id}><PublicReview r={r} storeName={store?.name ?? 'your shop'} productName={pick(r.product.name, lang)}>{!r.reply && <Reply r={r} />}</PublicReview></div>)}
        </div>
      ) : <EmptyState emoji="⭐" title={tab === 'all' ? 'No reviews yet' : 'Nothing to answer'} text={tab === 'all' ? 'Customers can review your products after the delivery.' : 'New reviews with words show here.'} />}
      <Pages list={data} />
    </div>
  )
}
export const SellerReviews = () => <ShopGate path="/seller/reviews" text="Log in to see your reviews."><Reviews /></ShopGate>

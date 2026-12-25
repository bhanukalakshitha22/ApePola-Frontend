'use client'
// Customer: my custom order requests, the seller's offers and what I can do with them.
import { useState } from 'react'
import { Check, MessageCircleQuestion, Pencil, X } from 'lucide-react'
import { Link, useNavigate } from '@/lib/router'
import { fmtDate } from '@/context/AppContext'
import { useCustomOrders } from '@/context/CustomOrdersContext'
import { productById, productPath, sellerById } from '@/data/catalog'
import { STATUS } from '@/data/customOrders'
import { EmptyState, StatusChip, Thumb } from '@/components/ui'
import { OfferCard, OrderLink, RequestFacts, RequestHistory, RequestModal, openQuestion } from '@/components/customOrders'

export function MyCustomOrders() {
  const { requests } = useCustomOrders()
  const mine = requests.filter((r) => r.mine)
  return (
    <div className="space-y-5">
      <div><h1 className="text-2xl font-extrabold">Custom orders</h1><p className="mt-1 text-sm text-slate-500">Ask a seller for a special product or a large quantity. They answer with a price.</p></div>
      {!mine.length && <EmptyState emoji="✂️" title="No custom orders yet" text="Look for “Custom orders available” on a product page." action={<Link to="/shop" className="btn-primary">Browse products</Link>} />}
      {mine.map((r) => <MyRequest key={r.id} r={r} />)}
    </div>
  )
}

const NEXT = {
  new: 'The seller is checking your request. We will tell you when they answer.',
  offer: 'Check the offer. If you accept, you continue to payment.',
  expired: 'You did not accept this offer in time. Send the request again to get a new one.',
  accepted: 'You accepted this offer. Pay to confirm the order.',
  declined: 'You rejected this offer.',
  cancelled: 'You cancelled this request.',
}

function MyRequest({ r }) {
  const { acceptOffer, declineOffer, cancelRequest, answerQuestion } = useCustomOrders()
  const navigate = useNavigate()
  const [revising, setRevising] = useState(false)
  const [answer, setAnswer] = useState('')
  const product = productById(r.productId)
  const seller = sellerById(r.sellerId)
  const pay = () => navigate(`/checkout?custom=${r.id}`)
  return (
    <article className="card space-y-4 p-5">
      <div className="flex flex-wrap items-start gap-3">
        <Thumb emoji={product.emoji} bg={product.bg} className="h-14 w-14 rounded-xl" size="text-2xl" />
        <div className="min-w-44 flex-1"><Link to={productPath(product)} className="font-bold text-slate-900 hover:underline">{product.name}</Link><div className="text-xs text-slate-500">{r.id} · {fmtDate(r.created)} · <Link to={`/stores/${seller.slug}`} className="text-brand-700 hover:underline">{seller.name}</Link></div></div>
        <StatusChip status={STATUS[r.status]} />
      </div>
      <p className="text-sm text-slate-600">{r.status === 'rejected' ? r.history.at(-1).text : NEXT[r.status]}</p>
      {r.status === 'question' && (
        <form className="space-y-2 rounded-xl bg-sun-50 p-4" onSubmit={(e) => { e.preventDefault(); answerQuestion(r.id, answer.trim()) }}>
          <p className="flex items-start gap-2 text-sm text-slate-800"><MessageCircleQuestion size={17} className="mt-0.5 shrink-0 text-sun-600" /> <span>The seller asks: <b>{openQuestion(r)}</b></span></p>
          <textarea required minLength={2} maxLength={500} rows={2} aria-label="Your answer" className="input bg-white" placeholder="Your answer" value={answer} onChange={(e) => setAnswer(e.target.value)} />
          <button className="btn-primary">Send answer</button>
        </form>
      )}
      <div className={`grid gap-5 ${r.offer ? 'xl:grid-cols-2' : ''}`}>
        <div><h3 className="mb-2 text-sm font-bold text-slate-800">Your request</h3><RequestFacts r={r} /></div>
        {r.offer && <OfferCard r={r} />}
      </div>
      <RequestHistory r={r} />
      <div className="flex flex-wrap justify-end gap-2 border-t border-slate-100 pt-4 empty:hidden">
        {['new', 'question'].includes(r.status) && <button className="btn-ghost" onClick={() => cancelRequest(r.id)}>Cancel request</button>}
        {r.status === 'offer' && <button className="btn-danger" onClick={() => declineOffer(r.id)}><X size={16} /> Reject offer</button>}
        {['offer', 'expired'].includes(r.status) && <button className="btn-outline" onClick={() => setRevising(true)}><Pencil size={16} /> Change my request</button>}
        {r.status === 'offer' && <button className="btn-primary" onClick={() => { if (acceptOffer(r.id)) pay() }}><Check size={16} /> Accept and pay</button>}
        {r.status === 'accepted' && <button className="btn-primary" onClick={pay}>Continue to payment</button>}
        {r.status === 'ordered' && <OrderLink r={r} />}
      </div>
      {revising && <RequestModal productId={r.productId} request={r} onClose={() => setRevising(false)} />}
    </article>
  )
}

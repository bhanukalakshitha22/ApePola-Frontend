'use client'
// Customer: my custom orders, the shop's offers, and what I can do now.
import { useRef, useState } from 'react'
import { OfferCard, RequestFacts, RequestForm, RequestHistory } from '@/components/customOrders'
import { Chip, NEWS, Wait } from '@/components/order'
import { Pages } from '@/components/Pages'
import { ProductPicture } from '@/components/shop'
import { EmptyState, Modal } from '@/components/ui'
import { fmtDate, useApp } from '@/context/AppContext'
import { CUSTOMER_REASONS, lastWords, requestLook } from '@/lib/customOrders'
import { rs } from '@/lib/product'
import { Link, useNavigate, useParams, useSearchParams } from '@/lib/router'
import { pick } from '@/lib/site'
import { problemText, useChangeCustomRequestMutation, useCustomRequestQuery, useCustomRequestsQuery, useCustomSettingsQuery, useMoveCustomRequestMutation, useProductQuery, useSendCustomRequestMutation } from '@/store/api'

const HOME = '/account/custom-orders'
const Back = () => <Link to={HOME} className="text-xs font-semibold text-brand-700">← All custom orders</Link>
const Trouble = ({ error, retry, title = 'We can’t find this' }) => ([400, 404].includes(error?.status)
  ? <EmptyState emoji="🔎" title={title} action={<Link to={HOME} className="btn-primary">My custom orders</Link>} />
  : <EmptyState emoji="🌧️" title="We can’t show this now" text={problemText(error)} action={<button className="btn-primary" onClick={retry}>Try again</button>} />)
const soonText = (r) => (r.tooSoon ? 'Sent. The day is soon, so maybe the shop can’t do it.' : 'Sent. We tell you when the shop answers.')

export function MyCustomOrders() {
  const { lang } = useApp()
  const page = Math.max(1, Number(useSearchParams()[0].get('page')) || 1)
  const { data, error, refetch } = useCustomRequestsQuery({ who: 'customer', page, size: 10 }, { ...NEWS, pollingInterval: 60_000 })
  if (!data) return error ? <Trouble error={error} retry={refetch} /> : <Wait />
  return (
    <div>
      <div className="mb-5"><h1 className="text-2xl font-extrabold">Custom orders</h1><p className="text-sm text-slate-600">Ask a shop for a special product or a large quantity. The shop answers with a price.</p></div>
      {data.items.length ? (
        <ul className="card divide-y divide-slate-100">
          {data.items.map((r) => (
            <li key={r.id} data-request={r.number}>
              <Link to={`${HOME}/${r.id}`} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-4 hover:bg-slate-50">
                <ProductPicture src={r.product.imageUrl} className="h-12 w-12 shrink-0 rounded-xl" size="text-2xl" />
                <span className="min-w-0 flex-1 basis-48"><b className="block break-words">{pick(r.product.name, lang)} × {r.quantity.toLocaleString('en-LK')}</b><span className="text-xs text-slate-500">{r.number} · {r.shop.name} · {fmtDate(r.createdAt)}</span></span>
                <Chip look={requestLook(r, 'customer')} />
              </Link>
            </li>
          ))}
        </ul>
      ) : <EmptyState emoji="✂️" title="No custom orders yet" text="Some product pages say “Custom orders available”. There you can ask the shop." action={<Link to="/shop" className="btn-primary">See the products</Link>} />}
      <Pages list={data} />
    </div>
  )
}

export function NewCustomOrder() {
  const { lang, toast } = useApp()
  const slug = useSearchParams()[0].get('product') ?? ''
  const go = useNavigate()
  const product = useProductQuery(slug, { skip: !slug })
  const settings = useCustomSettingsQuery(slug, { skip: !slug })
  const [send, { isLoading, error }] = useSendCustomRequestMutation()
  const failed = product.error ?? settings.error
  if (!slug || failed) return <Trouble error={failed ?? { status: 404 }} title="We can’t find this product" retry={() => { product.refetch(); settings.refetch() }} />
  if (!product.data || !settings.data) return <Wait />
  const p = product.data
  if (!settings.data.isEnabled) return <EmptyState emoji="✂️" title="This product has no custom orders" action={<Link to={`/products/${p.slug}`} className="btn-primary">See the product</Link>} />
  const submit = async (body) => {
    const { data } = await send({ productId: p.id, ...body })
    if (!data) return
    toast(soonText(data))
    go(`${HOME}/${data.id}`, { replace: true })
  }
  return (
    <div>
      <Back />
      <h1 className="mb-5 mt-1 text-2xl font-extrabold">Ask for a custom order</h1>
      <div className="card p-6">
        <div className="mb-5 flex items-center gap-3 rounded-xl bg-slate-50 p-3 text-sm">
          <ProductPicture src={p.imageUrl ?? p.images?.[0]} category={p.category} className="h-14 w-14 shrink-0 rounded-xl" size="text-2xl" />
          <div className="min-w-0"><Link to={`/products/${p.slug}`} className="break-words font-bold hover:underline">{pick(p.name, lang)}</Link><p className="text-slate-600">{p.store.name} · normal price {rs(p.fromPrice)}. The shop makes a price for your request.</p></div>
        </div>
        <RequestForm settings={settings.data} busy={isLoading} error={error} onSend={submit} />
      </div>
    </div>
  )
}

function Change({ r, onClose }) {
  const { toast } = useApp()
  const { data: settings, error: missing, refetch } = useCustomSettingsQuery(r.product.slug)
  const [change, { isLoading, error }] = useChangeCustomRequestMutation()
  const stop = <button type="button" className="btn-ghost" onClick={onClose}>Back</button>
  if (!settings) return missing ? <Trouble error={missing} retry={refetch} /> : <Wait />
  if (!settings.isEnabled) return <div className="card p-6 text-sm"><p>This shop takes no custom orders for this product any more.</p>{stop}</div>
  const submit = async (body) => { const { data } = await change({ id: r.id, ...body }); if (data) { toast(soonText(data)); onClose() } }
  return (
    <section className="card p-6">
      <h2 className="mb-4 text-lg font-bold">Change my request</h2>
      {r.offer && r.status === 'awaiting_customer' && <p className="mb-4 rounded-xl bg-sun-50 p-3 text-sm">The offer that you have now ends when you send this. The shop then makes a new one.</p>}
      <RequestForm settings={settings} request={r} busy={isLoading} error={error} onSend={submit}>{stop}</RequestForm>
    </section>
  )
}

/** What the customer can do now. The backend has the same rules, and its answer counts. */
function Now({ r, onChange }) {
  const { toast } = useApp()
  const go = useNavigate()
  const [move, { isLoading: busy, error }] = useMoveCustomRequestMutation()
  const [answer, setAnswer] = useState('')
  const [asking, setAsking] = useState('') // reject | cancel
  const [reason, setReason] = useState('')
  const working = useRef(false)
  const run = async (step, body, done) => {
    if (working.current) return
    working.current = true
    const x = await move({ who: 'customer', id: r.id, step, ...body })
    working.current = false
    setAsking('')
    if (!x.error && done) toast(done)
    return !x.error
  }
  const pay = `/checkout/custom/${r.id}`
  const s = r.status
  const text = {
    waiting_seller: 'The shop checks your request. We tell you when it answers.', awaiting_customer: 'Please look at the offer. You pay everything now, and the shop starts after your payment.', offer_expired: 'You did not take this offer in time. Send your request again, and the shop can make a new one.',
    waiting_payment: r.orderNumber ? `Your order ${r.orderNumber} is saved. Please pay for it.` : 'You accepted this offer. Now place the order and pay.', order_created: 'You paid, and the shop makes your order.', offer_rejected: 'You did not accept the offer. You can change your request and ask again.', cancelled: 'You cancelled this request.',
  }[s]
  const cancel = ['waiting_seller', 'question', 'waiting_payment'].includes(s) && !r.orderNumber
  return (
    <section className="card space-y-4 p-5" data-now>
      {s === 'question' ? (
        <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); if (answer.trim()) run('answer', { text: answer.trim() }, 'We sent your answer') }}>
          <h2 className="font-bold">The shop asks:</h2>
          <p className="whitespace-pre-line break-words rounded-xl bg-sun-50 p-3">{lastWords(r, 'question')}</p>
          <label className="block"><span className="label">Your answer</span><textarea required rows={3} maxLength={1000} className="input" value={answer} onChange={(e) => setAnswer(e.target.value)} /></label>
          <button disabled={busy} className="btn-primary">{busy ? 'Sending…' : 'Send my answer'}</button>
        </form>
      ) : s === 'rejected' ? <p className="text-sm">The shop can’t do this: <b className="break-words">{lastWords(r, 'rejected')}</b></p> : <p className="text-sm">{text}</p>}
      {error && <p role="alert" className="text-sm text-rose-700">{problemText(error)}</p>}
      <div className="flex flex-wrap gap-2 empty:hidden">
        {s === 'awaiting_customer' && <button disabled={busy} className="btn-primary" onClick={async () => { if (await run('accept')) go(pay) }}>Accept and pay {rs(r.offer.total)}</button>}
        {s === 'waiting_payment' && <Link to={r.orderNumber ? `/account/orders/${r.orderNumber}` : pay} className="btn-primary">Pay {rs(r.offer.total)}</Link>}
        {s === 'order_created' && <Link to={`/account/orders/${r.orderNumber}`} className="btn-primary">See order {r.orderNumber}</Link>}
        {['waiting_seller', 'awaiting_customer', 'offer_expired', 'offer_rejected'].includes(s) && <button disabled={busy} className="btn-outline" onClick={onChange}>Change my request</button>}
        {s === 'awaiting_customer' && <button disabled={busy} className="btn-ghost" onClick={() => setAsking('reject')}>I don’t want this offer</button>}
        {cancel && <button disabled={busy} className="btn-ghost" onClick={() => setAsking('cancel')}>Cancel the request</button>}
      </div>
      <Modal open={asking === 'reject'} onClose={() => setAsking('')} title="You don’t want this offer?">
        <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); run('reject', { reason }, 'We told the shop') }}>
          <label className="block"><span className="label">Why? The shop reads this.</span><select required className="input" value={reason} onChange={(e) => setReason(e.target.value)}><option value="">Choose</option>{CUSTOMER_REASONS.map((x) => <option key={x}>{x}</option>)}</select></label>
          <button disabled={busy} className="btn-danger w-full">Tell the shop</button>
        </form>
      </Modal>
      <Modal open={asking === 'cancel'} onClose={() => setAsking('')} title="Cancel the request?">
        <p className="mb-4 text-sm">We tell the shop. You can’t open this request again.</p>
        <div className="grid grid-cols-2 gap-2"><button className="btn-ghost" onClick={() => setAsking('')}>Keep it</button><button disabled={busy} className="btn-danger" onClick={() => run('cancel', {}, 'Request cancelled')}>Cancel it</button></div>
      </Modal>
    </section>
  )
}

export function MyCustomOrder() {
  const { lang } = useApp()
  const { id } = useParams()
  const [changing, setChanging] = useState(false)
  const { data: r, error, refetch } = useCustomRequestQuery({ who: 'customer', id }, { ...NEWS, pollingInterval: 20_000 })
  if (!r) return error ? <Trouble error={error} retry={refetch} /> : <Wait />
  return (
    <div className="space-y-5">
      <div>
        <Back />
        <div className="mt-1 flex flex-wrap items-start justify-between gap-3"><h1 className="min-w-0 break-words text-2xl font-extrabold">{pick(r.product.name, lang)} × {r.quantity.toLocaleString('en-LK')}</h1><Chip look={requestLook(r, 'customer')} /></div>
        <p className="text-sm text-slate-500">{r.number} · <Link to={`/stores/${r.shop.slug}`} className="text-brand-700 hover:underline">{r.shop.name}</Link></p>
      </div>
      {changing ? <Change r={r} onClose={() => setChanging(false)} /> : <Now key={r.status} r={r} onChange={() => setChanging(true)} />}
      {r.offer && <OfferCard offer={r.offer} />}
      <section className="card p-5"><h2 className="mb-1 font-bold">My request</h2><RequestFacts r={r} who="customer" /></section>
      <RequestHistory r={r} who="customer" />
    </div>
  )
}

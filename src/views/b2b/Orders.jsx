'use client'
// Wholesale orders (B2B-13 to B2B-15). ApePola writes them down. The businesses pay each other their own way.
import { useState } from 'react'
import { Check, MessageSquare, Star } from 'lucide-react'
import { Fact, NotHere, Problem, Tabs, Title } from '@/components/finance'
import { Chip, NEWS } from '@/components/order'
import { Pages } from '@/components/Pages'
import { EmptyState, Modal } from '@/components/ui'
import { BizLogo, BizName, BusinessGate, useOnce, WriteBusinessReview } from '@/components/wholesale'
import { fmtDate, useApp } from '@/context/AppContext'
import { rs } from '@/lib/product'
import { Link, useSearchParams } from '@/lib/router'
import { amount, ORDER_STEPS, orderLook, stepButton } from '@/lib/wholesale'
import { useSellerApplicationQuery } from '@/store/api'
import { skipToken } from '@reduxjs/toolkit/query/react'
import { useB2bProfileQuery, useChatsQuery, useMoveWholesaleOrderMutation, useWholesaleOrderQuery, useWholesaleOrdersQuery } from '@/store/wholesale'

const TABS = [['supplier', 'I sell'], ['buyer', 'I buy']]

function Order({ id, onClose, onReview }) {
  const { toast } = useApp()
  const once = useOnce()
  const active = useB2bProfileQuery().data.isActive
  const { data: o, error, refetch } = useWholesaleOrderQuery(id, { ...NEWS, pollingInterval: 60_000 })
  const { data: chats } = useChatsQuery(o ? { as: o.as, q: o.with.name, page: 1, size: 20 } : skipToken)
  const [move, { isLoading, error: no }] = useMoveWholesaleOrderMutation()
  const [asking, setAsking] = useState(false)
  if (!o) return <Modal open onClose={onClose} title="Order">{[400, 404].includes(error?.status) ? <p className="text-sm">We can’t find this order.</p> : <NotHere error={error} retry={refetch} />}</Modal>
  const next = once(async () => {
    const { error: bad } = await move({ id, step: o.nextStep === 'delivered' ? 'delivered' : 'next' })
    setAsking(false)
    if (!bad) toast(o.nextStep === 'delivered' ? 'Thank you. The order is complete.' : 'The buyer sees it now')
  })
  const at = ORDER_STEPS.findIndex(([x]) => x === o.status)
  const chat = chats?.items.find((c) => c.with.id === o.with.id)
  return (
    <Modal open onClose={onClose} title={`Order ${o.number}`} wide>
      <div className="space-y-5 text-sm">
        <div className="flex flex-wrap items-center gap-3"><BizLogo biz={o.with} /><div className="min-w-0 flex-1"><div className="text-xs text-slate-500">{o.as === 'supplier' ? 'You sell to' : 'You buy from'}</div><BizName biz={o.with} link={active} /></div><Chip look={orderLook(o.status)} /></div>
        <ol className="grid gap-2 sm:grid-cols-5">
          {ORDER_STEPS.map(([step, name], i) => {
            const done = i <= at
            const when = o.history.find((h) => h.status === step)?.at
            return <li key={step} className="flex items-center gap-2 sm:flex-col sm:text-center"><span className={`grid h-8 w-8 shrink-0 place-items-center rounded-full text-xs font-bold ${done ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-500'}`}>{done ? <Check size={15} /> : i + 1}</span><span><b className={done ? '' : 'text-slate-500'}>{name}</b>{when && <span className="block text-xs text-slate-500">{fmtDate(when, true)}</span>}</span></li>
          })}
        </ol>
        <ul className="divide-y divide-slate-100 rounded-xl px-4 ring-1 ring-slate-200">
          {o.items.map((x, i) => <li key={i} className="flex justify-between gap-4 py-2"><span className="min-w-0 break-words">{x.name}</span><span className="shrink-0">{amount(x.quantity, x.unit)} × {rs(x.unitPrice)}</span></li>)}
          <li className="flex justify-between py-2"><span>Delivery</span><span>{Number(o.deliveryCharge) ? rs(o.deliveryCharge) : 'Free'}</span></li>
          <li className="flex justify-between py-2"><span>Commission for ApePola</span><span>Nothing</span></li>
          <li className="flex justify-between py-3 text-base font-extrabold"><span>Total</span><span className="text-brand-800">{rs(o.total)}</span></li>
        </ul>
        <dl className="divide-y divide-slate-100"><Fact label="Payment">{o.paymentTerms}</Fact><Fact label="Delivery">{o.deliveryTerms}</Fact><Fact label="Days to make it">{o.productionDays}</Fact>{o.notes && <Fact label="Notes">{o.notes}</Fact>}</dl>
        <p className="rounded-xl bg-sun-50 p-3">{o.as === 'buyer' ? 'You pay the supplier directly.' : 'The buyer pays you directly.'} ApePola does not collect this money and cannot give it back.</p>
        <Problem error={no} />
        <div className="flex flex-wrap justify-end gap-2">
          {chat && <Link to={`/seller/b2b/messages/${chat.id}`} className="btn-outline"><MessageSquare size={15} /> Chat</Link>}
          {o.canReview && <button type="button" className="btn-sun" onClick={() => onReview(o)}><Star size={15} /> Write a review</button>}
          {o.nextStep && !asking && <button type="button" disabled={isLoading} className="btn-primary" onClick={() => (o.nextStep === 'delivered' ? setAsking(true) : next())}>{stepButton[o.nextStep]}</button>}
        </div>
        {o.as === 'supplier' && o.status === 'dispatched' && <p className="text-right text-slate-500">The buyer confirms when everything is there.</p>}
        {asking && <div className="rounded-xl bg-brand-50 p-4"><p>Is everything here and correct? You cannot take this back.</p><div className="mt-3 flex justify-end gap-2"><button type="button" className="btn-ghost" onClick={() => setAsking(false)}>Not yet</button><button type="button" disabled={isLoading} className="btn-primary" onClick={next}>Yes, I got everything</button></div></div>}
      </div>
    </Modal>
  )
}

function List() {
  const [params, setParams] = useSearchParams()
  const { data: app } = useSellerApplicationQuery()
  const sells = !app || !!app.shop // a business that only buys has no other orders
  const as = !sells || params.get('as') === 'buyer' ? 'buyer' : 'supplier'
  const status = params.get('status') ?? ''
  const page = Math.max(1, Number(params.get('page')) || 1)
  const open = params.get('order')
  const [review, setReview] = useState(null)
  const { data, currentData, error, refetch } = useWholesaleOrdersQuery({ as, ...(status && { status }), page, size: 20 }, { ...NEWS, pollingInterval: 60_000 })
  const show = (patch) => setParams(Object.fromEntries(Object.entries({ as, status, ...patch }).filter(([k, x]) => x && !(k === 'as' && x === 'supplier'))))
  const look = (id) => { const next = new URLSearchParams(params); if (id) next.set('order', id); else next.delete('order'); setParams(next) }
  return (
    <div className="space-y-5">
      <Title title="Wholesale orders" text="An accepted quotation becomes an order here. It continues also when a plan ends." />
      <div className="flex flex-wrap items-center justify-between gap-3">{sells ? <Tabs label="Show orders" tabs={TABS} value={as} onChange={(x) => show({ as: x, status: '' })} /> : <span />}
        <select aria-label="Status" className="input w-auto" value={status} onChange={(e) => show({ status: e.target.value })}><option value="">Every status</option>{ORDER_STEPS.map(([x, name]) => <option key={x} value={x}>{name}</option>)}</select></div>
      {!data ? <NotHere error={error} retry={refetch} /> : data.items.length ? (
        <ul className={`card divide-y divide-slate-100 ${currentData ? '' : 'opacity-60'}`}>
          {data.items.map((o) => (
            <li key={o.id} data-order={o.number} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-4 text-sm">
              <BizLogo biz={o.with} /><button type="button" className="min-w-0 flex-1 basis-52 text-left" onClick={() => look(o.id)}><b className="text-brand-700 hover:underline">{o.number}</b> · {o.with.name}<span className="block break-words text-xs text-slate-500">{o.items.map((x) => `${x.name}, ${amount(x.quantity, x.unit)}`).join(' · ')} · {fmtDate(o.createdAt)}</span></button>
              <b>{rs(o.total)}</b><Chip look={orderLook(o.status)} />
              {o.canReview && <button type="button" className="btn-sun px-3 py-1.5 text-xs" onClick={() => setReview(o)}><Star size={13} /> Review</button>}
            </li>
          ))}
        </ul>
      ) : <EmptyState emoji="📦" title="No orders here" text={status ? 'Try another status.' : as === 'supplier' ? 'Send a quotation. When the buyer accepts it, the order shows here.' : 'Accept a quotation, and the order shows here.'} />}
      {data && <Pages list={data} />}
      {open && !review && <Order key={open} id={open} onClose={() => look(null)} onReview={setReview} />}
      {review && <WriteBusinessReview order={review} onClose={() => setReview(null)} />}
    </div>
  )
}
export const WholesaleOrders = () => <BusinessGate path="/seller/b2b/orders"><List /></BusinessGate>

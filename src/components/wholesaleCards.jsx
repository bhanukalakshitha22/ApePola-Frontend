'use client'
// What a chat message points to: a buying request, an inquiry, a quotation, an answer or an order.
import { useState } from 'react'
import { Check, ClipboardList, Megaphone, Receipt, ShoppingBag } from 'lucide-react'
import { Problem, ReasonForm } from '@/components/finance'
import { Chip } from '@/components/order'
import { useSite } from '@/components/SiteData'
import { Modal } from '@/components/ui'
import { useOnce } from '@/components/wholesale'
import { useApp } from '@/context/AppContext'
import { dayText } from '@/data/availability'
import { rs } from '@/lib/product'
import { Link, useNavigate } from '@/lib/router'
import { amount, quotationLook, wanted } from '@/lib/wholesale'
import { useAnswerQuotationMutation, useRequestQuery } from '@/store/wholesale'

const Rows = ({ rows }) => <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-xs">{rows.filter(([, x]) => x).map(([k, x]) => <div key={k} className="contents"><dt className="text-slate-500">{k}</dt><dd className="min-w-0 whitespace-pre-line break-words font-semibold">{x}</dd></div>)}</dl>
const Box = ({ icon: Icon, title, tone = 'ring-slate-200', chip, children }) => (
  <div className={`rounded-2xl bg-white p-4 text-sm text-slate-800 ring-2 ${tone}`}><div className="flex flex-wrap items-center gap-2 text-xs font-bold text-slate-600"><Icon size={14} /> {title}{chip && <span className="ml-auto">{chip}</span>}</div>{children}</div>
)

export function RequestFacts({ request: r }) {
  const { lang } = useApp()
  const site = useSite()
  return <Rows rows={[['How much', wanted(r)], ['Deliver to', site.districtName(r.districtId, lang)], ['Open until', dayText(r.closesOn)], ['Price they want', r.targetPrice && `${rs(r.targetPrice)} for 1 ${r.unit}`], ['Details', r.details]]} />
}
export function RequestCard({ id }) {
  const { data: r, error } = useRequestQuery(id)
  return <Box icon={Megaphone} title={r ? `Buying request ${r.number}` : 'Buying request'} tone="ring-sun-300">{r ? <><b className="mt-1 block">{r.item}</b><RequestFacts request={r} /></> : <p className="mt-1 text-slate-500">{error ? 'We can’t show it now.' : 'Loading…'}</p>}</Box>
}

export function InquiryCard({ inquiry: i }) {
  const { lang } = useApp()
  const site = useSite()
  return (
    <Box icon={ClipboardList} title="Inquiry" tone="ring-sun-300">
      {!i ? <p className="mt-1 text-slate-500">Loading…</p> : <>
        <ul className="mt-2 space-y-1">{i.items.map((x, n) => <li key={n}><b>{x.name}</b> · {amount(x.quantity, x.unit)}{x.targetPrice && <span className="block text-xs text-slate-500">Wants to pay {rs(x.targetPrice)} for 1 {x.unit}</span>}</li>)}</ul>
        <Rows rows={[['Deliver to', site.districtName(i.deliveryDistrictId, lang)], ['Needed by', i.neededBy && dayText(i.neededBy)], ['Changes', i.customisation], ['Notes', i.notes]]} />
      </>}
    </Box>
  )
}

/** The buyer can accept, ask for changes or decline. One quotation makes one order (B2B-13). */
export function QuotationCard({ quotation: q, chat, onNew }) {
  const { toast } = useApp()
  const navigate = useNavigate()
  const once = useOnce()
  const [answer, { isLoading, error, reset }] = useAnswerQuotationMutation()
  const [asking, setAsking] = useState(null)
  if (!q) return <Box icon={Receipt} title="Quotation"><p className="mt-1 text-slate-500">Loading…</p></Box>
  const open = (step) => { reset(); setAsking(step) }
  const send = once(async (step, reason) => {
    const { data } = await answer({ id: q.id, chatId: chat.id, step, reason })
    if (!data) return
    setAsking(null)
    if (step === 'accept') { toast('You have an order now'); navigate(`/seller/b2b/orders?as=buyer&order=${data.orderId}`) } else toast(step === 'decline' ? 'You declined the quotation' : 'We told the supplier')
  })
  const buyer = chat.as === 'buyer'
  const live = q.status === 'open'
  return (
    <Box icon={Receipt} title={`Quotation ${q.number}`} tone={live && !q.isExpired ? 'ring-brand-400' : undefined} chip={<Chip look={quotationLook(q)} />}>
      <ul className="mt-2 space-y-1">{q.items.map((x, n) => <li key={n} className="flex justify-between gap-3"><span className="min-w-0 break-words">{x.name}<span className="block text-xs text-slate-500">{amount(x.quantity, x.unit)} × {rs(x.unitPrice)}</span></span><b className="shrink-0">{rs((Math.round(Math.round(x.unitPrice * 100) * x.quantity) / 100).toFixed(2))}</b></li>)}
        {Number(q.deliveryCharge) > 0 && <li className="flex justify-between text-slate-600"><span>Delivery</span><span>{rs(q.deliveryCharge)}</span></li>}
        <li className="flex justify-between border-t border-slate-100 pt-2 text-base font-extrabold"><span>Total</span><span className="text-brand-800">{rs(q.total)}</span></li></ul>
      <Rows rows={[['Ready in', q.productionDays ? `${q.productionDays} day${q.productionDays === 1 ? '' : 's'}` : 'Ready now'], ['Payment', q.paymentTerms], ['Delivery', q.deliveryTerms], ['Accept before', `the end of ${dayText(q.validUntil)}`], ['Notes', q.notes], [q.status === 'changes_asked' ? 'Asked to change' : 'Why not', q.answer]]} />
      {live && buyer && (
        <div className="mt-3 flex flex-wrap gap-2 border-t border-slate-100 pt-3">
          {!q.isExpired && !chat.stop && <><button type="button" className="btn-primary flex-1 py-2 text-sm" onClick={() => open('accept')}><Check size={15} /> Accept</button><button type="button" className="btn-outline py-2 text-sm" onClick={() => open('ask-changes')}>Ask for changes</button></>}
          <button type="button" className="btn-ghost py-2 text-sm text-rose-600" onClick={() => open('decline')}>Decline</button>
        </div>
      )}
      {!buyer && !chat.stop && (q.status === 'changes_asked' || q.isExpired) && onNew && <button type="button" className="btn-primary mt-3 w-full py-2 text-sm" onClick={onNew}>Send a new quotation</button>}
      <Modal open={asking === 'accept'} onClose={() => setAsking(null)} title={`Accept quotation ${q.number}?`}>
        <p className="text-sm">You order for <b>{rs(q.total)}</b> from {chat.with.name}.</p>
        <p className="mt-3 rounded-xl bg-sun-50 p-3 text-sm"><b>You pay the supplier directly:</b> {q.paymentTerms}. ApePola writes down what you agreed, but it does not collect the money and cannot give it back.</p>
        <Problem error={error} />
        <div className="mt-5 flex justify-end gap-2"><button type="button" className="btn-ghost" onClick={() => setAsking(null)}>Cancel</button><button type="button" disabled={isLoading} className="btn-primary" onClick={() => send('accept')}><Check size={15} /> Accept and order</button></div>
      </Modal>
      <Modal open={asking === 'ask-changes'} onClose={() => setAsking(null)} title="What must change?"><Problem error={error} /><ReasonForm label="The supplier reads this." reasons={['A lower price.', 'Another quantity.', 'Faster, please.', 'Another way to pay.']} button="Send" danger={false} busy={isLoading} onSend={(reason) => send('ask-changes', reason)} onBack={() => setAsking(null)} /></Modal>
      <Modal open={asking === 'decline'} onClose={() => setAsking(null)} title="Decline this quotation?"><Problem error={error} /><ReasonForm label="Why? The supplier reads this." reasons={['It is too expensive.', 'It takes too long.', 'We found another supplier.']} button="Decline" busy={isLoading} onSend={(reason) => send('decline', reason)} onBack={() => setAsking(null)} /></Modal>
    </Box>
  )
}
export const OrderNote = ({ id, number, as }) => <Box icon={ShoppingBag} title="Order" tone="ring-brand-400"><p className="mt-1">Accepted. This is order <b>{number}</b> now.</p><Link to={`/seller/b2b/orders?as=${as}&order=${id}`} className="btn-outline mt-3 w-full py-2 text-sm">See the order</Link></Box>
export const AnswerNote = ({ quotation: q, text }) => <Box icon={Receipt} title={q ? `Quotation ${q.number}: ${q.status === 'declined' ? 'declined' : 'changes asked'}` : 'Answer to a quotation'}>{text && <p className="mt-1 whitespace-pre-line break-words">{text}</p>}</Box>

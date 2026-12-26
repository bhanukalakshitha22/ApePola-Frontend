'use client'
// Private chat between two businesses (B2B-06 to B2B-09).
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useStore } from 'react-redux'
import { Archive, Check, CheckCheck, ChevronLeft, ClipboardList, FileText, Flag, Lock, MessageSquare, Package, Paperclip, Receipt, Search, Send } from 'lucide-react'
import { FilePicker } from '@/components/FilePicker'
import { NotHere, Problem } from '@/components/finance'
import { Chip, NEWS, useNewTab, Wait } from '@/components/order'
import { EmptyState, Modal } from '@/components/ui'
import { BizLogo, BizName, BlockButton, BusinessGate, ReportBusiness, useOnce } from '@/components/wholesale'
import { AnswerNote, InquiryCard, OrderNote, QuotationCard, RequestCard } from '@/components/wholesaleCards'
import { InquiryForm, QuotationForm } from '@/components/wholesaleForms'
import { fmtDate, useApp } from '@/context/AppContext'
import { dayIn } from '@/lib/customOrders'
import { rs } from '@/lib/product'
import { Link } from '@/lib/router'
import { pick } from '@/lib/site'
import { CHAT_FILTERS, chatLook, lastWords, STOP } from '@/lib/wholesale'
import { problemText, useMyProductsQuery, usePrivateFileMutation, useSellerApplicationQuery } from '@/store/api'
import { loadNews } from '@/store/chatLive'
import { useB2bProfileQuery, useBusinessQuery, useChatQuery, useChatsQuery, useCloseChatMutation, useInquiriesQuery, useLoadMessagesMutation, useMessagesQuery, useOffersQuery, useQuotationsQuery, useReadChatMutation, useRequestQuery, useSendMessageMutation } from '@/store/wholesale'
import { skipToken } from '@reduxjs/toolkit/query/react'

const clock = (at) => new Date(at).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Colombo' })
const dayKey = (at) => new Date(at).toLocaleDateString('en-CA', { timeZone: 'Asia/Colombo' })
const dayName = (at) => (dayKey(at) === dayIn(0) ? 'Today' : dayKey(at) === dayIn(-1) ? 'Yesterday' : fmtDate(at))
const sizeText = (n) => (n > 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`)
/** Files of a chat. `home` is where the link of a file is asked, because staff have their own place. */
export function ChatFiles({ files, home, own = false }) {
  const [ask] = usePrivateFileMutation()
  const openTab = useNewTab()
  return files.map((x) => <button key={x.id} type="button" onClick={() => openTab(() => ask(home + x.id))} className={`mt-1 flex max-w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-xs ${own ? 'bg-white/15 hover:bg-white/25' : 'bg-slate-100 hover:bg-slate-200'}`}><FileText size={16} className="shrink-0" /><span className="min-w-0 break-all font-semibold">{x.name}</span><span className="shrink-0 opacity-80">{sizeText(x.size)}</span></button>)
}
export function ChatProduct({ product: p }) {
  const { lang } = useApp()
  const inside = <>{p.imageUrl ? <img src={p.imageUrl} alt="" loading="lazy" className="h-12 w-12 shrink-0 rounded-lg object-cover" /> : <Package />}<span className="min-w-0"><span className="block text-xs text-slate-500">Product on ApePola</span><b className="break-words">{pick(p.name, lang)}</b></span></>
  const look = 'mb-1 flex items-center gap-3 rounded-xl bg-white p-2 text-slate-800 ring-1 ring-slate-200'
  return p.slug ? <Link to={`/product/${p.slug}`} className={`${look} hover:ring-brand-300`}>{inside}</Link> : <div className={look}>{inside}</div>
}

function Message({ m, chat, inquiries, quotations, onNew }) {
  const own = m.fromMe
  const card = {
    requirement: () => <RequestCard id={m.refId} />,
    inquiry: () => <InquiryCard inquiry={inquiries?.find((x) => x.id === m.refId)} />,
    // Only the newest quotation asks for the next one.
    quotation: () => <QuotationCard quotation={quotations?.find((x) => x.id === m.refId)} chat={chat} onNew={quotations?.some((x) => x.createdAt > quotations.find((y) => y.id === m.refId)?.createdAt) ? undefined : onNew} />,
    answer: () => <AnswerNote quotation={quotations?.find((x) => x.id === m.refId)} text={m.text} />,
    order: () => <OrderNote id={m.refId} number={m.text} as={chat.as} />,
  }[m.kind]
  return (
    <li data-message={m.kind} className={`flex ${own ? 'justify-end' : ''}`}>
      <div className={card ? 'w-full max-w-md' : 'min-w-0 max-w-[85%] sm:max-w-[75%]'}>
        {card ? card() : (
          <div className={`rounded-2xl px-3.5 py-2 text-sm ${own ? 'rounded-br-md bg-brand-700 text-white' : 'rounded-bl-md bg-white text-slate-800 ring-1 ring-slate-200'}`}>
            {m.product && <ChatProduct product={m.product} />}
            {m.text && <p className="whitespace-pre-line break-words">{m.text}</p>}
            <ChatFiles files={m.files} home={`/b2b/conversations/${chat.id}/files/`} own={own} />
          </div>
        )}
        <div className={`mt-0.5 flex items-center gap-1 text-[11px] text-slate-500 ${own ? 'justify-end' : ''}`}><time dateTime={m.at}>{clock(m.at)}</time>{own && (m.seq <= chat.readByOther ? <CheckCheck size={13} className="text-brand-600" role="img" aria-label="Read" /> : <Check size={13} role="img" aria-label="Sent" />)}</div>
      </div>
    </li>
  )
}

function ProductPick({ onPick, onClose }) {
  const { lang } = useApp()
  const { data, error, refetch } = useMyProductsQuery({ status: 'live', page: 1, size: 100 })
  return (
    <Modal open onClose={onClose} title="Send one of your products">
      {!data ? <NotHere error={error} retry={refetch} /> : data.items.length ? <ul className="space-y-2">{data.items.map((p) => <li key={p.id}><button type="button" onClick={() => onPick(p)} className="flex w-full items-center gap-3 rounded-xl p-2 text-left text-sm ring-1 ring-slate-200 hover:ring-brand-300">{p.imageUrl ? <img src={p.imageUrl} alt="" className="h-12 w-12 rounded-lg object-cover" /> : <Package />}<span className="min-w-0"><b className="block break-words">{pick(p.name, lang)}</b><span className="text-xs text-slate-500">{rs(p.discountPrice ?? p.price)} for 1 {p.unit}</span></span></button></li>)}</ul>
        : <p className="text-sm text-slate-600">You have no products that customers can buy now.</p>}
    </Modal>
  )
}

/** The text box. What you wrote stays when sending did not work. */
function Write({ chat, canShare, onAct }) {
  const once = useOnce()
  const [send, { isLoading, error }] = useSendMessageMutation()
  const [text, setText] = useState('')
  const [files, setFiles] = useState([])
  const [open, setOpen] = useState(null) // 'files' | 'product'
  const submit = once(async (extra = {}) => {
    const body = { text: text.trim() || undefined, files, ...extra }
    if (!body.text && !body.files.length && !body.productId) return
    const { error: no } = await send({ id: chat.id, ...body })
    if (no) return
    setText('')
    setFiles([])
    setOpen(null)
  })
  const chip = 'chip gap-1 bg-slate-100 text-slate-700 hover:bg-slate-200'
  return (
    <div className="space-y-2 border-t border-slate-100 p-3">
      <div className="flex flex-wrap gap-1.5">
        {chat.as === 'supplier' ? <button type="button" className="chip gap-1 bg-brand-100 text-brand-800 hover:bg-brand-200" onClick={() => onAct('quote')}><Receipt size={13} /> Send a quotation</button> : <button type="button" className="chip gap-1 bg-sun-100 text-brand-900 hover:bg-sun-200" onClick={() => onAct('inquiry')}><ClipboardList size={13} /> Ask for a price</button>}
        {canShare && <button type="button" className={chip} onClick={() => setOpen('product')}><Package size={13} /> Product</button>}
        <button type="button" aria-expanded={open === 'files'} className={chip} onClick={() => setOpen(open === 'files' ? null : 'files')}><Paperclip size={13} /> Photo or PDF{files.length > 0 && ` (${files.length})`}</button>
      </div>
      {open === 'files' && <FilePicker pdf label="Photos or PDF files" value={files} onChange={setFiles} />}
      <Problem error={error} />
      <form onSubmit={(e) => { e.preventDefault(); submit() }} className="flex items-end gap-2">
        <textarea aria-label={`Message to ${chat.with.name}`} rows={text.includes('\n') || text.length > 80 ? 3 : 1} maxLength={4000} className="input resize-none" placeholder="Write a message" value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); submit() } }} />
        <button disabled={isLoading} aria-label="Send" className="btn-primary px-4"><Send size={16} /></button>
      </form>
      {open === 'product' && <ProductPick onClose={() => setOpen(null)} onPick={(p) => submit({ productId: p.id })} />}
    </div>
  )
}

function Inquiry({ chat, onClose }) {
  const { data, error, refetch } = useBusinessQuery(chat.with.id)
  if (!data) return <Modal open onClose={onClose} title={`Ask ${chat.with.name} for a price`}><NotHere error={error} retry={refetch} /></Modal>
  return <InquiryForm supplier={data} offers={data.offers} onClose={onClose} />
}
function Quote({ chat, inquiries, quotations, onClose }) {
  const { data: offers, error, refetch } = useOffersQuery()
  const inquiry = inquiries.toSorted((a, b) => (a.createdAt < b.createdAt ? 1 : -1))[0]
  const newest = quotations.toSorted((a, b) => (a.createdAt < b.createdAt ? 1 : -1))[0]
  // A newer inquiry is about something new. Otherwise the last quotation is the best start.
  const last = newest && newest.status !== 'accepted' && (!inquiry || inquiry.createdAt < newest.createdAt) ? newest : null
  const { data: request, isLoading } = useRequestQuery(!last && !inquiry && chat.requirementId ? chat.requirementId : skipToken)
  if (!offers || isLoading) return <Modal open onClose={onClose} title={`Quotation for ${chat.with.name}`}><NotHere error={error} retry={refetch} /></Modal>
  return <QuotationForm chat={chat} inquiry={inquiry} request={request} last={last} offers={offers} onClose={onClose} />
}

function Thread({ id }) {
  const { toast } = useApp()
  const store = useStore()
  const { data: chat, error, refetch } = useChatQuery(id, { ...NEWS, pollingInterval: 60_000 })
  const { data: list, error: no, refetch: again } = useMessagesQuery(id)
  const { data: inquiries } = useInquiriesQuery(id, NEWS)
  const { data: quotations } = useQuotationsQuery(id, NEWS)
  const { data: app } = useSellerApplicationQuery()
  const [load, loading] = useLoadMessagesMutation()
  const [read] = useReadChatMutation()
  const [close, closing] = useCloseChatMutation()
  const [open, setOpen] = useState(null) // 'quote' | 'inquiry' | 'report'
  const box = useRef(null)
  const place = useRef({ last: 0, height: 0, top: 0 })
  const seen = useRef(0)
  const items = list?.items
  const last = items?.at(-1)?.seq ?? 0

  /** The other side sees "read" only when this page is really open in front. */
  const markRead = useCallback(() => {
    const theirs = items?.findLast((m) => !m.fromMe)?.seq ?? 0
    if (theirs <= seen.current || document.visibilityState !== 'visible') return
    seen.current = theirs
    read({ id, seq: theirs })
  }, [id, items, read])
  useEffect(() => { markRead(); document.addEventListener('visibilitychange', markRead); return () => document.removeEventListener('visibilitychange', markRead) }, [markRead])
  // Without the live connection, new messages still come within 30 seconds, and at once when the window comes back.
  useEffect(() => {
    const look = () => { if (document.visibilityState === 'visible') loadNews(store, id) }
    const timer = setInterval(look, 30_000)
    window.addEventListener('focus', look)
    return () => { clearInterval(timer); window.removeEventListener('focus', look) }
  }, [store, id])
  // A new message scrolls down, but not when the person reads something older.
  useLayoutEffect(() => {
    const el = box.current
    if (!el || !last) return
    const { last: before, height, top } = place.current
    if (last > before) { if (!before || items.at(-1).fromMe || top + el.clientHeight > height - 150) el.scrollTop = el.scrollHeight }
    else if (el.scrollHeight > height) el.scrollTop = top + el.scrollHeight - height
    place.current = { last, height: el.scrollHeight, top: el.scrollTop }
  }, [items, last, inquiries, quotations])

  if (!chat || !items) {
    const bad = error ?? no
    return <div className="p-6">{[400, 404].includes(bad?.status) ? <EmptyState emoji="🔎" title="We can’t find this chat" action={<Link to="/seller/b2b/messages" className="btn-primary">All messages</Link>} /> : bad ? <NotHere error={bad} retry={() => { refetch(); again() }} /> : <Wait />}</div>
  }
  const end = async () => { const { error: bad } = await close(id); toast(bad ? problemText(bad) : 'The chat is closed. A new message opens it again.', bad ? 'error' : undefined) }
  const blocked = chat.stop === 'YOU_BLOCKED'
  return (
    <div className="flex min-h-0 min-w-0 flex-col">
      <header className="flex flex-wrap items-center gap-3 border-b border-slate-100 px-4 py-3">
        <Link to="/seller/b2b/messages" className="btn-ghost p-1.5 lg:hidden" aria-label="All messages"><ChevronLeft size={18} /></Link>
        <BizLogo biz={chat.with} className="h-10 w-10 rounded-xl text-lg" />
        <div className="min-w-0 flex-1 basis-40"><BizName biz={chat.with} link={!chat.stop || blocked} /><div className="flex flex-wrap items-center gap-2 text-xs text-slate-500"><Chip look={chatLook(chat.status)} />{chat.as === 'supplier' ? 'You sell' : 'You buy'}</div></div>
        <div className="flex items-center">
          {chat.status !== 'closed' && <button type="button" disabled={closing.isLoading} title="Close this chat" aria-label="Close this chat" className="btn-ghost p-2" onClick={end}><Archive size={16} /></button>}
          <button type="button" title="Report" aria-label={`Report ${chat.with.name}`} className="btn-ghost p-2" onClick={() => setOpen('report')}><Flag size={16} /></button>
          <BlockButton biz={chat.with} blocked={blocked} short className="btn-ghost p-2" />
        </div>
      </header>
      <div ref={box} onScroll={(e) => { place.current.top = e.currentTarget.scrollTop }} className="min-h-0 flex-1 overflow-y-auto bg-slate-50 px-4 py-4">
        {list.older ? <div className="mb-3 text-center"><button type="button" disabled={loading.isLoading} className="btn-outline bg-white px-3 py-1.5 text-xs" onClick={() => load({ id, before: items[0].seq })}>{loading.isLoading ? 'Loading…' : 'Older messages'}</button></div>
          : <p className="mx-auto mb-3 w-fit rounded-full bg-white px-3 py-1 text-center text-xs text-slate-500 ring-1 ring-slate-100"><Lock size={11} className="mr-1 inline" />Only you and {chat.with.name} can read this chat.</p>}
        <ol className="space-y-3" aria-label="Messages" aria-live="polite">
          {items.map((m, i) => <Fragments key={m.id} day={(!i || dayKey(items[i - 1].at) !== dayKey(m.at)) && dayName(m.at)}><Message m={m} chat={chat} inquiries={inquiries} quotations={quotations} onNew={() => setOpen('quote')} /></Fragments>)}
        </ol>
      </div>
      {chat.stop ? <p className="flex flex-wrap items-center gap-2 border-t border-slate-100 bg-slate-50 p-4 text-sm text-slate-600"><Lock size={16} className="shrink-0" /> <span className="min-w-0 flex-1">{STOP[chat.stop]}</span>{chat.stop === 'YOUR_PLAN' && <Link to="/seller/subscription" className="btn-sun px-3 py-1.5 text-xs">See the plan</Link>}</p>
        : <Write chat={chat} canShare={!!app?.shop} onAct={setOpen} />}
      {open === 'report' && <ReportBusiness biz={chat.with} chatId={chat.id} blocked={blocked} onClose={() => setOpen(null)} />}
      {open === 'inquiry' && <Inquiry chat={chat} onClose={() => setOpen(null)} />}
      {open === 'quote' && inquiries && quotations && <Quote chat={chat} inquiries={inquiries} quotations={quotations} onClose={() => setOpen(null)} />}
    </div>
  )
}
const Fragments = ({ day, children }) => <>{day && <li className="text-center text-xs font-semibold text-slate-500">{day}</li>}{children}</>

const STEP = 30
function Chats({ id }) {
  const me = useB2bProfileQuery().data
  const [f, setF] = useState({ q: '', filter: '', as: '' })
  const [size, setSize] = useState(STEP)
  const set = (patch) => { setF({ ...f, ...patch }); setSize(STEP) }
  const { data, currentData, error, refetch } = useChatsQuery({ page: 1, size, ...(f.q && { q: f.q }), ...(f.as && { as: f.as }), ...(f.filter === 'unread' ? { unread: true } : f.filter && { status: f.filter }) }, { ...NEWS, pollingInterval: 60_000 })
  return (
    <div className="card grid h-[calc(100dvh-8rem)] min-h-[480px] overflow-hidden lg:grid-cols-[320px_1fr]">
      <div className={`min-h-0 flex-col border-r border-slate-100 ${id ? 'hidden lg:flex' : 'flex'}`}>
        <div className="space-y-2 border-b border-slate-100 p-3">
          <h1 className="text-lg font-extrabold">Messages</h1>
          <form role="search" className="relative" onSubmit={(e) => { e.preventDefault(); set({ q: new FormData(e.target).get('q').trim() }) }}><Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" /><input type="search" name="q" maxLength={100} aria-label="Search in messages" placeholder="A business or words" className="input py-2 pl-9 text-sm" /></form>
          <div className="grid grid-cols-2 gap-2">
            <select aria-label="Show" className="input py-1.5 text-xs" value={f.filter} onChange={(e) => set({ filter: e.target.value })}>{CHAT_FILTERS.map(([x, name]) => <option key={x} value={x}>{name}{x === 'unread' && data?.unread ? ` (${data.unread})` : ''}</option>)}</select>
            <select aria-label="Buying or selling" className="input py-1.5 text-xs" value={f.as} onChange={(e) => set({ as: e.target.value })}><option value="">Buying and selling</option><option value="buyer">I buy</option><option value="supplier">I sell</option></select>
          </div>
        </div>
        <div className={`min-h-0 flex-1 overflow-y-auto ${currentData ? '' : 'opacity-60'}`}>
          {!data ? <NotHere error={error} retry={refetch} /> : !data.items.length ? <p className="p-6 text-center text-sm text-slate-500">{f.q || f.filter || f.as ? 'No chat fits.' : 'No messages yet.'}</p> : data.items.map((c) => (
            <Link key={c.id} to={`/seller/b2b/messages/${c.id}`} data-chat={c.with.name} aria-current={c.id === id ? 'page' : undefined} className={`flex gap-3 border-b border-slate-50 px-3 py-3 ${c.id === id ? 'bg-brand-50' : 'hover:bg-slate-50'}`}>
              <BizLogo biz={c.with} className="h-10 w-10 rounded-xl text-lg" />
              <span className="min-w-0 flex-1"><span className="flex items-baseline gap-2"><span className={`min-w-0 flex-1 truncate text-sm ${c.unread ? 'font-extrabold' : 'font-semibold'}`}>{c.with.name}</span><time dateTime={c.lastMessageAt} className="shrink-0 text-[11px] text-slate-500">{dayKey(c.lastMessageAt) === dayIn(0) ? clock(c.lastMessageAt) : fmtDate(c.lastMessageAt).replace(/ \d{4}$/, '')}</time></span>
                <span className={`block truncate text-xs ${c.unread ? 'font-semibold text-slate-800' : 'text-slate-500'}`}>{lastWords(c.last)}</span>
                <span className="mt-1 flex items-center gap-1.5"><Chip look={chatLook(c.status)} /><span className="text-[11px] text-slate-500">{c.as === 'supplier' ? 'You sell' : 'You buy'}</span>{c.unread > 0 && <span aria-label={`${c.unread} unread`} className="ml-auto grid h-5 min-w-5 place-items-center rounded-full bg-rose-600 px-1.5 text-[11px] font-bold text-white">{c.unread}</span>}</span></span>
            </Link>
          ))}
          {data && data.total > data.items.length && size < 100 && <button type="button" className="btn-ghost w-full py-3 text-sm" onClick={() => setSize(Math.min(100, size + STEP))}>Show more</button>}
        </div>
      </div>
      {id ? <Thread key={id} id={id} /> : (
        <div className="hidden flex-col items-center justify-center p-10 text-center lg:flex"><span className="grid h-16 w-16 place-items-center rounded-2xl bg-brand-50 text-brand-600"><MessageSquare size={28} /></span><h2 className="mt-4 font-bold">Choose a chat</h2>{me.isActive && <Link to="/seller/b2b" className="btn-primary mt-4"><Search size={15} /> Find businesses</Link>}</div>
      )}
    </div>
  )
}
export const Messages = ({ id }) => <BusinessGate path={`/seller/b2b/messages${id ? `/${id}` : ''}`}><Chats id={id} /></BusinessGate>

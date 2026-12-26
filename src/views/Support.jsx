'use client'
import { useRef, useState } from 'react'
import { Plus } from 'lucide-react'
import { FilePicker } from '@/components/FilePicker'
import { Chip, NEWS, Wait } from '@/components/order'
import { Pages } from '@/components/Pages'
import { Messages, WriteForm } from '@/components/tickets'
import { EmptyState } from '@/components/ui'
import { fmtDate, useApp } from '@/context/AppContext'
import { ticketLook, TYPES } from '@/lib/tickets'
import { Link, useNavigate, useParams, useSearchParams } from '@/lib/router'
import { problemText, useOpenTicketMutation, useOrdersQuery, useSalesQuery, useTicketQuery, useTicketsQuery } from '@/store/api'

const isSeller = (home) => home.startsWith('/seller')
const Trouble = ({ error, retry, home }) => ([400, 404].includes(error.status)
  ? <EmptyState emoji="🔎" title="We can’t find this" action={<Link to={home} className="btn-primary">My questions</Link>} />
  : <EmptyState emoji="🌧️" title="We can’t show this now" text={problemText(error)} action={<button className="btn-primary" onClick={retry}>Try again</button>} />)

/** `home` is /account/support for customers and /seller/support for shops. */
export function Tickets({ home }) {
  const page = Math.max(1, Number(useSearchParams()[0].get('page')) || 1)
  const { data, error, refetch } = useTicketsQuery({ page, size: 10 }, { ...NEWS, pollingInterval: 60_000 })
  if (!data) return error ? <Trouble error={error} retry={refetch} home={home} /> : <Wait />
  const ask = <Link to={`${home}/new`} className="btn-primary"><Plus size={16} /> Ask a question</Link>
  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div><h1 className="text-2xl font-extrabold">{isSeller(home) ? 'Help from ApePola' : 'Support'}</h1>{!isSeller(home) && <p className="text-sm text-slate-600">Is a product damaged, wrong or missing? Go to <Link to="/account/returns" className="font-semibold text-brand-700 underline">Returns</Link>.</p>}</div>
        {data.items.length > 0 && ask}
      </div>
      {data.items.length ? (
        <ul className="card divide-y divide-slate-100">
          {data.items.map((t) => (
            <li key={t.id} data-ticket={t.number}>
              <Link to={`${home}/${t.id}`} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-4 hover:bg-slate-50">
                <span className="min-w-0 flex-1 basis-48"><b className="block break-words">{t.subject}</b><span className="text-xs text-slate-500">{t.number}{t.parcel && ` · ${t.parcel.number}`} · {fmtDate(t.lastMessageAt, true)}</span></span>
                <Chip look={ticketLook(t)} />
              </Link>
            </li>
          ))}
        </ul>
      ) : <EmptyState emoji="💬" title="No questions yet" text="Write to us about a payment, a delivery, your account or anything else." action={ask} />}
      <Pages list={data} />
    </div>
  )
}

/** The newest parcels, to choose from. The one from the link comes first, also when it is older. */
function useParcels(seller, first) {
  const orders = useOrdersQuery(1, { skip: seller })
  const sales = useSalesQuery({ page: 1, size: 10 }, { skip: !seller })
  const list = seller ? sales.data?.items.map((p) => ({ id: p.id, number: p.number, with: p.customer.name })) : orders.data?.items.flatMap((o) => o.parcels.map((p) => ({ id: p.id, number: p.number, with: p.store.name })))
  const all = list ?? []
  return first.id && !all.some((p) => p.id === first.id) ? [first, ...all] : all
}

export function NewTicket({ home }) {
  const seller = isSeller(home)
  const { toast } = useApp()
  const go = useNavigate()
  const [params] = useSearchParams()
  const parcels = useParcels(seller, { id: params.get('parcel') ?? '', number: params.get('number') ?? 'This order' })
  const [open, { isLoading, error }] = useOpenTicketMutation()
  const [f, setF] = useState({ type: '', parcelId: params.get('parcel') ?? '', subject: '', text: '', files: [] })
  const set = (patch) => setF((x) => ({ ...x, ...patch }))
  const sent = useRef(false)
  const submit = async (e) => {
    e.preventDefault()
    if (sent.current || !f.subject.trim() || !f.text.trim()) return
    sent.current = true
    const { data } = await open({ type: f.type, subject: f.subject.trim(), text: f.text.trim(), parcelId: f.parcelId || undefined, files: f.files })
    if (!data) { sent.current = false; return }
    toast('We got your question')
    go(`${home}/${data.id}`, { replace: true })
  }
  return (
    <div>
      <Link to={home} className="text-xs font-semibold text-brand-700">← All questions</Link>
      <h1 className="mb-5 mt-1 text-2xl font-extrabold">Ask ApePola</h1>
      <form onSubmit={submit} className="card space-y-4 p-6">
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block"><span className="label">What is it about?</span><select required className="input" value={f.type} onChange={(e) => set({ type: e.target.value })}><option value="">Choose</option>{Object.entries(TYPES).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label>
          <label className="block"><span className="label">Which order? (if it is about one)</span><select className="input" value={f.parcelId} onChange={(e) => set({ parcelId: e.target.value })}><option value="">No order</option>{parcels.map((p) => <option key={p.id} value={p.id}>{p.number}{p.with && ` · ${p.with}`}</option>)}</select></label>
        </div>
        {f.type === 'return' && !seller && <p className="rounded-xl bg-sun-50 p-3 text-sm">Do you want to return a product? <Link to={f.parcelId ? `/account/returns/new?parcel=${f.parcelId}` : '/account/returns'} className="font-semibold text-brand-700 underline">Ask for a return</Link>. The shop then answers within 2 days.</p>}
        <label className="block"><span className="label">Your question in a few words</span><input required maxLength={150} className="input" value={f.subject} onChange={(e) => set({ subject: e.target.value })} /></label>
        <label className="block"><span className="label">Tell us more</span><textarea required rows={5} maxLength={5000} className="input" value={f.text} onChange={(e) => set({ text: e.target.value })} /></label>
        <FilePicker pdf label="Photos or files (if you have them)" hint="Up to 5. Only you and ApePola can see them. Never send a password or a full card number." value={f.files} onChange={(files) => set({ files })} />
        {error && <p role="alert" className="text-sm text-rose-700">{problemText(error)}</p>}
        <button disabled={isLoading} className="btn-primary">{isLoading ? 'Sending…' : 'Send to ApePola'}</button>
      </form>
    </div>
  )
}

export function Ticket({ home }) {
  const { id } = useParams()
  const { data: t, error, refetch } = useTicketQuery(id, { ...NEWS, pollingInterval: 20_000 })
  if (!t) return error ? <Trouble error={error} retry={refetch} home={home} /> : <Wait />
  const solved = t.status === 'resolved'
  return (
    <div className="space-y-5">
      <div>
        <Link to={home} className="text-xs font-semibold text-brand-700">← All questions</Link>
        <div className="mt-1 flex flex-wrap items-start justify-between gap-3"><h1 className="min-w-0 break-words text-2xl font-extrabold">{t.subject}</h1><Chip look={ticketLook(t)} /></div>
        <p className="text-sm text-slate-500">{t.number} · {TYPES[t.type]}{t.parcel && ` · ${t.parcel.number}`}</p>
      </div>
      <div className="card p-6"><Messages ticket={t} /></div>
      <div className="card p-6">
        {solved && <p className="mb-4 rounded-xl bg-brand-50 p-3 text-sm">We marked this as solved. Is there still a problem? Write again, and we open it.</p>}
        <WriteForm id={t.id} label={solved ? 'There is still a problem' : 'Write more'} hint="We send you a message when we answer." />
      </div>
    </div>
  )
}

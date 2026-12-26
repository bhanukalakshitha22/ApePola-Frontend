'use client'
import { useRef } from 'react'
import { Check, Search, ShieldAlert } from 'lucide-react'
import { StaffGate, Tabs } from '@/components/finance'
import { Chip, NEWS, Wait } from '@/components/order'
import { Pages } from '@/components/Pages'
import { Messages, WriteForm } from '@/components/tickets'
import { EmptyState } from '@/components/ui'
import { fmtDate, useApp } from '@/context/AppContext'
import { holdsMoney, PRIORITIES, staffLook, TICKET_TABS, TYPES } from '@/lib/tickets'
import { useSearchParams } from '@/lib/router'
import { problemText, useHandleTicketMutation, useOfficersQuery, useStaffTicketQuery, useStaffTicketsQuery } from '@/store/api'

const AS = { customer: 'Customer', seller: 'Shop' }
const High = () => <span className="chip bg-rose-50 text-rose-600"><ShieldAlert size={11} /> High</span>

function Work({ id, onBack }) {
  const { user, toast } = useApp()
  const { data, currentData: t, error, refetch } = useStaffTicketQuery(id, { ...NEWS, pollingInterval: 20_000 })
  const { data: officers } = useOfficersQuery()
  const [handle, { isLoading, error: refused }] = useHandleTicketMutation()
  const sent = useRef(false)
  if (!t) return error ? <EmptyState emoji="🌧️" title="We can’t show this ticket" text={problemText(error)} action={<button className="btn-primary" onClick={refetch}>Try again</button>} /> : <Wait key={data?.id} />
  const change = async (body, done) => {
    if (sent.current) return
    sent.current = true
    const x = await handle({ id, ...body })
    sent.current = false
    if (!x.error) toast(done)
  }
  const { from } = t
  const own = from.id === user?.id
  const solved = t.status === 'resolved'
  return (
    <section className="card min-w-0" aria-label={`Ticket ${t.number}`}>
      <div className="space-y-3 border-b border-slate-100 p-5">
        <button className="text-xs font-semibold text-brand-700 xl:hidden" onClick={onBack}>← All tickets</button>
        <div className="flex flex-wrap items-start justify-between gap-2"><h2 className="min-w-0 break-words text-lg font-bold">{t.subject}</h2><Chip look={staffLook(t)} /></div>
        <p className="break-words text-sm text-slate-600">{t.number} · {TYPES[t.type]}{t.parcel && <> · <b>{t.parcel.number}</b></>}<br />{AS[from.as]}: <b>{from.name}</b>{from.phone && <> · <a className="text-brand-700" href={`tel:+${from.phone}`}>+{from.phone}</a></>}{from.email && ` · ${from.email}`}</p>
        {holdsMoney(t) && <p className="rounded-xl bg-sun-50 p-3 text-sm">The shop’s money for this parcel waits until you mark this ticket as solved.</p>}
        {own ? <p className="rounded-xl bg-slate-100 p-3 text-sm">This is your own ticket, so a colleague must handle it.</p> : (
          <div className="flex flex-wrap items-end gap-3">
            <label className="text-xs font-semibold text-slate-500">Who helps<select disabled={isLoading} className="input mt-1 py-1.5 text-sm" value={t.assignedTo?.id ?? ''} onChange={(e) => e.target.value && change({ assignedTo: e.target.value }, 'Saved')}>{!t.assignedTo && <option value="">Nobody yet</option>}{t.assignedTo && !officers?.some((o) => o.id === t.assignedTo.id) && <option value={t.assignedTo.id}>{t.assignedTo.name}</option>}{officers?.filter((o) => o.id !== from.id).map((o) => <option key={o.id} value={o.id}>{o.name}{o.id === user?.id ? ' (you)' : ''}</option>)}</select></label>
            <label className="text-xs font-semibold text-slate-500">Priority<select disabled={isLoading} className="input mt-1 py-1.5 text-sm" value={t.priority} onChange={(e) => change({ priority: e.target.value }, 'Saved')}>{Object.entries(PRIORITIES).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label>
            {!solved && t.status !== 'escalated' && <button disabled={isLoading} className="btn-outline px-3 py-2 text-xs" onClick={() => change({ status: 'escalated' }, 'We told the administrators')}>Escalate</button>}
            {solved ? <button disabled={isLoading} className="btn-outline px-3 py-2 text-xs" onClick={() => change({ status: 'in_progress' }, 'It is open again')}>Open again</button> : <button disabled={isLoading} className="btn-primary px-3 py-2 text-xs" onClick={() => change({ status: 'resolved' }, 'Solved')}><Check size={14} /> Mark as solved</button>}
          </div>
        )}
        {refused && <p role="alert" className="text-sm text-rose-700">{problemText(refused)}</p>}
      </div>
      <div className="p-5"><Messages ticket={t} staff /></div>
      {!own && <div className="border-t border-slate-100 p-5"><WriteForm key={id} id={id} staff label="Your answer" hint={`${from.name} sees it as “ApePola”, without your name.`} /></div>}
    </section>
  )
}

function Tickets() {
  const [params, setParams] = useSearchParams()
  const id = params.get('ticket')
  const q = params.get('q') ?? ''
  const mine = params.get('mine') === '1'
  const tab = TICKET_TABS.some(([x]) => x === params.get('show')) ? params.get('show') : 'answer'
  const page = Math.max(1, Number(params.get('page')) || 1)
  const { data, currentData, error, refetch } = useStaffTicketsQuery({ ...(q ? { q } : { list: tab }), ...(mine && { assigned: 'me' }), page, size: 20 }, { ...NEWS, pollingInterval: 30_000 })
  const list = { ...(q && { q }), ...(!q && tab !== 'answer' && { show: tab }) }
  const now = { ...list, ...(mine && { mine: '1' }) }
  if (!data) return error ? <EmptyState emoji="🌧️" title="We can’t show this now" text={problemText(error)} action={<button className="btn-primary" onClick={refetch}>Try again</button>} /> : <Wait />
  const search = (e) => { e.preventDefault(); const x = new FormData(e.target).get('q').trim(); setParams(x ? { q: x } : {}) }
  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-extrabold">Support tickets</h1>
      <div className="flex flex-wrap items-center gap-4">
        <form key={q} onSubmit={search} className="flex w-full max-w-md gap-2"><input name="q" defaultValue={q} maxLength={100} className="input" aria-label="Ticket number, order number or words" placeholder="Ticket, order or words" /><button className="btn-outline" aria-label="Search"><Search size={16} /></button></form>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="accent-brand-600" checked={mine} onChange={(e) => setParams({ ...list, ...(e.target.checked && { mine: '1' }) })} /> Only mine</label>
      </div>
      <Tabs label="Show tickets" tabs={TICKET_TABS} value={q ? '' : tab} counts={data.counts} onChange={(x) => setParams({ ...(x !== 'answer' && { show: x }), ...(mine && { mine: '1' }) })} />
      <div className="grid items-start gap-6 xl:grid-cols-[360px_minmax(0,1fr)]">
        <div className={`min-w-0 ${id ? 'hidden xl:block' : ''} ${currentData ? '' : 'opacity-60'}`} aria-busy={!currentData}>
          {data.items.length ? (
            <ul className="card divide-y divide-slate-100 overflow-hidden">
              {data.items.map((t) => (
                <li key={t.id} data-ticket={t.number}>
                  <button aria-pressed={t.id === id} onClick={() => setParams({ ...now, ...(page > 1 && { page }), ticket: t.id })} className={`block w-full px-4 py-3 text-left ${t.id === id ? 'bg-brand-50' : 'hover:bg-slate-50'}`}>
                    <span className="flex items-center justify-between gap-2"><span className="text-xs font-semibold text-slate-500">{t.number}</span><span className="flex gap-1">{t.priority === 'high' && <High />}<Chip look={staffLook(t)} /></span></span>
                    <span className="mt-1 block break-words font-semibold text-slate-800">{t.subject}</span>
                    <span className="block break-words text-xs text-slate-500">{AS[t.from.as]} {t.from.name} · {TYPES[t.type]} · {fmtDate(t.lastMessageAt, true)}{t.assignedTo && ` · ${t.assignedTo.name} helps`}</span>
                  </button>
                </li>
              ))}
            </ul>
          ) : <EmptyState emoji="🌿" title={q ? 'Nothing found' : tab === 'answer' ? 'Nothing to answer' : 'No tickets here'} />}
          <Pages list={data} />
        </div>
        {id ? <Work key={id} id={id} onBack={() => setParams(now)} /> : <p className="card hidden p-10 text-center text-sm text-slate-500 xl:block">Choose a ticket to read it.</p>}
      </div>
    </div>
  )
}
export function AdminTickets() {
  return <StaffGate role={['support', 'admin']} path="/admin/support"><Tickets /></StaffGate>
}

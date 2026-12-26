'use client'
// Reports about businesses. A chat opens only for the person who handles its report, and every look is written down (B2B-08, B2B-09).
import { useState } from 'react'
import { Eye, Lock } from 'lucide-react'
import { NotHere, Problem, ReasonForm, StaffGate, Tabs, Title } from '@/components/finance'
import { Chip, NEWS } from '@/components/order'
import { Pages } from '@/components/Pages'
import { EmptyState, Modal } from '@/components/ui'
import { BizLine, BizLogo, BizName, useOnce } from '@/components/wholesale'
import { fmtDate, useApp } from '@/context/AppContext'
import { Link, useSearchParams } from '@/lib/router'
import { reportLook } from '@/lib/wholesale'
import { skipToken } from '@reduxjs/toolkit/query/react'
import { useSellerQuery } from '@/store/api'
import { REPORT_PAGE, useBusinessReportsQuery, useMoveBusinessReportMutation, useReadReportedChatMutation } from '@/store/wholesale'
import { ChatFiles, ChatProduct } from '@/views/b2b/Messages'

const TABS = [['', 'To do'], ['closed', 'Closed']]
const KINDS = { requirement: 'Sent a buying request', inquiry: 'Sent an inquiry', quotation: 'Sent a quotation', answer: 'Answered a quotation', order: 'Accepted a quotation' }

function Chat({ report: r }) {
  const [read, { isLoading, error }] = useReadReportedChatMutation()
  const [list, setList] = useState(null)
  const [older, setOlder] = useState(true)
  const load = async () => {
    const { data } = await read({ id: r.id, before: list?.[0]?.seq })
    if (!data) return
    setList([...data.toReversed(), ...(list ?? [])])
    setOlder(data.length === REPORT_PAGE)
  }
  if (!list) return <div className="space-y-2"><button type="button" disabled={isLoading} className="btn-outline" onClick={load}><Eye size={16} /> {isLoading ? 'Loading…' : 'Read the chat'}</button><p className="text-xs text-slate-500">This chat is private. Read it only when you need it for this report. We write down that you looked.</p><Problem error={error} /></div>
  return (
    <div className="rounded-xl ring-1 ring-slate-200">
      <p className="flex items-center gap-2 border-b border-slate-100 p-3 text-xs text-slate-600"><Lock size={13} /> Private chat. Your look is in “Who did what”.</p>
      <ol aria-label="Messages" className="max-h-96 space-y-3 overflow-y-auto p-3">
        {older && <li><button type="button" disabled={isLoading} className="btn-ghost w-full py-1 text-xs" onClick={load}>Older messages</button></li>}
        {list.map((m) => <li key={m.id}><div className="text-xs text-slate-500"><b className="text-slate-800">{m.from === r.reported.id ? r.reported.name : r.reporter.name}</b> · {fmtDate(m.at, true)}</div>{KINDS[m.kind] && <p className="text-xs font-semibold text-brand-700">{KINDS[m.kind]}</p>}{m.product && <ChatProduct product={m.product} />}{m.text && <p className="whitespace-pre-line break-words">{m.text}</p>}<ChatFiles files={m.files} home={`/admin/business-reports/${r.id}/files/`} /></li>)}
      </ol>
      <Problem error={error} />
    </div>
  )
}

/** An administrator suspends the person, and then the shop and wholesale stop too (AUTH-07). */
function Suspend({ businessId }) {
  const admin = !!useApp().user?.roles.includes('admin')
  const { data } = useSellerQuery(admin ? businessId : skipToken)
  const contact = data?.contact.email ?? data?.contact.phone
  if (!admin) return <p className="text-slate-600">Is it serious? Ask an administrator to suspend the owner. Then the shop and wholesale stop too.</p>
  return <p className="text-slate-600">Is it serious? You can suspend the owner in <Link to={contact ? `/admin/people?q=${encodeURIComponent(contact)}` : '/admin/people'} className="font-semibold text-brand-700 underline">People &amp; roles</Link>. Then the shop and wholesale stop too.</p>
}

function Report({ report: r, onClose }) {
  const { user, toast } = useApp()
  const once = useOnce()
  const [move, { isLoading, error }] = useMoveBusinessReportMutation()
  const [closing, setClosing] = useState(false)
  const mine = r.status === 'handling' && r.handledBy === user?.id
  const go = once(async (step, reason) => {
    if ((await move({ id: r.id, step, reason })).error) return
    if (step === 'close') { toast('The report is closed'); onClose() }
  })
  return (
    <Modal open onClose={onClose} title={`Report about ${r.reported.name}`} wide>
      <div className="space-y-5 text-sm">
        <div className="grid gap-3 sm:grid-cols-2">{[['Reported', r.reported], ['Reported by', r.reporter]].map(([label, b]) => <div key={label} className="flex items-center gap-3 rounded-xl bg-slate-50 p-3"><BizLogo biz={b} /><div className="min-w-0"><div className="text-xs text-slate-500">{label}</div><BizName biz={b} link={false} /><BizLine biz={b} /></div></div>)}</div>
        <div><div className="flex flex-wrap items-center gap-2"><Chip look={reportLook(r.status)} /><span className="text-xs text-slate-500">{fmtDate(r.createdAt, true)}</span></div><p className="mt-2 whitespace-pre-line break-words rounded-xl bg-rose-50 p-3">{r.reason}</p></div>
        {r.status === 'closed' && <p className="whitespace-pre-line break-words rounded-xl bg-slate-50 p-3"><b>What we did:</b> {r.outcome}</p>}
        {r.status === 'handling' && !mine && <p className="rounded-xl bg-sun-50 p-3">A colleague handles this report. Only they can read the chat and close it.</p>}
        {mine && (r.conversationId ? <Chat report={r} /> : <p className="text-slate-600">This report has no chat.</p>)}
        <Problem error={error} />
        {r.status === 'open' && <button type="button" disabled={isLoading} className="btn-primary" onClick={() => go('start')}>I handle this</button>}
        {mine && !closing && <div className="space-y-3 border-t border-slate-100 pt-4">
          <Suspend businessId={r.reported.id} />
          <button type="button" className="btn-primary" onClick={() => setClosing(true)}>Close this report…</button></div>}
        {closing && <ReasonForm label="What did you find, and what did you do? Only staff read this." danger={false} button="Close the report" reasons={['Nothing wrong.', 'We talked to the business.', 'The owner is suspended.']} busy={isLoading} onSend={(reason) => go('close', reason)} onBack={() => setClosing(false)} />}
      </div>
    </Modal>
  )
}

function List() {
  const [params, setParams] = useSearchParams()
  const status = params.get('status') === 'closed' ? 'closed' : ''
  const page = Math.max(1, Number(params.get('page')) || 1)
  const { data, currentData, error, refetch } = useBusinessReportsQuery({ ...(status && { status }), page, size: 20 }, { ...NEWS, pollingInterval: 60_000 })
  const [open, setOpen] = useState(null)
  const shown = open && (data?.items.find((r) => r.id === open.id) ?? open)
  return (
    <div className="space-y-5">
      <Title title="Reported businesses" text="Businesses report others from wholesale here. The oldest is first." />
      <Tabs label="Show reports" tabs={TABS} value={status} onChange={(x) => setParams(x ? { status: x } : {})} />
      {!data ? <NotHere error={error} retry={refetch} /> : data.items.length ? <ul className={`card divide-y divide-slate-100 ${currentData ? '' : 'opacity-60'}`}>{data.items.map((r) => <li key={r.id}><button type="button" data-report={r.reported.name} className="flex w-full flex-wrap items-center gap-x-4 gap-y-2 px-5 py-4 text-left text-sm hover:bg-slate-50" onClick={() => setOpen(r)}><BizLogo biz={r.reported} /><span className="min-w-0 flex-1 basis-52"><b className="break-words">{r.reported.name}</b><span className="line-clamp-2 break-words text-slate-600">{r.reason}</span><span className="text-xs text-slate-500">From {r.reporter.name} · {fmtDate(r.createdAt, true)}</span></span><Chip look={reportLook(r.status)} /></button></li>)}</ul>
        : <EmptyState emoji="🛡️" title={status ? 'No closed reports' : 'No reports to handle'} />}
      {data && <Pages list={data} />}
      {shown && <Report key={shown.id} report={shown} onClose={() => setOpen(null)} />}
    </div>
  )
}
export const BusinessReports = () => <StaffGate role={['admin', 'support']} path="/admin/b2b"><List /></StaffGate>

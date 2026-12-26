'use client'
import { useRef, useState } from 'react'
import { AuditLines } from '@/components/audit'
import { Fact, NotHere, Problem, ReasonForm, SearchBox, StaffGate, Tabs, Title } from '@/components/finance'
import { NEWS } from '@/components/order'
import { Pages } from '@/components/Pages'
import { EmptyState, Modal } from '@/components/ui'
import { fmtDate, useApp } from '@/context/AppContext'
import { ROLES } from '@/lib/admin'
import { Link, useSearchParams } from '@/lib/router'
import { useAuditLogQuery, usePeopleQuery, useSetRoleMutation, useSuspendPersonMutation } from '@/store/api'

const TABS = [['', 'Everyone'], ['staff', 'Staff'], ['suspended', 'Suspended']]
const Marks = ({ person: p }) => <>{p.suspendedAt && <span className="chip bg-rose-50 text-rose-700">Suspended</span>}{!p.verifiedAt && <span className="chip bg-slate-100 text-slate-600">Has not confirmed the code</span>}{p.roles.map((r) => <span key={r} className="chip bg-brand-50 text-brand-700">{ROLES[r][0]}</span>)}</>

function Roles({ person: p }) {
  const { toast } = useApp()
  const [set, { isLoading, error }] = useSetRoleMutation()
  const [asking, setAsking] = useState(null)
  const sent = useRef(false)
  const change = async (role) => {
    if (sent.current) return
    sent.current = true
    const on = !p.roles.includes(role)
    const { error: no } = await set({ id: p.id, role, on })
    sent.current = false
    if (no) return
    toast(on ? `${p.name} has the role now` : 'The role is gone')
    setAsking(null)
  }
  return (
    <section className="space-y-2">
      <h3 className="font-bold">Roles</h3>
      <ul className="divide-y divide-slate-100 rounded-xl ring-1 ring-slate-200">
        {Object.entries(ROLES).map(([role, [name, text]]) => {
          const has = p.roles.includes(role)
          return (
            <li key={role} data-role={role} className="space-y-3 p-3">
              <div className="flex flex-wrap items-center gap-3"><div className="min-w-0 flex-1 basis-48"><b>{name}</b>{has && <span className="chip ml-2 bg-brand-50 text-brand-700">Has it</span>}<div className="text-xs text-slate-500">{text}</div></div>{asking !== role && <button type="button" className={`${has ? 'btn-ghost' : 'btn-outline'} px-3 py-1.5 text-xs`} onClick={() => setAsking(role)}>{has ? 'Take away…' : 'Give…'}</button>}</div>
              {asking === role && <div className="space-y-2 rounded-xl bg-sun-50 p-3"><p>{has ? `${p.name} cannot open these pages any more.` : `${p.name} can open these pages at once. Is this the right person?`}</p><div className="flex gap-2"><button type="button" className="btn-ghost flex-1" onClick={() => setAsking(null)}>Back</button><button type="button" disabled={isLoading} className={`${has ? 'btn-danger' : 'btn-primary'} flex-1`} onClick={() => change(role)}>{has ? 'Take it away' : 'Give the role'}</button></div></div>}
            </li>
          )
        })}
      </ul>
      <Problem error={error} />
    </section>
  )
}

function Suspend({ person: p }) {
  const { toast } = useApp()
  const [move, { isLoading, error }] = useSuspendPersonMutation()
  const [asking, setAsking] = useState(false)
  const sent = useRef(false)
  const off = !!p.suspendedAt
  const send = async (reason) => {
    if (sent.current) return
    sent.current = true
    const { error: no } = await move({ id: p.id, step: off ? 'reactivate' : 'suspend', reason })
    sent.current = false
    if (no) return
    toast(off ? `${p.name} can log in again` : `${p.name} is suspended`)
    setAsking(false)
  }
  if (!asking) return <button type="button" className={`${off ? 'btn-primary' : 'btn-outline'} w-full`} onClick={() => setAsking(true)}>{off ? 'Let this person log in again…' : 'Suspend this person…'}</button>
  return (
    <div className="space-y-3">
      <p className="rounded-xl bg-sun-50 p-3">{off ? `${p.name} can log in again, with the same password. If this person has an approved shop, customers see it again.` : <>{p.name} is logged out at once and cannot log in. If this person has a shop, <b>it is hidden too</b>. New orders that the shop did not accept are cancelled after 24 hours, and the customer gets the money back. Orders that it accepted stay open, so please talk to those customers.</>}</p>
      <ReasonForm label="Why? Only administrators see this." danger={!off} reasons={off ? ['We checked it.'] : ['Fake products.', 'Asked customers to pay outside ApePola.', 'Rude to customers.', 'The account was stolen.']} button={off ? 'Let them log in' : 'Suspend'} busy={isLoading} onBack={() => setAsking(false)} onSend={send} />
      <Problem error={error} />
    </div>
  )
}

function Person({ person: p }) {
  const { user } = useApp()
  const me = user.id === p.id
  const { currentData: log } = useAuditLogQuery({ entityType: 'user', entityId: p.id, page: 1, size: 5 }, NEWS)
  return (
    <div className="space-y-5 text-sm">
      <div className="flex flex-wrap gap-2"><Marks person={p} /></div>
      <dl className="divide-y divide-slate-100 rounded-xl px-4 ring-1 ring-slate-200">
        {p.email && <Fact label="Email">{p.email}</Fact>}
        {p.phone && <Fact label="Mobile"><a className="text-brand-700" href={`tel:+${p.phone}`}>+{p.phone}</a></Fact>}
        <Fact label="Joined">{fmtDate(p.createdAt)}</Fact>
        {p.suspendedAt && <Fact label="Suspended">{fmtDate(p.suspendedAt, true)}</Fact>}
        <Fact label="Orders"><Link className="text-brand-700" to={`/admin/orders?q=${encodeURIComponent(p.email ?? p.phone)}`}>See the orders</Link></Fact>
      </dl>
      {me ? <p className="rounded-xl bg-slate-50 p-3 text-slate-600">This is you. Another administrator must change your roles.</p> : <><Roles person={p} /><Suspend person={p} /></>}
      {log?.items.length > 0 && <section><h3 className="font-bold">What administrators did</h3><AuditLines items={log.items} /></section>}
    </div>
  )
}

function List() {
  const [params, setParams] = useSearchParams()
  const status = TABS.some(([x]) => x === params.get('status')) ? params.get('status') : ''
  const q = params.get('q') ?? ''
  const go = (next) => setParams(Object.fromEntries(Object.entries({ status, q, ...next }).filter(([, v]) => v)))
  const { data, currentData, error, refetch } = usePeopleQuery({ ...(status && { status }), ...(q && { q }), page: Math.max(1, Number(params.get('page')) || 1), size: 20 }, NEWS)
  const [open, setOpen] = useState(null)
  if (!data) return <NotHere error={error} retry={refetch} />
  // The newest facts while the window is open. After a step, the person may have left this list.
  const person = open && { ...open, ...data.items.find((x) => x.id === open.id) }
  return (
    <div className="space-y-5">
      <Title title="People & roles" text="Everyone with an account. One person can buy and sell." />
      <Tabs label="Show people" tabs={TABS} value={status} onChange={(x) => go({ status: x })} />
      <SearchBox label="Name, email or mobile number" value={q} onSearch={(x) => go({ q: x })} />
      <Problem error={error} />
      {data.items.length ? (
        <ul className={`card divide-y divide-slate-100 ${currentData ? '' : 'opacity-60'}`} aria-busy={!currentData}>
          {data.items.map((p) => (
            <li key={p.id} data-person={p.email ?? p.phone} className="flex flex-wrap items-center gap-2 px-5 py-4 text-sm">
              <div className="min-w-0 flex-1 basis-48 break-words"><b>{p.name}</b><div className="text-xs text-slate-500">{[p.email, p.phone && `+${p.phone}`].filter(Boolean).join(' · ')} · Joined {fmtDate(p.createdAt)}</div></div>
              <Marks person={p} />
              <button className="btn-outline px-3 py-1.5 text-xs" onClick={() => setOpen(p)}>Open</button>
            </li>
          ))}
        </ul>
      ) : <EmptyState emoji="👥" title={q ? 'Nothing found' : 'Nobody here'} />}
      <Pages list={data} />
      {person && <Modal open wide onClose={() => setOpen(null)} title={person.name}><Person person={person} /></Modal>}
    </div>
  )
}
export const AdminPeople = () => <StaffGate role="admin" path="/admin/people"><List /></StaffGate>

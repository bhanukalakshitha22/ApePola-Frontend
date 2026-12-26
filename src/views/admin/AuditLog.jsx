'use client'
import { AuditLines } from '@/components/audit'
import { NotHere, Problem, SearchBox, StaffGate, Title } from '@/components/finance'
import { NEWS } from '@/components/order'
import { Pages } from '@/components/Pages'
import { EmptyState } from '@/components/ui'
import { AUDIT_TYPES } from '@/lib/admin'
import { useSearchParams } from '@/lib/router'
import { useAuditLogQuery } from '@/store/api'

const isDay = (x) => /^\d{4}-\d\d-\d\d$/.test(x ?? '')
function List() {
  const [params, setParams] = useSearchParams()
  const f = { entityType: params.get('about') ?? '', q: params.get('q') ?? '', from: isDay(params.get('from')) ? params.get('from') : '', to: isDay(params.get('to')) ? params.get('to') : '' }
  const go = (next) => { const { entityType: about, ...x } = { ...f, ...next }; setParams(Object.fromEntries(Object.entries({ about, ...x }).filter(([, v]) => v))) }
  const { data, currentData, error, refetch } = useAuditLogQuery({ ...Object.fromEntries(Object.entries(f).filter(([, v]) => v)), page: Math.max(1, Number(params.get('page')) || 1), size: 30 }, NEWS)
  if (!data) return <NotHere error={error} retry={refetch} />
  return (
    <div className="space-y-5">
      <Title title="Who did what" text="Important steps of staff and shop owners. Nobody can change or delete these lines." />
      <div className="flex flex-wrap items-end gap-3">
        <label className="text-xs text-slate-500">About<select className="input mt-1" value={f.entityType} onChange={(e) => go({ entityType: e.target.value })}>{AUDIT_TYPES.map(([x, name]) => <option key={x} value={x}>{name}</option>)}</select></label>
        <label className="text-xs text-slate-500">From<input type="date" className="input mt-1" value={f.from} max={f.to || undefined} onChange={(e) => go({ from: e.target.value })} /></label>
        <label className="text-xs text-slate-500">To<input type="date" className="input mt-1" value={f.to} min={f.from || undefined} onChange={(e) => go({ to: e.target.value })} /></label>
        <SearchBox label="Name or email of the person who did it" value={f.q} onSearch={(q) => go({ q })} />
      </div>
      <Problem error={error} />
      {data.items.length ? <div className={`card px-5 ${currentData ? '' : 'opacity-60'}`} aria-busy={!currentData}><AuditLines items={data.items} /></div> : <EmptyState emoji="📜" title="Nothing here" />}
      <Pages list={data} />
    </div>
  )
}
export const AdminAudit = () => <StaffGate role="admin" path="/admin/audit"><List /></StaffGate>

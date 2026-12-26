'use client'
// Small parts that the staff pages share.
import { useEffect, useState } from 'react'
import { Copy, ExternalLink, FileText, Search } from 'lucide-react'
import LoginGate from '@/components/LoginGate'
import { useNewTab, Wait } from '@/components/order'
import { EmptyState } from '@/components/ui'
import { useApp } from '@/context/AppContext'
import { problemText } from '@/store/api'

const STAFF = { finance: 'finance staff', admin: 'administrators', support: 'support staff' }
function Role({ role, children }) {
  const { user } = useApp()
  if (!user) return <Wait />
  const roles = [role].flat()
  return roles.some((x) => user.roles.includes(x)) ? children : <EmptyState emoji="🔒" title={`Only for ${roles.map((x) => STAFF[x]).join(' and ')}`} text={`Your account does not have the ${roles.join(' or ')} role. An administrator can give it to you.`} />
}
/** `role` is one role, or a list when each of them is enough. The backend checks it again every time. */
export const StaffGate = ({ role, path, children }) => <LoginGate path={path} text="Log in with your staff account."><Role role={role}>{children}</Role></LoginGate>
/** Finance work needs the finance role, even for an administrator (ADM-02). */
export const FinanceGate = ({ path, children }) => <StaffGate role="finance" path={path}>{children}</StaffGate>

/** Instead of a page whose data is not here: a problem with "Try again", or an empty box while it loads. */
export const NotHere = ({ error, retry }) => (error ? <EmptyState emoji="🌧️" title="We can’t show this now" text={problemText(error)} action={<button className="btn-primary" onClick={retry}>Try again</button>} /> : <Wait />)
export const Problem = ({ error, children }) => ((error || children) ? <p role="alert" className="text-sm font-semibold text-rose-700">{children || problemText(error)}</p> : null)
export const Title = ({ title, text, children }) => <div className="flex flex-wrap items-center justify-between gap-3"><div className="min-w-0"><h1 className="text-2xl font-extrabold">{title}</h1>{text && <p className="text-sm text-slate-500">{text}</p>}</div>{children}</div>
/** `value` is in the address of the page, so "back" works. */
export function SearchBox({ label, value, onSearch }) {
  return (
    <form key={value} role="search" onSubmit={(e) => { e.preventDefault(); onSearch(new FormData(e.target).get('q').trim()) }} className="relative w-full max-w-sm">
      <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
      <input type="search" name="q" aria-label={label} placeholder={label} maxLength={100} defaultValue={value} className="input pl-9" />
    </form>
  )
}

export const Fact = ({ label, children }) => <div className="flex justify-between gap-4 py-2"><dt className="shrink-0 text-slate-500">{label}</dt><dd className="min-w-0 break-words text-right font-semibold">{children}</dd></div>

export function Tabs({ label, tabs, value, counts, onChange }) {
  return (
    <div className="no-scrollbar flex gap-2 overflow-x-auto" role="group" aria-label={label}>
      {tabs.map(([key, name]) => <button type="button" key={key} aria-pressed={value === key} onClick={() => onChange(key)} className={`shrink-0 rounded-full px-4 py-2 text-sm font-semibold ${value === key ? 'bg-brand-600 text-white' : 'bg-white text-slate-600 ring-1 ring-slate-200'}`}>{name}{counts && <span className="ml-2 opacity-70">{counts[key] ?? 0}</span>}</button>)}
    </div>
  )
}

export function Copyable({ text }) {
  const { toast } = useApp()
  const copy = () => navigator.clipboard.writeText(text).then(() => toast('Copied'), () => toast('We could not copy it.', 'error'))
  return <span className="inline-flex items-center gap-1">{text}<button type="button" onClick={copy} aria-label={`Copy ${text}`} className="rounded p-1 text-brand-700 hover:bg-brand-50"><Copy size={13} /></button></span>
}

/** One line to fill in before a step: the bank's number, or why it did not work. */
export function StepForm({ label, field, button, danger, busy, onSend }) {
  const [value, setValue] = useState('')
  const submit = (e) => { e.preventDefault(); if (value.trim()) onSend({ [field]: value.trim() }) }
  return (
    <form onSubmit={submit} className="space-y-3">
      <label className="block"><span className="label">{label}</span><input required autoComplete="off" maxLength={field === 'reason' ? 500 : 60} value={value} onChange={(e) => setValue(e.target.value)} className="input" /></label>
      <button disabled={busy} className={`${danger ? 'btn-danger' : 'btn-primary'} w-full`}>{button}</button>
    </form>
  )
}

/** Why not? With buttons for the usual reasons. */
export function ReasonForm({ button, reasons = [], label = 'Why? The seller reads this.', danger = true, busy, onSend, onBack }) {
  const [reason, setReason] = useState('')
  return (
    <form onSubmit={(e) => { e.preventDefault(); if (reason.trim()) onSend(reason.trim()) }} className="space-y-3">
      <label className="block"><span className="label">{label}</span><textarea required autoFocus rows={3} maxLength={500} className="input" value={reason} onChange={(e) => setReason(e.target.value)} /></label>
      <div className="flex flex-wrap gap-1.5">{reasons.map((r) => <button key={r} type="button" onClick={() => setReason((old) => (old.includes(r) ? old : `${old.trim()} ${r}`.trim()))} className="chip bg-slate-100 text-slate-600 hover:bg-brand-50">{r}</button>)}</div>
      <div className="flex gap-2"><button type="button" disabled={busy} className="btn-ghost flex-1" onClick={onBack}>Back</button><button disabled={busy} className={`${danger ? 'btn-danger' : 'btn-primary'} flex-1`}>{button}</button></div>
    </form>
  )
}

/** A private photo or PDF. Its link lives five minutes, so it is asked again each time. */
export function FileView({ useLink, id, alt, onSeen }) {
  const [ask, { data, error }] = useLink()
  const [broken, setBroken] = useState(false)
  const openTab = useNewTab()
  useEffect(() => { ask(id) }, [ask, id])
  useEffect(() => { if (data) onSeen?.(data) }, [data, onSeen])
  const pdf = data && new URL(data.url).pathname.endsWith('.pdf')
  return (
    <div className="space-y-2">
      <div className="grid min-h-60 place-items-center overflow-hidden rounded-xl bg-slate-100 text-sm text-slate-600">
        {error || broken ? <p role="alert" className="p-4 text-center">{error ? problemText(error) : 'We can’t show this file here. Open it in a new tab.'}</p>
          : !data ? <span aria-busy="true">Loading…</span>
            : pdf ? <span className="flex flex-col items-center gap-2 p-6"><FileText size={40} /> PDF file</span>
              : <img src={data.url} alt={alt} onError={() => setBroken(true)} className="max-h-[60vh] w-full object-contain" />}
      </div>
      <button type="button" className="btn-outline w-full" onClick={() => openTab(() => ask(id))}><ExternalLink size={14} /> Open in a new tab</button>
    </div>
  )
}

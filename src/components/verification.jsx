'use client'
import { useState } from 'react'
import { BadgeCheck, Check, Clock, FileText, Minus, ShieldQuestion, Upload, X } from 'lucide-react'
import { useApp, fmtDate } from '@/context/AppContext'
import { useVerification } from '@/context/VerificationContext'
import { CHECKS, REJECT_REASONS } from '@/data/verification'
import { Modal, StatusChip } from '@/components/ui'

const LABEL = { business: 'verBusiness', identity: 'verIdentity', none: 'verNone' }
const STATUS = { approved: 'Approved', pending: 'Under review', rejected: 'Rejected' }

/** Small tick beside a shop name: filled for a verified business, outlined for a verified identity. */
export function VerifiedTick({ id, size = 15 }) {
  const { t } = useApp()
  const level = useVerification().levelOf(id)
  if (level === 'none') return null
  return (
    <span role="img" aria-label={t(LABEL[level])} title={t(LABEL[level])} className="inline-flex shrink-0">
      <BadgeCheck size={size} className={level === 'business' ? 'fill-brand-600 text-white' : 'text-brand-600'} />
    </span>
  )
}

/** Badge with words. */
export function VerificationBadge({ id }) {
  const { t } = useApp()
  const level = useVerification().levelOf(id)
  const look = { business: 'bg-brand-600 text-white', identity: 'bg-brand-50 text-brand-700 ring-1 ring-brand-200', none: 'bg-slate-100 text-slate-600' }[level]
  const Icon = level === 'none' ? ShieldQuestion : BadgeCheck
  return <span className={`chip gap-1 whitespace-nowrap ${look}`}><Icon size={13} /> {t(LABEL[level])}</span>
}

/** Badge that opens an explanation of what was checked. It never shows the documents or their numbers. */
export function VerificationInfo({ id, name }) {
  const { recordOf } = useVerification()
  const [open, setOpen] = useState(false)
  const rec = recordOf(id)
  return (
    <>
      <button type="button" className="rounded-full hover:opacity-80" aria-haspopup="dialog" onClick={() => setOpen(true)}><VerificationBadge id={id} /></button>
      <Modal open={open} onClose={() => setOpen(false)} title={`What we checked: ${name}`}>
        <ul className="space-y-3">
          {Object.entries(CHECKS).map(([k, c]) => {
            const ok = rec[k]?.status === 'approved'
            return (
              <li key={k} className="flex items-start gap-3 rounded-xl bg-slate-50 p-3 text-sm">
                <span className={`grid h-7 w-7 shrink-0 place-items-center rounded-full ${ok ? 'bg-brand-600 text-white' : 'bg-slate-200 text-slate-500'}`}>{ok ? <Check size={15} /> : <Minus size={15} />}</span>
                <span><b className="text-slate-800">{c.label}</b><span className="block text-slate-600">{ok ? `${c.help} Approved ${fmtDate(rec[k].at)}.` : 'Not verified.'}</span></span>
              </li>
            )
          })}
        </ul>
        <p className="mt-4 text-xs text-slate-500">Many home and individual sellers don&apos;t have a business registration. The badge shows that we checked the documents. It is not a promise about product quality.</p>
      </Modal>
    </>
  )
}

/** Admin: approve or reject each document of one seller. */
export function VerificationChecks({ id, name, checks = Object.keys(CHECKS) }) {
  const { recordOf, decideCheck } = useVerification()
  const [rejecting, setRejecting] = useState(null)
  const [reason, setReason] = useState('')
  const rec = recordOf(id)
  return (
    <div className="space-y-3">
      {checks.map((k) => {
        const c = CHECKS[k]
        const r = rec[k]
        return (
          <div key={k} className="rounded-xl p-4 ring-1 ring-slate-200">
            <div className="flex flex-wrap items-center gap-3">
              <FileText size={18} className="shrink-0 text-slate-400" />
              <div className="min-w-40 flex-1">
                <div className="font-semibold text-slate-800">{c.label}</div>
                <div className="text-xs text-slate-500">{!r ? `${c.doc} not submitted` : `${r.file ?? c.doc}${r.number ? ` · ${r.number}` : ''} · ${fmtDate(r.at)}`}</div>
              </div>
              {r && <StatusChip status={STATUS[r.status]} />}
              {r && rejecting !== k && <div className="flex gap-2">
                {r.status !== 'rejected' && <button type="button" className="btn-danger px-3 py-1.5 text-xs" onClick={() => { setRejecting(k); setReason('') }}><X size={14} /> {r.status === 'approved' ? 'Take back' : 'Reject'}</button>}
                {r.status === 'pending' && <button type="button" className="btn-primary px-3 py-1.5 text-xs" onClick={() => decideCheck(id, name, k, 'approved')}><Check size={14} /> Approve</button>}
              </div>}
            </div>
            {r?.status === 'pending' && <p className="mt-2 text-xs text-slate-500">Check: {c.help}</p>}
            {r?.status === 'rejected' && <p className="mt-2 text-xs text-rose-700">Reason: {r.reason}. The seller can send a new document.</p>}
            {rejecting === k && (
              <form className="mt-3 flex flex-wrap items-center gap-2" onSubmit={(e) => { e.preventDefault(); decideCheck(id, name, k, 'rejected', reason); setRejecting(null) }}>
                <select required aria-label="Reason" className="input w-auto flex-1 py-2 text-sm" value={reason} onChange={(e) => setReason(e.target.value)}><option value="">Select a reason</option>{REJECT_REASONS.map((x) => <option key={x}>{x}</option>)}</select>
                <button className="btn-danger px-3 py-2 text-xs">Confirm</button><button type="button" className="btn-ghost px-3 py-2 text-xs" onClick={() => setRejecting(null)}>Cancel</button>
              </form>
            )}
          </div>
        )
      })}
    </div>
  )
}

/** Seller: see the badge customers see, and send a missing or rejected document. */
export function MyVerification({ id }) {
  const { recordOf } = useVerification()
  const rec = recordOf(id)
  return (
    <div className="card p-6">
      <div className="flex flex-wrap items-center justify-between gap-2"><h3 className="font-bold">Verification</h3><VerificationBadge id={id} /></div>
      <p className="mt-1 text-xs text-slate-500">Customers see this badge on your shop and products. They never see your documents.</p>
      <div className="mt-4 space-y-3">{Object.keys(CHECKS).map((k) => <MyCheck key={k} id={id} check={k} r={rec[k]} />)}</div>
    </div>
  )
}

function MyCheck({ id, check, r }) {
  const { submitCheck } = useVerification()
  const c = CHECKS[check]
  const [number, setNumber] = useState('')
  const [file, setFile] = useState('')
  const canSend = !r || r.status === 'rejected'
  return (
    <div className="rounded-xl bg-slate-50 p-4 text-sm">
      <div className="flex items-center justify-between gap-2"><b className="text-slate-800">{c.label}</b>{r && <StatusChip status={STATUS[r.status]} />}</div>
      {r?.status === 'approved' && <p className="mt-1 text-xs text-slate-500">Approved {fmtDate(r.at)}</p>}
      {r?.status === 'pending' && <p className="mt-1 flex items-center gap-1 text-xs text-slate-500"><Clock size={12} /> We are checking {r.file}. This usually takes up to 48 hours.</p>}
      {r?.status === 'rejected' && <p className="mt-1 text-xs text-rose-700">Reason: {r.reason}. Please send it again.</p>}
      {canSend && (
        <form className="mt-3 space-y-2" onSubmit={(e) => { e.preventDefault(); submitCheck(id, check, { file, number: number.trim() }) }}>
          <input required pattern=".*\S.*" aria-label={c.number} className="input bg-white py-2" placeholder={c.number} value={number} onChange={(e) => setNumber(e.target.value)} />
          <label className="btn-outline w-full cursor-pointer py-2 text-xs"><Upload size={14} /> <span className="truncate">{file || `Choose ${c.doc}`}</span><input type="file" accept="image/jpeg,image/png,application/pdf" aria-label={c.doc} className="sr-only" onChange={(e) => setFile(e.target.files[0]?.name ?? '')} /></label>
          <p className="text-xs text-slate-500">Demo: the file is not uploaded. Please don&apos;t use a real document yet.</p>
          <button className="btn-primary w-full py-2 text-xs" disabled={!file}>Send for checking</button>
        </form>
      )}
    </div>
  )
}

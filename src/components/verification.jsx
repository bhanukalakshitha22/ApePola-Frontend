'use client'
import { useState } from 'react'
import { BadgeCheck, Check, Minus, ShieldQuestion } from 'lucide-react'
import { useApp } from '@/context/AppContext'
import { Modal } from '@/components/ui'

const CHECKS = {
  identity: { label: 'Identity', help: 'The NIC matches the owner’s name.' },
  business: { label: 'Business registration', help: 'The BR certificate matches the business and owner names.' },
}
const LABEL = { business: 'verBusiness', identity: 'verIdentity', none: 'verNone' }

/** `level` comes from the backend: 'business', 'identity' or 'none'. */
const checksOf = (level) => ({ identity: level !== 'none', business: level === 'business' })

/** Small tick beside a shop name: filled for a verified business, outlined for a verified identity. */
export function VerifiedTick({ level, size = 15 }) {
  const { t } = useApp()
  if (level === 'none') return null
  return (
    <span role="img" aria-label={t(LABEL[level])} title={t(LABEL[level])} className="inline-flex shrink-0">
      <BadgeCheck size={size} className={level === 'business' ? 'fill-brand-600 text-white' : 'text-brand-600'} />
    </span>
  )
}

/** Badge with words. */
export function VerificationBadge({ level }) {
  const { t } = useApp()
  const look = { business: 'bg-brand-600 text-white', identity: 'bg-brand-50 text-brand-700 ring-1 ring-brand-200', none: 'bg-slate-100 text-slate-600' }[level]
  const Icon = level === 'none' ? ShieldQuestion : BadgeCheck
  return <span className={`chip gap-1 whitespace-nowrap ${look}`}><Icon size={13} /> {t(LABEL[level])}</span>
}

/** Badge that opens an explanation of what was checked. It never shows the documents or their numbers. */
export function VerificationInfo({ level, name }) {
  const [open, setOpen] = useState(false)
  const checks = checksOf(level)
  return (
    <>
      <button type="button" className="rounded-full hover:opacity-80" aria-haspopup="dialog" onClick={() => setOpen(true)}><VerificationBadge level={level} /></button>
      <Modal open={open} onClose={() => setOpen(false)} title={`What we checked: ${name}`}>
        <ul className="space-y-3">
          {Object.entries(CHECKS).map(([k, c]) => {
            const ok = checks[k]
            return (
              <li key={k} className="flex items-start gap-3 rounded-xl bg-slate-50 p-3 text-sm">
                <span className={`grid h-7 w-7 shrink-0 place-items-center rounded-full ${ok ? 'bg-brand-600 text-white' : 'bg-slate-200 text-slate-500'}`}>{ok ? <Check size={15} /> : <Minus size={15} />}</span>
                <span><b className="text-slate-800">{c.label}</b><span className="block text-slate-600">{ok ? `${c.help} Approved.` : 'Not verified.'}</span></span>
              </li>
            )
          })}
        </ul>
        <p className="mt-4 text-xs text-slate-500">Many home and individual sellers don&apos;t have a business registration. The badge shows that we checked the documents. It is not a promise about product quality.</p>
      </Modal>
    </>
  )
}

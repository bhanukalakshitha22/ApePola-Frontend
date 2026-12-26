import { fmtDate } from '@/context/AppContext'
import { actionText, noteText } from '@/lib/admin'

/** Lines of the record that nobody can change (ADM-03). */
export function AuditLines({ items }) {
  return (
    <ul className="divide-y divide-slate-100 text-sm">
      {items.map((a) => (
        <li key={a.id} data-action={a.action} className="py-3">
          <div className="break-words"><b>{actionText(a.action)}</b>{a.about && <> · {a.about}</>}</div>
          {a.reason && <div className="whitespace-pre-wrap break-words text-slate-600">{noteText(a)}</div>}
          <div className="text-xs text-slate-500">{a.byName ?? 'ApePola’s system'} · {fmtDate(a.createdAt, true)}</div>
        </li>
      ))}
    </ul>
  )
}

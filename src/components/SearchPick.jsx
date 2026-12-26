'use client'
import { useEffect, useState } from 'react'
import { problemText } from '@/store/api'

/** Type a part of the name, then choose. `useList` is a query of a public list, and `row` shows one thing of it. */
export function SearchPick({ label, useList, row, hidden = [], onPick }) {
  const [text, setText] = useState('')
  const [q, setQ] = useState('')
  useEffect(() => { const t = setTimeout(() => setQ(text.trim()), 300); return () => clearTimeout(t) }, [text])
  const { currentData: data, error } = useList({ q, page: 1, size: 6 }, { skip: q.length < 2 })
  const found = q.length < 2 ? null : data?.items.filter((x) => !hidden.includes(x.id))
  return (
    <div className="space-y-2">
      <label className="block"><span className="label">{label}</span><input type="search" autoComplete="off" maxLength={100} className="input" value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && e.preventDefault()} /></label>
      {error && q.length > 1 && <p role="alert" className="text-sm text-rose-700">{problemText(error)}</p>}
      {found && (found.length
        ? <ul className="divide-y divide-slate-100 rounded-xl ring-1 ring-slate-200">{found.map((x) => <li key={x.id}><button type="button" className="flex w-full items-center gap-3 px-3 py-2 text-left text-sm hover:bg-brand-50" onClick={() => { setText(''); setQ(''); onPick(x) }}>{row(x)}</button></li>)}</ul>
        : <p className="text-sm text-slate-500">Nothing found.</p>)}
    </div>
  )
}

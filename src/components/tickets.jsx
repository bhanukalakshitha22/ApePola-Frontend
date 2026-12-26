'use client'
// The conversation of a support ticket. Customers, sellers and staff share it.
import { useRef, useState } from 'react'
import { Paperclip, Send } from 'lucide-react'
import { FilePicker } from '@/components/FilePicker'
import { useNewTab } from '@/components/order'
import { fmtDate } from '@/context/AppContext'
import { problemText, usePrivateFileMutation, useWriteTicketMutation } from '@/store/api'

export function Messages({ ticket: t, staff = false }) {
  const [ask] = usePrivateFileMutation()
  const openTab = useNewTab()
  const home = `/${staff ? 'admin' : 'me'}/tickets/${t.id}/files/`
  return (
    <ol className="space-y-4" aria-label="Messages">
      {t.messages.map((m) => {
        const own = (m.from === 'support') === staff
        const name = m.from === 'support' ? (m.officer ? `${m.officer} · ApePola` : 'ApePola') : staff ? t.from.name : 'You'
        return (
          <li key={m.id} className={`flex ${own ? 'justify-end' : ''}`}>
            <div className={`min-w-0 max-w-[85%] rounded-2xl px-4 py-3 text-sm ${own ? 'bg-brand-700 text-white' : 'bg-slate-100 text-slate-800'}`}>
              <div className={`mb-1 text-xs font-semibold ${own ? 'text-brand-100' : 'text-slate-500'}`}>{name} · {fmtDate(m.at, true)}</div>
              <p className="whitespace-pre-line break-words">{m.text}</p>
              {m.files.length > 0 && <div className="mt-2 flex flex-wrap gap-2">{m.files.map((f) => <button type="button" key={f.id} onClick={() => openTab(() => ask(home + f.id))} className={`flex max-w-full items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold ${own ? 'bg-white/15 hover:bg-white/25' : 'bg-white hover:bg-brand-50'}`}><Paperclip size={12} className="shrink-0" /><span className="truncate">{f.name}</span></button>)}</div>}
            </div>
          </li>
        )
      })}
    </ol>
  )
}

export function WriteForm({ id, staff = false, label, hint }) {
  const [write, { isLoading, error }] = useWriteTicketMutation()
  const [text, setText] = useState('')
  const [files, setFiles] = useState([])
  const sent = useRef(false)
  const submit = async (e) => {
    e.preventDefault()
    if (sent.current || !text.trim()) return
    sent.current = true
    const { data } = await write({ id, staff, text: text.trim(), files })
    sent.current = false
    if (data) { setText(''); setFiles([]) }
  }
  return (
    <form onSubmit={submit} className="space-y-3">
      <label className="block"><span className="label">{label}</span><textarea required rows={3} maxLength={5000} className="input" value={text} onChange={(e) => setText(e.target.value)} /></label>
      <FilePicker pdf label="Photos or files (if you have them)" value={files} onChange={setFiles} />
      {error && <p role="alert" className="text-sm text-rose-700">{problemText(error)}</p>}
      <button disabled={isLoading} className="btn-primary"><Send size={16} /> {isLoading ? 'Sending…' : 'Send'}</button>
      {hint && <p className="text-xs text-slate-500">{hint}</p>}
    </form>
  )
}

'use client'
import { useEffect, useRef, useState } from 'react'
import { FileText, ImagePlus, X } from 'lucide-react'
import { shrinkPhoto } from '@/lib/photo'

const MOST = 5

/** Up to 5 photos, made smaller on this device. They are sent later, with the form. `value` is a list of { file, url, name }. */
export function FilePicker({ label, hint, pdf = false, value, onChange }) {
  const [problem, setProblem] = useState('')
  const [reading, setReading] = useState(false)
  const made = useRef([])
  useEffect(() => () => made.current.forEach((x) => URL.revokeObjectURL(x)), [])
  const choose = async (e) => {
    const files = [...e.target.files]
    e.target.value = '' // so the same file can be chosen again
    if (!files.length || reading) return
    setReading(true)
    const good = []
    let bad = files.length > MOST - value.length ? `You can add up to ${MOST} files.` : ''
    for (const file of files.slice(0, MOST - value.length)) {
      const small = pdf && file.type === 'application/pdf' ? file : await shrinkPhoto(file, 2000).catch(() => null)
      if (!small) { bad = `We cannot read “${file.name}”. Use a JPG, PNG or WebP photo${pdf ? ', or a PDF' : ''}.`; continue }
      const url = URL.createObjectURL(small)
      made.current.push(url)
      good.push({ file: small, url, name: small === file ? file.name : `${file.name.replace(/\.[^.]*$/, '')}.jpg` })
    }
    setReading(false)
    setProblem(bad)
    onChange([...value, ...good])
  }
  return (
    <div>
      <span className="label">{label}</span>
      <div className="flex flex-wrap gap-2">
        {value.map((x, i) => (
          <div key={x.url} className="relative h-20 w-20 overflow-hidden rounded-xl bg-slate-100 ring-1 ring-slate-200">
            {x.file.type === 'application/pdf' ? <span className="grid h-full place-items-center text-slate-500"><FileText /></span> : <img src={x.url} alt={`Photo ${i + 1}`} className="h-full w-full object-cover" />}
            <button type="button" onClick={() => onChange(value.filter((y) => y !== x))} aria-label={`Remove file ${i + 1}`} className="absolute right-1 top-1 rounded-full bg-white p-1 text-slate-700 shadow"><X size={12} /></button>
          </div>
        ))}
        {value.length < MOST && (
          <label className="grid h-20 w-20 cursor-pointer place-items-center rounded-xl border-2 border-dashed border-slate-300 text-center text-xs font-semibold text-brand-700 focus-within:ring-2 focus-within:ring-brand-300 hover:bg-brand-50">
            <span>{reading ? 'Reading…' : <><ImagePlus size={18} className="mx-auto mb-1" />Add</>}</span>
            <input type="file" multiple disabled={reading} aria-label={label} accept={`image/jpeg,image/png,image/webp${pdf ? ',application/pdf' : ''}`} onChange={choose} className="sr-only" />
          </label>
        )}
      </div>
      {hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
      {problem && <p role="alert" className="mt-1 text-sm text-rose-700">{problem}</p>}
    </div>
  )
}

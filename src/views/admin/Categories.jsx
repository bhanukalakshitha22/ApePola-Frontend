'use client'
import { useRef, useState } from 'react'
import { Plus } from 'lucide-react'
import { NotHere, Problem, StaffGate, Title } from '@/components/finance'
import { NEWS } from '@/components/order'
import { Modal } from '@/components/ui'
import { useApp } from '@/context/AppContext'
import { slugOf } from '@/lib/admin'
import { LANGS } from '@/lib/myProduct'
import { lookOf } from '@/lib/site'
import { useAllCategoriesQuery, useSaveCategoryMutation } from '@/store/api'

const NAMES = { en: 'nameEn', si: 'nameSi', ta: 'nameTa' }
const FLAGS = [['isRestricted', 'Not allowed on ApePola', 'Sellers cannot choose it, and customers do not see its products.'], ['needsFoodDetails', 'Needs food details', 'Sellers must write the ingredients and how long it stays good.'], ['isFresh', 'Fresh food', 'Customers can return it for 24 hours only, not 7 days. For new orders.']]

function CategoryModal({ category: c, parent, onClose }) {
  const { toast } = useApp()
  const [save, { isLoading, error }] = useSaveCategoryMutation()
  const [f, setF] = useState(() => ({ nameEn: c?.nameEn ?? '', nameSi: c?.nameSi ?? '', nameTa: c?.nameTa ?? '', isRestricted: c?.isRestricted ?? false, needsFoodDetails: c?.needsFoodDetails ?? false, isFresh: c?.isFresh ?? false, position: c?.position ?? '' }))
  const [slug, setSlug] = useState(null) // the administrator's own, or null to follow the English name
  const sent = useRef(false)
  const address = c?.slug ?? slug ?? slugOf(f.nameEn)
  const submit = async (e) => {
    e.preventDefault()
    if (sent.current) return
    sent.current = true
    const body = { ...f, nameEn: f.nameEn.trim(), nameSi: f.nameSi.trim(), nameTa: f.nameTa.trim(), position: f.position === '' ? undefined : Number(f.position) }
    // Only what is different, so the record of actions is easy to read.
    const change = c ? { id: c.id, ...Object.fromEntries(Object.entries(body).filter(([k, v]) => v !== undefined && v !== c[k])) } : { ...body, slug: address, ...(parent && { parentId: parent.id }) }
    const { error: no } = c && Object.keys(change).length === 1 ? {} : await save(change)
    sent.current = false
    if (no) return
    toast(c ? 'Saved' : 'Added')
    onClose()
  }
  return (
    <Modal open onClose={onClose} title={c ? `Change ${c.nameEn}` : parent ? `New part of ${parent.nameEn}` : 'New category'}>
      <form onSubmit={submit} className="space-y-4 text-sm">
        {LANGS.map(([l, language]) => <label key={l} className="block"><span className="label">Name in {language}</span><input required lang={l} maxLength={80} className="input" value={f[NAMES[l]]} onChange={(e) => setF({ ...f, [NAMES[l]]: e.target.value })} /></label>)}
        {c ? <p className="text-xs text-slate-500">Web address: <b>{c.slug}</b>. It never changes, so links and Google keep working.</p>
          : <label className="block"><span className="label">Web address</span><input required maxLength={60} pattern="[a-z0-9]+(-[a-z0-9]+)*" title="Small English letters, numbers and - only" className="input" value={address} onChange={(e) => setSlug(e.target.value)} /><span className="text-xs text-slate-500">People and Google see it. It can never be changed.</span></label>}
        <label className="block"><span className="label">Place in the list (0 is first)</span><input type="number" min="0" max="1000" className="input" value={f.position} placeholder="Last" onChange={(e) => setF({ ...f, position: e.target.value })} /></label>
        {FLAGS.filter(([key]) => key === 'isRestricted' || !(c ? c.parentId : parent)).map(([key, label, text]) => <label key={key} className="flex gap-3"><input type="checkbox" className="mt-1 accent-brand-600" checked={f[key]} onChange={(e) => setF({ ...f, [key]: e.target.checked })} /><span><b>{label}</b><span className="block text-xs text-slate-500">{text}</span></span></label>)}
        <Problem error={error} />
        <button disabled={isLoading} className="btn-primary w-full">{c ? 'Save' : 'Add'}</button>
      </form>
    </Modal>
  )
}

const Marks = ({ category: c }) => <>{c.isRestricted && <span className="chip bg-rose-50 text-rose-700">Not allowed</span>}{c.needsFoodDetails && <span className="chip bg-slate-100 text-slate-600">Food details</span>}{c.isFresh && <span className="chip bg-sky-50 text-sky-700">Fresh</span>}</>
function List() {
  const { data, error, refetch } = useAllCategoriesQuery(undefined, NEWS)
  const [open, setOpen] = useState(null) // { category } or { parent }
  if (!data) return <NotHere error={error} retry={refetch} />
  const place = (a, b) => a.position - b.position || a.nameEn.localeCompare(b.nameEn)
  return (
    <div className="space-y-5">
      <Title title="Categories" text="The website shows a change after about one minute."><button className="btn-primary" onClick={() => setOpen({ parent: null })}><Plus size={16} /> New category</button></Title>
      <ul className="grid items-start gap-4 lg:grid-cols-2">
        {data.filter((c) => !c.parentId).toSorted(place).map((c) => (
          <li key={c.id} data-category={c.slug} className="card space-y-3 p-5 text-sm">
            <div className="flex flex-wrap items-center gap-2"><span className="text-2xl">{lookOf(c.slug).emoji}</span><div className="min-w-0 flex-1 basis-40 break-words"><b className="text-base">{c.nameEn}</b><div className="text-xs text-slate-500">{c.nameSi} · {c.nameTa}</div></div><Marks category={c} /><button className="btn-outline px-3 py-1.5 text-xs" onClick={() => setOpen({ category: c })}>Change</button></div>
            <div className="flex flex-wrap gap-2">{data.filter((s) => s.parentId === c.id).toSorted(place).map((s) => <button key={s.id} data-sub={s.slug} className={`chip ring-1 hover:ring-brand-400 ${s.isRestricted ? 'bg-rose-50 text-rose-700 ring-rose-200' : 'bg-white text-slate-700 ring-slate-200'}`} onClick={() => setOpen({ category: s })}>{s.nameEn}{s.isRestricted && ' · not allowed'}</button>)}<button className="chip bg-brand-50 text-brand-700" onClick={() => setOpen({ parent: c })}><Plus size={12} /> Add</button></div>
          </li>
        ))}
      </ul>
      {open && <CategoryModal category={open.category} parent={open.parent} onClose={() => setOpen(null)} />}
    </div>
  )
}
export const AdminCategories = () => <StaffGate role="admin" path="/admin/categories"><List /></StaffGate>

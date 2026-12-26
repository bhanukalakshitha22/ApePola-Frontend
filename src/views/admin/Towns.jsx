'use client'
import { useRef, useState } from 'react'
import { Plus } from 'lucide-react'
import { NotHere, Problem, StaffGate, Title } from '@/components/finance'
import { NEWS } from '@/components/order'
import { EmptyState, Modal } from '@/components/ui'
import { useApp } from '@/context/AppContext'
import { LANGS } from '@/lib/myProduct'
import { useSearchParams } from '@/lib/router'
import { usePlacesQuery, useSaveTownMutation } from '@/store/api'

function TownModal({ town, district, onClose }) {
  const { toast } = useApp()
  const [save, { isLoading, error }] = useSaveTownMutation()
  const [f, setF] = useState(town?.name ?? { en: '', si: '', ta: '' })
  const sent = useRef(false)
  const submit = async (e) => {
    e.preventDefault()
    if (sent.current) return
    sent.current = true
    const { error: no } = await save({ ...(town ? { id: town.id } : { districtId: district.id }), nameEn: f.en.trim(), nameSi: f.si.trim(), nameTa: f.ta.trim() })
    sent.current = false
    if (no) return
    toast(town ? 'Saved' : 'Added')
    onClose()
  }
  return (
    <Modal open onClose={onClose} title={town ? `Change ${town.name.en}` : `New town in ${district.name.en}`}>
      <form onSubmit={submit} className="space-y-4 text-sm">
        {LANGS.map(([l, language]) => <label key={l} className="block"><span className="label">Name in {language}</span><input required lang={l} maxLength={80} className="input" value={f[l]} onChange={(e) => setF({ ...f, [l]: e.target.value })} /></label>)}
        <Problem error={error} />
        <button disabled={isLoading} className="btn-primary w-full">{town ? 'Save' : 'Add'}</button>
      </form>
    </Modal>
  )
}

function List() {
  const { data, error, refetch } = usePlacesQuery(undefined, NEWS)
  const [params, setParams] = useSearchParams()
  const [open, setOpen] = useState(null)
  if (!data) return <NotHere error={error} retry={refetch} />
  const districts = data.flatMap((p) => p.districts)
  const district = districts.find((d) => d.slug === params.get('district')) ?? districts[0]
  return (
    <div className="space-y-5">
      <Title title="Towns" text="Shops choose their town from this list. A new town can take up to one hour to show on the website."><button className="btn-primary" onClick={() => setOpen({ town: null })}><Plus size={16} /> Add a town</button></Title>
      <label className="block max-w-sm"><span className="label">District</span><select className="input" value={district.slug} onChange={(e) => setParams({ district: e.target.value })}>{data.map((p) => <optgroup key={p.id} label={p.name.en}>{p.districts.map((d) => <option key={d.id} value={d.slug}>{d.name.en} ({d.towns.length})</option>)}</optgroup>)}</select></label>
      {district.towns.length ? <ul className="card divide-y divide-slate-100">{district.towns.toSorted((a, b) => a.name.en.localeCompare(b.name.en)).map((t) => <li key={t.id} data-town={t.name.en} className="flex items-center gap-3 px-5 py-3 text-sm"><div className="min-w-0 flex-1 break-words"><b>{t.name.en}</b><div className="text-xs text-slate-500">{t.name.si} · {t.name.ta}</div></div><button className="btn-ghost px-3 py-1.5 text-xs" onClick={() => setOpen({ town: t })}>Change</button></li>)}</ul> : <EmptyState emoji="📍" title="No towns yet" />}
      {open && <TownModal town={open.town} district={district} onClose={() => setOpen(null)} />}
    </div>
  )
}
export const AdminTowns = () => <StaffGate role="admin" path="/admin/towns"><List /></StaffGate>

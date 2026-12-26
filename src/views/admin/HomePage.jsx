'use client'
import { useEffect, useRef, useState } from 'react'
import { ArrowDown, ArrowUp, ImagePlus, Plus, X } from 'lucide-react'
import { NotHere, Problem, StaffGate, Title } from '@/components/finance'
import { Chip, NEWS } from '@/components/order'
import { None, Panel } from '@/components/report'
import { SearchPick } from '@/components/SearchPick'
import { ProductPicture } from '@/components/shop'
import { Modal } from '@/components/ui'
import { fmtDate, useApp } from '@/context/AppContext'
import { dayOf, endOf, startOf, timeLook } from '@/lib/admin'
import { dayIn } from '@/lib/customOrders'
import { LANGS } from '@/lib/myProduct'
import { shrinkPhoto } from '@/lib/photo'
import { pick } from '@/lib/site'
import { useBannersQuery, useFeaturedQuery, useProductsQuery, useRemoveBannerMutation, useSaveBannerMutation, useSaveFeaturedMutation } from '@/store/api'

const MOST = 8 // the home page shows this many
const toForm = (b) => ({ title: { en: '', si: '', ta: '', ...b?.title }, link: b?.link ?? '', position: b?.position ?? 0, from: b ? dayOf(b.startsAt) : dayIn(), to: dayOf(b?.endsAt) })
/** A day that did not change keeps its exact time. */
const toBody = (f, b, isActive) => ({ title: Object.fromEntries(Object.entries(f.title).map(([l, x]) => [l, x.trim()]).filter(([, x]) => x)), ...(f.link.trim() && { link: f.link.trim() }), position: Number(f.position) || 0, startsAt: b && dayOf(b.startsAt) === f.from ? b.startsAt : startOf(f.from), endsAt: b?.endsAt && dayOf(b.endsAt) === f.to ? b.endsAt : endOf(f.to), isActive })
/** People copy the whole address of a page. The backend wants only the part after the website's name. */
const pageOf = (text) => { try { const u = new URL(text.trim()); return u.origin === window.location.origin ? u.pathname + u.search : text } catch { return text } }

function BannerModal({ banner, onClose }) {
  const { toast } = useApp()
  const [save, { isLoading, error }] = useSaveBannerMutation()
  const [f, setF] = useState(() => toForm(banner))
  const [photo, setPhoto] = useState(null) // { file, url }
  const [problem, setProblem] = useState('')
  const sent = useRef(false)
  useEffect(() => () => { if (photo) URL.revokeObjectURL(photo.url) }, [photo])
  const set = (patch) => setF((old) => ({ ...old, ...patch }))
  const choose = async (e) => {
    const [file] = e.target.files
    e.target.value = ''
    if (!file) return
    const small = await shrinkPhoto(file, 1600).catch(() => null)
    setProblem(small ? '' : 'We cannot read this picture. Use a JPG, PNG or WebP photo.')
    if (small) setPhoto({ file: small, url: URL.createObjectURL(small) })
  }
  const submit = async (e) => {
    e.preventDefault()
    if (sent.current) return
    if (!banner && !photo) return setProblem('Choose a picture.')
    sent.current = true
    const { error: no } = await save({ id: banner?.id, file: photo?.file, ...toBody(f, banner, banner?.isActive ?? true) })
    sent.current = false
    if (no) return
    toast('Saved. The home page shows it after about one minute.')
    onClose()
  }
  const src = photo?.url ?? banner?.imageUrl
  return (
    <Modal open wide onClose={onClose} title={banner ? 'Change the banner' : 'New banner'}>
      <form onSubmit={submit} className="space-y-4 text-sm">
        <div>
          <span className="label">Picture</span>
          <label className="grid aspect-[5/2] cursor-pointer place-items-center overflow-hidden rounded-3xl bg-slate-50 font-semibold text-brand-700 ring-1 ring-slate-200 focus-within:ring-2 focus-within:ring-brand-400">
            {src ? <img src={src} alt="How it looks" className="h-full w-full object-cover" /> : <span className="flex items-center gap-2"><ImagePlus size={18} /> Choose a picture</span>}
            <input type="file" accept="image/jpeg,image/png,image/webp" aria-label="Picture of the banner" className="sr-only" onChange={choose} />
          </label>
          <p className="mt-1 text-xs text-slate-500">You see here what customers see. A wide picture is best, for example 1600 × 640. Press it to choose another one.</p>
        </div>
        {LANGS.map(([l, language]) => <label key={l} className="block"><span className="label">What does it say? {language}{l !== 'en' && ' (if you want)'}</span><input required={l === 'en'} lang={l} maxLength={150} className="input" value={f.title[l]} onChange={(e) => set({ title: { ...f.title, [l]: e.target.value } })} /></label>)}
        <p className="text-xs text-slate-500">Blind customers and Google read these words. They are not written on the picture.</p>
        <label className="block"><span className="label">Page that it opens (if you want)</span><input maxLength={300} className="input" placeholder="/shop?category=clothing" value={f.link} onChange={(e) => set({ link: pageOf(e.target.value) })} /></label>
        <div className="grid gap-3 sm:grid-cols-3"><label className="block"><span className="label">First day</span><input required type="date" className="input" value={f.from} onChange={(e) => set({ from: e.target.value })} /></label><label className="block"><span className="label">Last day (if you want)</span><input type="date" min={f.from} className="input" value={f.to} onChange={(e) => set({ to: e.target.value })} /></label><label className="block"><span className="label">Place (0 is first)</span><input type="number" min="0" max="1000" className="input" value={f.position} onChange={(e) => set({ position: e.target.value })} /></label></div>
        <Problem error={error}>{problem}</Problem>
        <button disabled={isLoading} className="btn-primary w-full">{isLoading ? 'One moment…' : 'Save'}</button>
      </form>
    </Modal>
  )
}
function RemoveModal({ banner: b, onClose }) {
  const { toast } = useApp()
  const [remove, { isLoading, error }] = useRemoveBannerMutation()
  const go = async () => { if (isLoading || (await remove(b.id)).error) return; toast('Removed'); onClose() }
  return <Modal open onClose={onClose} title="Remove this banner?"><div className="space-y-4 text-sm"><p>“{b.title.en}” and its picture are deleted. If you may need it again, switch it off instead.</p><Problem error={error} /><div className="flex gap-2"><button className="btn-ghost flex-1" onClick={onClose}>Back</button><button disabled={isLoading} className="btn-danger flex-1" onClick={go}>Remove</button></div></div></Modal>
}
function Banner({ banner: b, onOpen }) {
  const { toast } = useApp()
  const [save, { isLoading, error }] = useSaveBannerMutation()
  const turn = async () => { if (!isLoading && !(await save({ id: b.id, ...toBody(toForm(b), b, !b.isActive) })).error) toast(b.isActive ? 'The banner is off' : 'The banner is on') }
  return (
    <li data-banner={b.title.en} className="space-y-3 rounded-2xl p-3 text-sm ring-1 ring-slate-200">
      <img src={b.imageUrl} alt={b.title.en} className="aspect-[5/2] w-full rounded-xl object-cover" />
      <div className="flex items-start gap-2"><div className="min-w-0 flex-1 break-words"><b>{b.title.en}</b><div className="text-xs text-slate-500">{b.link ? `Opens ${b.link} · ` : ''}{fmtDate(b.startsAt)}{b.endsAt ? ` – ${fmtDate(b.endsAt)}` : ', no last day'}</div></div><Chip look={timeLook(b)} /></div>
      <Problem error={error} />
      <div className="flex flex-wrap gap-2"><button className="btn-outline flex-1 px-3 py-1.5 text-xs" onClick={() => onOpen({ form: b })}>Change</button><button disabled={isLoading} className="btn-ghost flex-1 px-3 py-1.5 text-xs" onClick={turn}>{b.isActive ? 'Switch off' : 'Switch on'}</button><button className="btn-ghost px-3 py-1.5 text-xs text-rose-700" onClick={() => onOpen({ remove: b })}>Remove…</button></div>
    </li>
  )
}
function Banners() {
  const { data, error, refetch } = useBannersQuery(undefined, NEWS)
  const [open, setOpen] = useState(null)
  if (!data) return <NotHere error={error} retry={refetch} />
  return (
    <Panel title="Banners" link={<button className="btn-primary px-3 py-1.5 text-xs" onClick={() => setOpen({ form: null })}><Plus size={14} /> Add</button>}>
      {data.length ? <ul className="grid gap-4 p-5 lg:grid-cols-2">{data.map((b) => <Banner key={b.id} banner={b} onOpen={setOpen} />)}</ul> : <None>No banners. The home page has no place for them until you add one.</None>}
      {open && ('remove' in open ? <RemoveModal banner={open.remove} onClose={() => setOpen(null)} /> : <BannerModal banner={open.form} onClose={() => setOpen(null)} />)}
    </Panel>
  )
}

function FeaturedList({ saved }) {
  const { lang, toast } = useApp()
  const [save, { isLoading, error }] = useSaveFeaturedMutation()
  const [list, setList] = useState(saved)
  const sent = useRef(false)
  const swap = (i, j) => setList(list.map((p, n) => (n === i ? list[j] : n === j ? list[i] : p)))
  const shown = list.filter((p) => p.isLive)
  const same = list.length === saved.length && list.every((p, i) => p.id === saved[i].id)
  const submit = async () => {
    if (sent.current) return
    sent.current = true
    const { data: now, error: no } = await save(shown.map((p) => p.id))
    sent.current = false
    if (no) return
    setList(now)
    toast('Saved. The home page shows it after about one minute.')
  }
  return (
    <div className="space-y-4 p-5 text-sm">
      {list.length ? (
        <ol className="divide-y divide-slate-100 rounded-xl ring-1 ring-slate-200">
          {list.map((p, i) => (
            <li key={p.id} data-featured={pick(p.name)} className="flex items-center gap-3 px-3 py-2">
              <span className="w-5 text-center text-xs text-slate-500">{i + 1}</span><ProductPicture src={p.imageUrl} className="h-10 w-10 shrink-0 rounded-lg" size="text-lg" />
              <span className="min-w-0 flex-1 break-words"><b>{pick(p.name, lang)}</b>{!p.isLive ? <span className="block text-xs text-rose-700">Customers cannot see it now. It leaves this list when you save.</span> : shown.indexOf(p) >= MOST && <span className="block text-xs text-slate-500">Waits. The home page shows only the first {MOST}.</span>}</span>
              <button type="button" disabled={!i} aria-label="Move up" className="btn-ghost p-1.5 disabled:opacity-30" onClick={() => swap(i, i - 1)}><ArrowUp size={16} /></button><button type="button" disabled={i === list.length - 1} aria-label="Move down" className="btn-ghost p-1.5 disabled:opacity-30" onClick={() => swap(i, i + 1)}><ArrowDown size={16} /></button><button type="button" aria-label="Take out" className="btn-ghost p-1.5 text-rose-700" onClick={() => setList(list.filter((x) => x !== p))}><X size={16} /></button>
            </li>
          ))}
        </ol>
      ) : <p className="text-slate-500">Nothing is chosen, so the home page shows the most popular products.</p>}
      {list.length < MOST ? <SearchPick label="Add a product. Write a part of its name." useList={useProductsQuery} hidden={list.map((p) => p.id)} row={(p) => <><ProductPicture src={p.imageUrl} category={p.category} className="h-9 w-9 shrink-0 rounded-lg" size="text-base" /><span className="min-w-0 flex-1 break-words"><b>{pick(p.name, lang)}</b><span className="block text-xs text-slate-500">{p.store?.name}</span></span></>} onPick={(p) => setList([...list, { id: p.id, name: p.name, imageUrl: p.imageUrl, isLive: true }])} />
        : <p className="text-xs text-slate-500">The home page has place for {MOST} products. Take one out to add another.</p>}
      <Problem error={error} />
      {!same && <div className="flex gap-2"><button type="button" className="btn-ghost flex-1" onClick={() => setList(saved)}>Undo</button><button type="button" disabled={isLoading} className="btn-primary flex-1" onClick={submit}>Save</button></div>}
    </div>
  )
}
function Featured() {
  const { data, error, refetch } = useFeaturedQuery()
  if (!data) return <NotHere error={error} retry={refetch} />
  return <Panel title="Featured products"><FeaturedList saved={data} /></Panel>
}
const Page = () => <div className="space-y-6"><Title title="Home page" text="What customers see first." /><Banners /><Featured /></div>
export const AdminHomePage = () => <StaffGate role="admin" path="/admin/home"><Page /></StaffGate>

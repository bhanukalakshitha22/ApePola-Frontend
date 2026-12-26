'use client'
import { useRef, useState } from 'react'
import { Copy, ExternalLink, Upload } from 'lucide-react'
import { ShopGate } from '@/components/ShopGate'
import { useSite } from '@/components/SiteData'
import { StoreCover, StoreLogo } from '@/components/shop'
import { MyStoreQr, storeLink } from '@/components/storeQr'
import { VerificationBadge } from '@/components/verification'
import { hoursProblem, WeekHours } from '@/components/WeekHours'
import { useApp } from '@/context/AppContext'
import { LANGS } from '@/lib/myProduct'
import { shrinkPhoto } from '@/lib/photo'
import { pick } from '@/lib/site'
import { Link } from '@/lib/router'
import { problemText, useSaveStoreMutation, useSellerStoreQuery, useStorePhotoMutation } from '@/store/api'

/** The logo and the cover are saved as soon as they are chosen. */
function Pictures({ store }) {
  const { toast } = useApp()
  const [send] = useStorePhotoMutation()
  const [busy, setBusy] = useState('')
  const [problem, setProblem] = useState('')
  const choose = (kind) => async (e) => {
    const [file] = e.target.files
    e.target.value = '' // so the same photo can be chosen again
    if (!file || busy) return
    setBusy(kind)
    setProblem('')
    const photo = await shrinkPhoto(file, kind === 'logo' ? 500 : 1600).catch(() => null)
    const { error } = photo ? await send({ kind, file: photo }) : { error: { data: { message: 'We cannot read this file. Use a JPG, PNG or WebP photo.' } } }
    setBusy('')
    if (error) setProblem(problemText(error))
    else toast(kind === 'logo' ? 'New logo saved' : 'New cover saved')
  }
  const button = (kind, label) => (
    <label className={`btn-outline bg-white focus-within:ring-2 focus-within:ring-brand-300 ${busy ? 'opacity-60' : 'cursor-pointer'}`}>
      <Upload size={15} /> {busy === kind ? 'Sending…' : label}
      <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" disabled={!!busy} onChange={choose(kind)} />
    </label>
  )
  return (
    <section className="card overflow-hidden" aria-label="Photos of your shop">
      <StoreCover store={store} className="h-40" />
      <div className="flex flex-wrap items-center gap-4 p-5">
        <StoreLogo store={store} className="h-20 w-20 rounded-2xl text-4xl ring-1 ring-slate-200" />
        {button('logo', store.logoUrl ? 'Change logo' : 'Add a logo')}
        {button('cover', store.coverUrl ? 'Change cover' : 'Add a cover photo')}
        {problem && <p role="alert" className="w-full text-sm text-rose-700">{problem}</p>}
      </div>
    </section>
  )
}

function Details({ store }) {
  const { toast, lang } = useApp()
  const site = useSite()
  const [save, { isLoading, error }] = useSaveStoreMutation()
  const [f, setF] = useState(() => ({ name: store.name, story: Object.fromEntries(LANGS.map(([l]) => [l, store.description?.[l] ?? ''])), townId: store.townId ?? '', hours: store.openingHours ?? {} }))
  const [text, setText] = useState(() => LANGS.find(([l]) => f.story[l])?.[0] ?? lang)
  const [problem, setProblem] = useState('')
  const sent = useRef(false)
  const set = (patch) => setF((x) => ({ ...x, ...patch }))
  const towns = site.district(store.districtId)?.towns ?? []
  const submit = async (e) => {
    e.preventDefault()
    if (sent.current) return
    const wrong = f.name.trim() ? hoursProblem(f.hours) : 'Write the name of your shop.'
    setProblem(wrong)
    if (wrong) return
    sent.current = true
    const done = await save({ name: f.name.trim(), description: f.story, townId: f.townId ? Number(f.townId) : null, openingHours: Object.keys(f.hours).length ? f.hours : null })
    sent.current = false
    if (!done.error) toast('Saved. Customers see it in about a minute.')
  }
  return (
    <form onSubmit={submit} className="card space-y-5 p-6">
      <h2 className="text-lg font-bold">About your shop</h2>
      <label className="block"><span className="label">Name of your shop</span><input required maxLength={100} className="input" value={f.name} onChange={(e) => set({ name: e.target.value })} /><span className="mt-1 block text-xs text-slate-500">Your link and QR code stay the same when you change the name.</span></label>
      <div>
        <span className="label">Your story</span>
        <div className="mb-2 flex flex-wrap gap-1.5">{LANGS.map(([code, label]) => <button key={code} type="button" aria-pressed={text === code} onClick={() => setText(code)} className={`chip ${text === code ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-brand-50'}`}>{label}{f.story[code].trim() && ' ✓'}</button>)}</div>
        <textarea aria-label="Your story" rows={6} maxLength={3000} lang={text} className="input" placeholder="What do you make or grow? How did you start?" value={f.story[text]} onChange={(e) => set({ story: { ...f.story, [text]: e.target.value } })} />
        <p className="mt-1 text-xs text-slate-500">Write it in all three languages if you can. Then more people find you on Google.</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div><span className="label">District</span><p className="py-2 font-semibold">{site.districtName(store.districtId, lang)}</p></div>
        {towns.length > 0 && <label className="block"><span className="label">Town</span><select className="input" value={f.townId} onChange={(e) => set({ townId: e.target.value })}><option value="">Not chosen</option>{towns.map((t) => <option key={t.id} value={t.id}>{pick(t.name, lang)}</option>)}</select></label>}
      </div>
      <WeekHours legend="Opening hours" value={f.hours} onChange={(hours) => set({ hours })} />
      {(problem || error) && <p role="alert" className="text-sm text-rose-700">{problem || problemText(error)}</p>}
      <button disabled={isLoading} className="btn-primary">{isLoading ? 'Saving…' : 'Save'}</button>
    </form>
  )
}

/** Closed for a while: nobody can order, and orders that are already there go on (STO-03). */
function OpenOrClosed({ store }) {
  const { toast } = useApp()
  const [save, { isLoading, error }] = useSaveStoreMutation()
  const open = !store.isClosed
  const change = async () => { if (!isLoading && !(await save({ isClosed: open })).error) toast(open ? 'Your shop is closed for now' : 'Your shop is open again') }
  return (
    <section className="card p-6">
      <div className="flex items-center justify-between gap-4">
        <h2 className="font-bold">{open ? 'Your shop is open' : 'Your shop is closed for now'}</h2>
        <button type="button" role="switch" aria-checked={open} aria-label="Shop is open" disabled={isLoading} onClick={change} className={`relative h-6 w-11 shrink-0 rounded-full transition ${open ? 'bg-brand-600' : 'bg-slate-300'}`}><span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${open ? 'left-[22px]' : 'left-0.5'}`} /></button>
      </div>
      <p className="mt-2 text-sm text-slate-600">{open ? 'Going on holiday? Switch it off, and nobody can order until you are back.' : 'Customers can look, but they can’t order. Please finish the orders that you already have.'}</p>
      {error && <p role="alert" className="mt-2 text-sm text-rose-700">{problemText(error)}</p>}
    </section>
  )
}

function Share({ store }) {
  const { toast } = useApp()
  const link = storeLink(store)
  const copy = () => navigator.clipboard.writeText(link).then(() => toast('Link copied'), () => toast('We could not copy it.', 'error'))
  const out = { target: '_blank', rel: 'noopener noreferrer', className: 'btn-outline text-xs' }
  return (
    <section className="card p-6">
      <h2 className="font-bold">Share your shop</h2>
      <div className="mt-3 flex items-center gap-2 rounded-xl bg-brand-50 p-3 text-sm text-brand-800"><span className="min-w-0 flex-1 break-all">{link}</span><button type="button" aria-label="Copy the link" onClick={copy} className="rounded p-1 hover:bg-brand-100"><Copy size={16} /></button></div>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <a {...out} href={`https://wa.me/?text=${encodeURIComponent(`${store.name} ${link}`)}`}>WhatsApp</a>
        <a {...out} href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(link)}`}>Facebook</a>
      </div>
      <Link to={`/stores/${store.slug}`} className="btn-ghost mt-2 w-full text-xs"><ExternalLink size={14} /> See it as a customer</Link>
    </section>
  )
}

function Storefront() {
  const { data: store } = useSellerStoreQuery() // ShopGate waits for it
  const site = useSite()
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold">My storefront</h1>
      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="min-w-0 space-y-6"><Pictures store={store} /><Details store={store} /></div>
        <div className="min-w-0 space-y-6">
          <OpenOrClosed store={store} />
          {store.isActive && store.slug && <><Share store={store} /><MyStoreQr seller={{ name: store.name, slug: store.slug, qrCode: store.qrCode, place: site.placeOf(store, 'en') }} /></>}
          <section className="card p-6">
            <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="font-bold">Your badge</h2><VerificationBadge level={store.badge} /></div>
            <p className="mt-2 text-sm text-slate-600">Customers see it on your shop and products. They never see your documents.</p>
            <Link to="/sell/register" className="btn-ghost mt-2 w-full text-xs">See your documents</Link>
          </section>
        </div>
      </div>
    </div>
  )
}
export const SellerStorefront = () => <ShopGate path="/seller/storefront" text="Log in to change your shop."><Storefront /></ShopGate>

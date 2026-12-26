'use client'
// My wholesale page: who we are, and what we sell to other businesses (B2B-05, B2B-16, B2B-17).
import { useState } from 'react'
import { Eye, Pencil, Plus, Trash2, X } from 'lucide-react'
import { NotHere, Problem, Title } from '@/components/finance'
import { NEWS, Wait } from '@/components/order'
import { EmptyState, Modal, Toggle } from '@/components/ui'
import { BusinessReviews, OffersTable, PlanGate, useOnce } from '@/components/wholesale'
import { useApp } from '@/context/AppContext'
import { newKey } from '@/lib/myProduct'
import { rs } from '@/lib/product'
import { Link } from '@/lib/router'
import { pick } from '@/lib/site'
import { BUSINESS_TYPES, numberOrNothing, orNothing, UNITS } from '@/lib/wholesale'
import { problemText, useMyProductsQuery, useSellerApplicationQuery } from '@/store/api'
import { useB2bProfileQuery, useOffersQuery, useRemoveOfferMutation, useSaveB2bProfileMutation, useSaveOfferMutation } from '@/store/wholesale'

const OTHER = 'other'
const level = (t) => ({ key: newKey(), minQty: t?.minQty ?? '', unitPrice: t ? Number(t.unitPrice) : '' })
const formOf = (o) => ({
  id: o?.id, product: o ? (o.productId ?? OTHER) : '', name: o && !o.productId ? pick(o.name) : '', unit: o?.unit ?? 'piece', levels: o ? o.tiers.map(level) : [level()],
  days: o?.productionDays ?? '', capacity: o?.monthlyCapacity ?? '', customisation: o?.customisation ?? '', isHidden: o?.isHidden ?? false,
})
const bodyOf = (f) => ({
  id: f.id, ...(f.product === OTHER ? { name: f.name.trim(), unit: f.unit } : { productId: f.product }), tiers: f.levels.map((l) => ({ minQty: Number(l.minQty), unitPrice: Number(l.unitPrice) })),
  productionDays: Number(f.days), monthlyCapacity: numberOrNothing(f.capacity), customisation: orNothing(f.customisation), isHidden: f.isHidden,
})
/** The first mistake in the levels, or null. The backend also compares them with the retail price. */
function levelProblem(levels) {
  for (const [i, l] of levels.entries()) {
    const before = levels[i - 1]
    if (!before || [l.minQty, l.unitPrice, before.minQty, before.unitPrice].includes('')) continue
    if (Number(l.minQty) <= Number(before.minQty)) return `Level ${i + 1}: the quantity must be more than ${before.minQty}.`
    if (Number(l.unitPrice) >= Number(before.unitPrice)) return `Level ${i + 1}: the price must be lower than ${rs(before.unitPrice)}.`
  }
  return null
}

function OfferForm({ offer, offers, products, onClose }) {
  const { lang, toast } = useApp()
  const once = useOnce()
  const [save, { isLoading, error }] = useSaveOfferMutation()
  const [f, setF] = useState(() => formOf(offer))
  const set = (patch) => setF({ ...f, ...patch })
  const setLevel = (key, patch) => set({ levels: f.levels.map((l) => (l.key === key ? { ...l, ...patch } : l)) })
  const taken = new Set(offers.filter((o) => o.id !== f.id).map((o) => o.productId))
  const product = products.find((p) => p.id === f.product)
  const unit = product?.unit ?? (offer?.productId === f.product ? offer.unit : f.unit)
  const problem = levelProblem(f.levels)
  const submit = once(async () => {
    if (problem || (await save(bodyOf(f))).error) return
    toast(f.id ? 'Your offer is changed' : 'Other businesses can see your offer now')
    onClose()
  })
  return (
    <Modal open onClose={onClose} title={f.id ? 'Change this offer' : 'New wholesale offer'} wide>
      <form className="grid gap-4 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); submit() }}>
        <label className="sm:col-span-2"><span className="label">Product</span>
          <select required className="input" value={f.product} onChange={(e) => set({ product: e.target.value })}>
            <option value="">Choose a product</option>
            {offer?.productId && !products.some((p) => p.id === offer.productId) && <option value={offer.productId}>{pick(offer.name, lang)}</option>}
            {products.map((p) => <option key={p.id} value={p.id} disabled={taken.has(p.id)}>{pick(p.name, lang)}{taken.has(p.id) ? ' (has an offer)' : ''}</option>)}
            <option value={OTHER}>Something that I sell only to businesses…</option>
          </select></label>
        {f.product === OTHER && <><label><span className="label">Name</span><input required pattern=".*\S.*" maxLength={120} className="input" placeholder="e.g. Reed sheets for hotels" value={f.name} onChange={(e) => set({ name: e.target.value })} /></label><label><span className="label">Unit</span><select className="input" value={f.unit} onChange={(e) => set({ unit: e.target.value })}>{UNITS.map((u) => <option key={u}>{u}</option>)}</select></label></>}
        <fieldset className="rounded-2xl bg-brand-50/60 p-4 sm:col-span-2">
          <legend className="sr-only">Wholesale prices</legend>
          <b className="text-sm">Wholesale prices</b><p className="text-xs text-slate-600">The first quantity is your smallest order. More levels give a lower price for bigger orders.</p>
          <div className="mt-3 space-y-2">
            {f.levels.map((l, i) => (
              <div key={l.key} className="grid grid-cols-[1fr_1fr_2.25rem] items-end gap-2">
                <label><span className={i ? 'sr-only' : 'label'}>From how many ({unit})</span><input required type="number" min="1" max="10000000" step="1" className="input bg-white" value={l.minQty} onChange={(e) => setLevel(l.key, { minQty: e.target.value })} /></label>
                <label><span className={i ? 'sr-only' : 'label'}>Price for one (Rs.)</span><input required type="number" min="0.01" max="10000000" step="0.01" className="input bg-white" value={l.unitPrice} onChange={(e) => setLevel(l.key, { unitPrice: e.target.value })} /></label>
                {i > 0 && <button type="button" aria-label={`Remove level ${i + 1}`} className="btn-ghost p-2" onClick={() => set({ levels: f.levels.filter((x) => x !== l) })}><X size={16} /></button>}
              </div>
            ))}
          </div>
          {f.levels.length < 5 && <button type="button" className="btn-outline mt-3 bg-white px-3 py-1.5 text-xs" onClick={() => set({ levels: [...f.levels, level()] })}><Plus size={14} /> Add a level</button>}
        </fieldset>
        <label><span className="label">Days to make it</span><input required type="number" min="0" max="365" className="input" placeholder="0 = ready now" value={f.days} onChange={(e) => set({ days: e.target.value })} /></label>
        <label><span className="label">Most in a month ({unit}, optional)</span><input type="number" min="1" max="100000000" step="1" className="input" value={f.capacity} onChange={(e) => set({ capacity: e.target.value })} /></label>
        <label className="sm:col-span-2"><span className="label">What can change? (optional)</span><input maxLength={300} className="input" placeholder="e.g. Size, colour, your logo, packing" value={f.customisation} onChange={(e) => set({ customisation: e.target.value })} /></label>
        <div className="sm:col-span-2"><Problem error={error}>{problem}</Problem></div>
        <div className="flex justify-end gap-2 sm:col-span-2"><button type="button" className="btn-ghost" onClick={onClose}>Cancel</button><button disabled={isLoading || !!problem} className="btn-primary">{isLoading ? 'Saving…' : f.id ? 'Save' : 'Add offer'}</button></div>
      </form>
    </Modal>
  )
}

function AboutUs({ profile }) {
  const { toast } = useApp()
  const once = useOnce()
  const [save, { isLoading, error }] = useSaveB2bProfileMutation()
  const [f, setF] = useState({ type: profile.type, about: profile.about ?? '' })
  const submit = once(async () => { if (!(await save({ type: f.type, about: orNothing(f.about) })).error) toast('Saved') })
  return (
    <form className="card grid gap-4 p-5 sm:grid-cols-[14rem_1fr]" onSubmit={(e) => { e.preventDefault(); submit() }}>
      <div className="sm:col-span-2"><h2 className="font-bold">About your business</h2><p className="text-sm text-slate-500">Other businesses read this when they find you.</p></div>
      <label><span className="label">What are you?</span><select className="input" value={f.type} onChange={(e) => setF({ ...f, type: e.target.value })}>{Object.entries(BUSINESS_TYPES).map(([x, name]) => <option key={x} value={x}>{x === 'other' ? 'Something else' : name}</option>)}</select></label>
      <label><span className="label">Short description</span><textarea rows={3} maxLength={1000} className="input" placeholder="What do you make or buy? How much, and where do you deliver?" value={f.about} onChange={(e) => setF({ ...f, about: e.target.value })} /></label>
      <div className="flex items-center justify-end gap-3 sm:col-span-2"><Problem error={error} /><button disabled={isLoading} className="btn-primary">{isLoading ? 'Saving…' : 'Save'}</button></div>
    </form>
  )
}

function MyOffers({ profile }) {
  const { lang, toast } = useApp()
  const once = useOnce()
  const { data: offers, error, refetch } = useOffersQuery(undefined, NEWS)
  const { data: products, error: no, refetch: again } = useMyProductsQuery({ status: 'live', page: 1, size: 100 }, NEWS)
  const [save] = useSaveOfferMutation()
  const [remove, removing] = useRemoveOfferMutation()
  const [editing, setEditing] = useState(null)
  const [asking, setAsking] = useState(null)
  if (!offers || !products) return <NotHere error={error ?? no} retry={() => { refetch(); again() }} />
  const show = once(async (o, on) => { const { error: bad } = await save({ ...bodyOf(formOf(o)), isHidden: !on }); toast(bad ? problemText(bad) : on ? 'Other businesses see it again' : 'It is hidden now', bad ? 'error' : undefined) })
  const drop = once(async () => { if (!(await remove(asking.id)).error) { toast('The offer is gone'); setAsking(null) } })
  const add = <button type="button" className="btn-primary" onClick={() => setEditing({})}><Plus size={16} /> Add an offer</button>
  return (
    <>
      <Title title="My wholesale offers" text="Only businesses with the Business plan see these prices."><div className="flex flex-wrap gap-2"><Link to={`/seller/b2b/${profile.businessId}`} className="btn-outline"><Eye size={16} /> See my page</Link>{offers.length > 0 && add}</div></Title>
      {offers.length ? (
        <div className="card"><OffersTable offers={offers} action={(o) => (
          <div className="flex items-center justify-end gap-1"><Toggle checked={!o.isHidden} onChange={(on) => show(o, on)} label={o.isHidden ? 'Hidden' : 'Shown'} /><button type="button" className="btn-ghost p-2" aria-label={`Change ${pick(o.name)}`} onClick={() => setEditing({ offer: o })}><Pencil size={15} /></button><button type="button" className="btn-ghost p-2" aria-label={`Remove ${pick(o.name)}`} onClick={() => setAsking(o)}><Trash2 size={15} /></button></div>
        )} /></div>
      ) : <EmptyState emoji="📦" title="No wholesale offers yet" text="With an offer, shops, hotels and exporters can find you." action={add} />}
      {editing && <OfferForm offer={editing.offer} offers={offers} products={products.items} onClose={() => setEditing(null)} />}
      <Modal open={!!asking} onClose={() => setAsking(null)} title="Remove this offer?">
        <p className="text-sm text-slate-600">{asking && pick(asking.name, lang)} is not in your offers any more. Quotations and orders that you already have stay as they are. To pause it, hide it instead.</p>
        <Problem error={removing.error} />
        <div className="mt-5 flex justify-end gap-2"><button type="button" className="btn-ghost" onClick={() => setAsking(null)}>Cancel</button><button type="button" disabled={removing.isLoading} className="btn-danger" onClick={drop}>Remove</button></div>
      </Modal>
    </>
  )
}
function Mine() {
  const profile = useB2bProfileQuery().data
  const { data: app } = useSellerApplicationQuery()
  if (!app) return <Wait />
  return (
    <div className="space-y-6">
      {app.shop ? <MyOffers profile={profile} /> : <Title title="My wholesale page" text="Your business only buys, so it has no offers. Suppliers see this page."><Link to={`/seller/b2b/${profile.businessId}`} className="btn-outline"><Eye size={16} /> See my page</Link></Title>}
      <AboutUs key={profile.businessId} profile={profile} />
      <BusinessReviews id={profile.businessId} mine />
    </div>
  )
}
export const WholesaleOffers = () => <PlanGate path="/seller/b2b/offers"><Mine /></PlanGate>

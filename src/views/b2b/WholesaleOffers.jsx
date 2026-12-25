'use client'
// B2B: where an entrepreneur creates and manages the wholesale offers shown on their business profile.
import { useState } from 'react'
import { Eye, Factory, Pencil, Plus, Trash2, X } from 'lucide-react'
import { Link } from '@/lib/router'
import { money } from '@/context/AppContext'
import { useB2B } from '@/context/B2BContext'
import { ME, businessById, offerName } from '@/data/b2b'
import { priceFor, productById, productsBySeller } from '@/data/catalog'
import { UNITS } from '@/data/requirements'
import { EmptyState, Modal, Toggle } from '@/components/ui'
import { OffersTable } from '@/components/offers'
import { UpgradeGate } from '@/views/b2b/B2B'

const MAX_LEVELS = 5
const CUSTOM = 'custom'

const toForm = (o) => ({
  id: o?.id, visible: o?.visible ?? true,
  product: o ? o.productId ?? CUSTOM : '',
  name: o?.name ?? '', unit: o?.unit ?? 'piece',
  levels: o ? o.tiers.map(([min, price]) => ({ min, price })) : [{ min: '', price: '' }],
  leadDays: o?.leadDays ?? '', capacity: o?.capacity ?? '', customisation: o?.customisation ?? '',
})

/** First mistake in the price levels, or null. */
function levelProblem({ levels, product, capacity }) {
  const retail = productById(product)
  let lastQty = 0
  let lastPrice = Infinity
  for (const [i, x] of levels.entries()) {
    const [min, price] = [+x.min, +x.price]
    const at = `Level ${i + 1}: `
    if (!Number.isInteger(min) || min <= lastQty) return `${at}the quantity must be a whole number above ${lastQty}`
    if (!(price > 0) || price >= lastPrice) return `${at}the price must be ${lastPrice === Infinity ? 'above Rs. 0' : `lower than ${money(lastPrice)}`}`
    if (retail && price >= priceFor(retail, min)) return `${at}the price must be lower than your retail price of ${money(priceFor(retail, min))} for this quantity`
    lastQty = min
    lastPrice = price
  }
  if (capacity !== '' && +capacity < +levels[0].min) return 'Monthly capacity can’t be less than the minimum order'
  return null
}

export function WholesaleOffers() {
  const { meEligible, myOffers, saveOffer, removeOffer } = useB2B()
  const [editing, setEditing] = useState(null)
  const [removing, setRemoving] = useState(null)
  if (!meEligible) return <UpgradeGate />
  const shown = myOffers.filter((o) => o.visible).length

  return (
    <div className="space-y-5">
      <div className="card flex flex-wrap items-center gap-4 p-6">
        <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-brand-50 text-brand-700"><Factory /></span>
        <div className="min-w-60 flex-1">
          <h2 className="text-xl font-extrabold text-slate-900">My wholesale offers</h2>
          <p className="mt-1 text-sm text-slate-500">Other Business members see these on your business profile and can send you inquiries. Retail customers don&apos;t see them.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to={`/seller/b2b/${businessById(ME).slug}`} className="btn-outline"><Eye size={16} /> Preview my profile</Link>
          <button className="btn-primary" onClick={() => setEditing(toForm())}><Plus size={16} /> Add wholesale offer</button>
        </div>
      </div>

      {myOffers.length === 0 ? (
        <EmptyState emoji="📦" title="No wholesale offers yet" text="Add your first offer so shops, hotels and exporters can find you." action={<button className="btn-primary" onClick={() => setEditing(toForm())}><Plus size={16} /> Add wholesale offer</button>} />
      ) : (
        <div className="card">
          <div className="border-b border-slate-100 px-5 py-4 text-sm text-slate-500"><b className="text-slate-800">{shown}</b> of {myOffers.length} shown to other businesses</div>
          <OffersTable
            offers={myOffers}
            actionLabel="Manage"
            action={(o) => (
              <div className="flex items-center justify-end gap-1">
                <Toggle checked={o.visible} onChange={(visible) => saveOffer({ ...o, visible })} label={o.visible ? 'Shown' : 'Hidden'} />
                <button className="btn-ghost p-2" aria-label={`Edit ${offerName(o)}`} onClick={() => setEditing(toForm(o))}><Pencil size={15} /></button>
                <button className="btn-ghost p-2 hover:text-rose-600" aria-label={`Remove ${offerName(o)}`} onClick={() => setRemoving(o)}><Trash2 size={15} /></button>
              </div>
            )}
          />
        </div>
      )}

      {editing && <OfferForm initial={editing} offers={myOffers} onClose={() => setEditing(null)} onSave={(o) => { saveOffer(o); setEditing(null) }} />}
      <Modal open={!!removing} onClose={() => setRemoving(null)} title="Remove this wholesale offer?">
        <p className="text-sm text-slate-600">{removing && offerName(removing)} will no longer be offered. Existing quotations and wholesale orders are not affected. To pause it for a while, hide it instead.</p>
        <div className="mt-5 flex justify-end gap-2"><button className="btn-ghost" onClick={() => setRemoving(null)}>Cancel</button><button className="btn-danger" onClick={() => { removeOffer(removing.id); setRemoving(null) }}>Remove offer</button></div>
      </Modal>
    </div>
  )
}

function OfferForm({ initial, offers, onClose, onSave }) {
  const [f, setF] = useState(initial)
  const set = (patch) => setF((x) => ({ ...x, ...patch }))
  const setLevel = (i, patch) => set({ levels: f.levels.map((x, n) => (n === i ? { ...x, ...patch } : x)) })
  const retail = productById(f.product)
  const unit = retail?.unit ?? f.unit
  const taken = new Set(offers.filter((o) => o.id !== f.id && o.productId).map((o) => o.productId))
  const complete = f.product && f.levels.every((x) => x.min !== '' && x.price !== '')
  const problem = complete ? levelProblem(f) : null

  const submit = (e) => {
    e.preventDefault()
    if (problem) return
    const tiers = f.levels.map((x) => [+x.min, +x.price])
    onSave({
      id: f.id, visible: f.visible, tiers, moq: tiers[0][0], leadDays: +f.leadDays, capacity: +f.capacity, customisation: f.customisation.trim(),
      ...(retail ? { productId: retail.id } : { productId: null, name: f.name.trim(), unit: f.unit }),
    })
  }

  return (
    <Modal open onClose={onClose} title={f.id ? 'Edit wholesale offer' : 'Add wholesale offer'} wide>
      <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label className="label" htmlFor="wo-product">Product</label>
          <select id="wo-product" required className="input" value={f.product} onChange={(e) => set({ product: e.target.value })}>
            <option value="">Select a product</option>
            {productsBySeller(ME).map((p) => <option key={p.id} value={p.id} disabled={taken.has(p.id)}>{p.name}{taken.has(p.id) ? ' (already has an offer)' : ''}</option>)}
            <option value={CUSTOM}>Something I only sell wholesale…</option>
          </select>
        </div>
        {f.product === CUSTOM && <>
          <div><label className="label" htmlFor="wo-name">Product name</label><input id="wo-name" required pattern=".*\S.*" className="input" placeholder="e.g. Reed sheets for hotels" value={f.name} onChange={(e) => set({ name: e.target.value })} /></div>
          <div><label className="label" htmlFor="wo-unit">Unit of measure</label><select id="wo-unit" className="input" value={f.unit} onChange={(e) => set({ unit: e.target.value })}>{UNITS.map((u) => <option key={u}>{u}</option>)}</select></div>
        </>}

        <fieldset className="rounded-2xl border border-brand-100 bg-brand-50/40 p-4 sm:col-span-2">
          <legend className="sr-only">Wholesale prices</legend>
          <div className="text-sm font-bold text-slate-800">Wholesale prices</div>
          <div className="text-xs text-slate-500">The first quantity is your minimum order. Add more levels to give a lower price for bigger orders.</div>
          <div className="mt-3 grid grid-cols-[1fr_1fr_2rem] gap-2 text-xs font-semibold text-slate-500"><span>From quantity ({unit})</span><span>Price per {unit} (Rs.)</span><span /></div>
          <div className="mt-2 space-y-2">
            {f.levels.map((x, i) => (
              <div key={i} className="grid grid-cols-[1fr_1fr_2rem] items-center gap-2">
                <input aria-label={`From quantity, level ${i + 1}`} type="number" min="1" required className="input bg-white" placeholder={String([50, 200, 500, 1000, 2000][i])} value={x.min} onChange={(e) => setLevel(i, { min: e.target.value })} />
                <input aria-label={`Wholesale price, level ${i + 1}`} type="number" min="1" required className="input bg-white" value={x.price} onChange={(e) => setLevel(i, { price: e.target.value })} />
                {i > 0 ? <button type="button" aria-label={`Remove level ${i + 1}`} className="btn-ghost p-2 hover:text-rose-600" onClick={() => set({ levels: f.levels.filter((_, n) => n !== i) })}><X size={15} /></button> : <span />}
              </div>
            ))}
          </div>
          {retail && <p className="mt-2 text-xs text-slate-500">Your retail price: {money(priceFor(retail, +f.levels[0].min || 1))} / {unit}{+f.levels[0].min > 1 && ` for ${f.levels[0].min}`}</p>}
          {problem && <p role="alert" className="mt-2 text-xs font-medium text-rose-600">{problem}</p>}
          <button type="button" disabled={f.levels.length >= MAX_LEVELS} onClick={() => set({ levels: [...f.levels, { min: '', price: '' }] })} className="btn-outline mt-3 px-3 py-1.5 text-xs"><Plus size={14} /> Add price level</button>
        </fieldset>

        <div><label className="label" htmlFor="wo-lead">Lead time (days)</label><input id="wo-lead" required type="number" min="0" step="1" className="input" placeholder="Days needed to prepare an order" value={f.leadDays} onChange={(e) => set({ leadDays: e.target.value })} /></div>
        <div><label className="label" htmlFor="wo-capacity">Monthly capacity ({unit})</label><input id="wo-capacity" required type="number" min="1" step="1" className="input" placeholder="The most you can supply in a month" value={f.capacity} onChange={(e) => set({ capacity: e.target.value })} /></div>
        <div className="sm:col-span-2"><label className="label" htmlFor="wo-custom">Customisation (optional)</label><input id="wo-custom" className="input" placeholder="e.g. Custom sizes, colours, logo or packing" value={f.customisation} onChange={(e) => set({ customisation: e.target.value })} /></div>
        <div className="flex justify-end gap-2 sm:col-span-2"><button type="button" className="btn-ghost" onClick={onClose}>Cancel</button><button className="btn-primary" disabled={!!problem}>{f.id ? 'Save changes' : 'Add offer'}</button></div>
      </form>
    </Modal>
  )
}

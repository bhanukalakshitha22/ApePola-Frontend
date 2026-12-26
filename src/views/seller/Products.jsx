'use client'
import { useState } from 'react'
import { Eye, EyeOff, Pencil, Plus, Search, Trash2, Undo2 } from 'lucide-react'
import { Tabs } from '@/components/finance'
import { Chip, NEWS, Wait } from '@/components/order'
import { Pages } from '@/components/Pages'
import { ProductPicture } from '@/components/shop'
import { ShopGate } from '@/components/ShopGate'
import { useSite } from '@/components/SiteData'
import { EmptyState, Modal } from '@/components/ui'
import { useApp } from '@/context/AppContext'
import { availabilityText } from '@/data/availability'
import { countsStock, LANGS, PRODUCT_TABS, productLook } from '@/lib/myProduct'
import { rs, ruleOf } from '@/lib/product'
import { Link, useSearchParams } from '@/lib/router'
import { pick } from '@/lib/site'
import { problemText, useMoveProductMutation, useMyProductsQuery, useRemoveProductMutation } from '@/store/api'

const SHORT = { en: 'EN', si: 'සි', ta: 'த' }

/** The photo, or the picture of its category. */
export function MyPicture({ product, className }) {
  const main = useSite().categories.find((c) => c.children.some((s) => s.id === product.categoryId))
  return <span className={`block overflow-hidden ${className}`}><ProductPicture src={product.imageUrl} category={main?.slug} className="h-full" size="text-2xl" /></span>
}

function RemoveModal({ product, name, onClose }) {
  const { toast } = useApp()
  const [remove, { isLoading, error }] = useRemoveProductMutation()
  const yes = async () => { if (!(await remove(product.id)).error) { toast('Product removed'); onClose() } }
  return (
    <Modal open onClose={onClose} title="Remove this product?">
      <div className="space-y-4 text-sm">
        <p><b>{name}</b> leaves your shop and your list. You cannot bring it back. Past orders stay.</p>
        {product.status === 'live' && <p className="text-slate-500">Only sold out for some time? Hide it instead.</p>}
        {error && <p role="alert" className="text-rose-700">{problemText(error)}</p>}
        <div className="flex gap-2"><button className="btn-ghost flex-1" onClick={onClose}>Keep it</button><button disabled={isLoading} className="btn-danger flex-1" onClick={yes}>Remove</button></div>
      </div>
    </Modal>
  )
}

function Row({ product: p }) {
  const { t, lang, toast } = useApp()
  const [move, { isLoading }] = useMoveProductMutation()
  const [removing, setRemoving] = useState(false)
  const name = pick(p.name, lang)
  const checking = p.lastCheck?.kind === 'edit' && p.lastCheck.status === 'waiting'
  const refused = p.lastCheck?.kind === 'edit' && p.lastCheck.status === 'rejected' && p.status !== 'rejected'
  const step = async (step, done) => { const { error } = await move({ id: p.id, step }); toast(error ? problemText(error) : done, error ? 'error' : undefined) }
  const action = 'btn-ghost px-2.5 py-1.5 text-xs'
  return (
    <li data-product={p.id} className="flex flex-wrap items-center gap-4 px-5 py-4 text-sm">
      <MyPicture product={p} className="h-16 w-16 shrink-0 rounded-xl" />
      <div className="min-w-0 flex-1 basis-48">
        <div className="flex flex-wrap items-center gap-2">
          <Link to={`/seller/products/${p.id}`} className="break-words font-bold hover:text-brand-700">{name}</Link>
          <span className="flex gap-0.5">{LANGS.map(([l, label]) => <span key={l} title={p.name[l] ? `Has ${label}` : `No ${label} yet`} className={`rounded px-1 text-[10px] font-bold ${p.name[l] ? 'bg-brand-50 text-brand-700' : 'bg-slate-100 text-slate-300'}`}>{SHORT[l]}</span>)}</span>
        </div>
        <div className="mt-0.5 text-slate-600"><b>{rs(p.discountPrice ?? p.price)}</b>{p.discountPrice && <s className="ml-1 text-slate-400">{rs(p.price)}</s>} / {p.unit}{p.lastTier && <span className="text-brand-700"> · {rs(p.lastTier.unitPrice)} from {p.lastTier.minQty}</span>}</div>
        <div className="text-xs text-slate-500">
          {countsStock(p.availability) && <span className={p.lowStock || !p.stock ? 'font-semibold text-rose-700' : ''}>{p.stock ? `${p.stock} in stock` : 'Sold out'}{p.lowStock && p.stock > 0 && ' (low)'}</span>}
          {countsStock(p.availability) && p.availability !== 'in-stock' && ' · '}{availabilityText(ruleOf(p.rule), t, lang)}
        </div>
        {p.status === 'rejected' && <p className="mt-1 text-xs text-rose-700">Why: {p.reason}</p>}
        {checking && <p className="mt-1 text-xs font-semibold text-sun-600">We are checking your changes. Customers see the old version until then.</p>}
        {refused && <p className="mt-1 text-xs text-rose-700">We did not accept your last change: {p.lastCheck.reason}</p>}
      </div>
      <Chip look={productLook(p.status)} />
      <div className="flex flex-wrap gap-1">
        <Link to={`/seller/products/${p.id}`} className={action}><Pencil size={14} /> Edit</Link>
        {p.status === 'live' && <Link to={`/products/${p.slug}`} className={action}><Eye size={14} /> See</Link>}
        {p.status === 'live' && <button disabled={isLoading} className={action} onClick={() => step('hide', 'Hidden. Customers do not see it now.')}><EyeOff size={14} /> Hide</button>}
        {p.status === 'hidden' && <button disabled={isLoading} className={action} onClick={() => step('show', 'It is in your shop again')}><Eye size={14} /> Show</button>}
        {(p.status === 'waiting' || checking) && <button disabled={isLoading} className={action} onClick={() => step('take-back', 'Taken back')}><Undo2 size={14} /> Take back</button>}
        <button aria-label={`Remove ${name}`} className={`${action} hover:text-rose-600`} onClick={() => setRemoving(true)}><Trash2 size={14} /></button>
      </div>
      {removing && <RemoveModal product={p} name={name} onClose={() => setRemoving(false)} />}
    </li>
  )
}

function Products() {
  const [params, setParams] = useSearchParams()
  const status = PRODUCT_TABS.some(([key]) => key === params.get('status')) ? params.get('status') : 'all'
  const q = params.get('q') ?? ''
  const { data, currentData, error, refetch } = useMyProductsQuery({ ...(status !== 'all' && { status }), ...(q && { q }), page: Math.max(1, Number(params.get('page')) || 1), size: 20 }, NEWS)
  const go = (next) => setParams(Object.fromEntries(Object.entries({ status, q, ...next }).filter(([, v]) => v && v !== 'all')))
  const search = (e) => { e.preventDefault(); go({ q: new FormData(e.target).get('q').trim() }) }
  if (!data) return error ? <EmptyState emoji="🌧️" title="We can’t show this now" text={problemText(error)} action={<button className="btn-primary" onClick={refetch}>Try again</button>} /> : <Wait />
  const add = <Link to="/seller/products/new" className="btn-primary"><Plus size={16} /> Add a product</Link>
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><h1 className="text-2xl font-extrabold">Products</h1><p data-plan className="text-sm text-slate-500">{data.active} of {data.limit} places in your plan are used.{data.active >= data.limit && ' Hide a product to get a free place.'}</p></div>
        {add}
      </div>
      <Tabs label="Products" tabs={PRODUCT_TABS} value={status} counts={data.counts} onChange={(key) => go({ status: key })} />
      <form key={q} onSubmit={search} role="search" className="relative max-w-sm"><Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" /><input type="search" name="q" aria-label="Search your products" maxLength={100} defaultValue={q} placeholder="Search your products" className="input pl-9" /></form>
      {error && <p role="alert" className="text-sm text-rose-700">{problemText(error)}</p>}
      {data.items.length ? <ul className={`card divide-y divide-slate-100 ${currentData ? '' : 'opacity-60'}`} aria-busy={!currentData}>{data.items.map((p) => <Row key={p.id} product={p} />)}</ul>
        : <EmptyState emoji="🧺" title={data.counts.all ? 'Nothing here' : 'Add your first product'} text={data.counts.all ? 'No product fits this list.' : 'Take a photo, write the name and the price, and send it to us. We check it before customers see it.'} action={!data.counts.all && add} />}
      <Pages list={data} />
    </div>
  )
}
export const SellerProducts = () => <ShopGate path="/seller/products" text="Log in to see the products of your shop."><Products /></ShopGate>

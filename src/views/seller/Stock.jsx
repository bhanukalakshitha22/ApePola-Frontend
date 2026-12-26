'use client'
import { useRef, useState } from 'react'
import { History } from 'lucide-react'
import { Tabs } from '@/components/finance'
import { NEWS, Wait } from '@/components/order'
import { Pages } from '@/components/Pages'
import { ShopGate } from '@/components/ShopGate'
import { EmptyState, Modal } from '@/components/ui'
import { fmtDate, useApp } from '@/context/AppContext'
import { availabilityText } from '@/data/availability'
import { countsStock } from '@/lib/myProduct'
import { ruleOf } from '@/lib/product'
import { Link, useSearchParams } from '@/lib/router'
import { pick } from '@/lib/site'
import { problemText, useMyProductsQuery, useSetStockMutation, useStockHistoryQuery } from '@/store/api'
import { MyPicture } from './Products'

const WAYS = {
  add: { label: 'Add', field: 'How many are new?', reasons: ['New stock', 'New harvest', 'A customer gave it back'], min: 1, body: (n) => ({ change: n }) },
  take: { label: 'Take away', field: 'How many are gone?', reasons: ['Sold somewhere else', 'Damaged', 'Used at home'], min: 1, body: (n) => ({ change: -n }) },
  count: { label: 'I counted', field: 'How many do you have?', reasons: ['Counted the stock'], min: 0, body: (n) => ({ stock: n }) },
}
function StockModal({ product, option, name, onClose }) {
  const { toast } = useApp()
  const [save, { isLoading, error, reset }] = useSetStockMutation()
  const [way, setWay] = useState('add')
  const [number, setNumber] = useState('')
  const [reason, setReason] = useState('')
  const sent = useRef(false) // a fast double click must not add twice
  const w = WAYS[way]
  const after = number === '' ? null : way === 'count' ? Number(number) : option.stock + w.body(Number(number)).change
  const submit = async (e) => {
    e.preventDefault()
    if (sent.current) return
    sent.current = true
    if ((await save({ id: product.id, optionId: option.id, ...w.body(Number(number)), reason: reason.trim() })).error) { sent.current = false; return }
    toast('Stock changed')
    onClose()
  }
  return (
    <Modal open onClose={onClose} title={`Stock of ${name}`}>
      <form onSubmit={submit} className="space-y-4 text-sm">
        <div className="grid grid-cols-3 gap-2" role="group" aria-label="What happened?">{Object.entries(WAYS).map(([key, x]) => <button key={key} type="button" aria-pressed={way === key} onClick={() => { setWay(key); setReason(''); reset() }} className={`rounded-xl px-2 py-2.5 font-semibold ${way === key ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-600'}`}>{x.label}</button>)}</div>
        <label className="block"><span className="label">{w.field}</span><input required autoFocus type="number" min={w.min} max="1000000" value={number} onChange={(e) => setNumber(e.target.value)} className="input" /></label>
        <label className="block"><span className="label">Why?</span><input required maxLength={200} value={reason} onChange={(e) => setReason(e.target.value)} className="input" /></label>
        <div className="flex flex-wrap gap-1.5">{w.reasons.map((r) => <button key={r} type="button" onClick={() => setReason(r)} className="chip bg-slate-100 text-slate-600 hover:bg-brand-50">{r}</button>)}</div>
        <p className="text-slate-600">Now: <b>{option.stock}</b>{after !== null && <> · After: <b className={after < 0 ? 'text-rose-700' : ''}>{after}</b></>}</p>
        {error && <p role="alert" className="text-rose-700">{problemText(error)}</p>}
        <button disabled={isLoading} className="btn-primary w-full">Save</button>
      </form>
    </Modal>
  )
}

function HistoryModal({ product, name, onClose }) {
  const [size, setSize] = useState(20)
  const { data, error } = useStockHistoryQuery({ id: product.id, page: 1, size }, NEWS)
  return (
    <Modal open onClose={onClose} title={`Stock history of ${name}`}>
      {!data && (error ? <p role="alert" className="text-sm text-rose-700">{problemText(error)}</p> : <Wait />)}
      {data && !data.items.length && <p className="text-sm text-slate-600">No changes yet.</p>}
      {data && (
        <ul className="divide-y divide-slate-100 text-sm">
          {data.items.map((m, i) => (
            <li key={`${m.createdAt}${i}`} data-move className="flex items-center justify-between gap-4 py-3">
              <div className="min-w-0 break-words"><b>{m.reason}</b>{m.option && ` · ${m.option}`}<div className="text-xs text-slate-500">{fmtDate(m.createdAt, true)}{m.changedBy && ` · ${m.changedBy}`}</div></div>
              <div className="shrink-0 text-right"><b className={m.change < 0 ? 'text-rose-600' : 'text-brand-700'}>{m.change < 0 ? `− ${-m.change}` : `+ ${m.change}`}</b><div className="text-xs text-slate-500">{m.stockAfter} left</div></div>
            </li>
          ))}
        </ul>
      )}
      {data && data.total > size && size < 100 && <button className="btn-ghost mt-3 text-xs" onClick={() => setSize(Math.min(100, size + 40))}>Show more</button>}
    </Modal>
  )
}

function Row({ product: p }) {
  const { t, lang } = useApp()
  const [open, setOpen] = useState(null) // 'history' or an option
  const name = pick(p.name, lang)
  const counted = countsStock(p.availability)
  return (
    <li data-stock={p.id} className="px-5 py-4 text-sm">
      <div className="flex items-center gap-4">
        <MyPicture product={p} className="h-12 w-12 shrink-0 rounded-lg" />
        <div className="min-w-0 flex-1"><Link to={`/seller/products/${p.id}`} className="break-words font-bold hover:text-brand-700">{name}</Link><div className="text-xs text-slate-500">{counted ? availabilityText(ruleOf(p.rule), t, lang) || 'Ready stock' : `${availabilityText(ruleOf(p.rule), t, lang)}. We do not count stock.`}</div></div>
        <button className="btn-ghost shrink-0 px-2.5 py-1.5 text-xs" onClick={() => setOpen('history')}><History size={14} /> History</button>
      </div>
      {counted && (
        <ul className="mt-2 space-y-2 sm:pl-16">
          {p.variants.map((v) => (
            <li key={v.id} data-variant={v.name ?? ''} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-xl bg-slate-50 px-4 py-2.5">
              <div className="min-w-0 break-words">
                {v.name && <b>{v.name}: </b>}<span className={v.stock < v.lowStockLevel || !v.stock ? 'font-bold text-rose-700' : 'font-bold'}>{v.stock ? `${v.stock} in stock` : 'Sold out'}</span>
                {v.reserved > 0 && <span className="text-slate-500"> · {v.reserved} in orders that customers are paying now</span>}
                {v.lowStockLevel > 0 && <span className="text-xs text-slate-500"> · we tell you below {v.lowStockLevel}</span>}
              </div>
              <button className="btn-outline bg-white px-3 py-1.5 text-xs" onClick={() => setOpen(v)}>Change stock</button>
            </li>
          ))}
        </ul>
      )}
      {open === 'history' && <HistoryModal product={p} name={name} onClose={() => setOpen(null)} />}
      {open && open !== 'history' && <StockModal product={p} option={p.variants.find((v) => v.id === open.id) ?? open} name={[name, open.name].filter(Boolean).join(', ')} onClose={() => setOpen(null)} />}
    </li>
  )
}

const TABS = [['all', 'All products'], ['low', 'Low or sold out']]
function Stock() {
  const [params, setParams] = useSearchParams()
  const low = params.get('stock') === 'low'
  const { data, currentData, error, refetch } = useMyProductsQuery({ ...(low && { stock: 'low' }), page: Math.max(1, Number(params.get('page')) || 1), size: 20 }, { ...NEWS, pollingInterval: 60_000 })
  if (!data) return error ? <EmptyState emoji="🌧️" title="We can’t show this now" text={problemText(error)} action={<button className="btn-primary" onClick={refetch}>Try again</button>} /> : <Wait />
  return (
    <div className="space-y-5">
      <div><h1 className="text-2xl font-extrabold">Inventory</h1><p className="text-sm text-slate-500">When someone buys, the stock goes down by itself. Change it here when you make more, or sell somewhere else.</p></div>
      <Tabs label="Stock" tabs={TABS} value={low ? 'low' : 'all'} counts={data.counts} onChange={(key) => setParams(key === 'low' ? { stock: 'low' } : {})} />
      {error && <p role="alert" className="text-sm text-rose-700">{problemText(error)}</p>}
      {data.items.length ? <ul className={`card divide-y divide-slate-100 ${currentData ? '' : 'opacity-60'}`} aria-busy={!currentData}>{data.items.map((p) => <Row key={p.id} product={p} />)}</ul>
        : <EmptyState emoji={low ? '👍' : '🧺'} title={low ? 'Everything has enough stock' : 'No products yet'} action={!low && <Link to="/seller/products/new" className="btn-primary">Add a product</Link>} />}
      <Pages list={data} />
    </div>
  )
}
export const SellerInventory = () => <ShopGate path="/seller/inventory" text="Log in to see the stock of your shop."><Stock /></ShopGate>

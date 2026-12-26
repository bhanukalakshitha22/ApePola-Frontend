'use client'
import { useRef, useState } from 'react'
import { Search } from 'lucide-react'
import { Fact, ReasonForm, StaffGate, Tabs } from '@/components/finance'
import { Chip, NEWS, Wait } from '@/components/order'
import { Pages } from '@/components/Pages'
import { EmptyState, Modal } from '@/components/ui'
import { fmtDate, useApp } from '@/context/AppContext'
import { CHECK_TABS, checkLook, partsOf, productLook } from '@/lib/myProduct'
import { rs } from '@/lib/product'
import { Link, useSearchParams } from '@/lib/router'
import { problemText, useDecideProductMutation, useProductCheckQuery, useProductChecksQuery, useTakeDownProductMutation } from '@/store/api'

const Photos = ({ urls, before }) => (
  <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4">
    {urls.map((url, i) => (
      <li key={url} className="relative">
        <a href={url} target="_blank" rel="noopener noreferrer" aria-label={`Open photo ${i + 1}`}><img src={url} alt={`Photo ${i + 1}`} className="aspect-square w-full rounded-xl bg-slate-50 object-cover ring-1 ring-slate-200" /></a>
        {before && !before.includes(url) && <span className="chip absolute left-1.5 top-1.5 bg-sun-400 text-brand-950">New</span>}
      </li>
    ))}
  </ul>
)
const Value = ({ part, value, before }) => (part.photos ? <Photos urls={value} before={before} /> : <p lang={part.lang} className="whitespace-pre-wrap break-words">{value || <i className="text-slate-400">Empty</i>}</p>)
/** With an old value, both stand together, so the difference is easy to see. */
function Part({ part, compare }) {
  return (
    <section data-part={part.key}>
      <h4 className="mb-1.5 text-xs font-bold text-slate-500">{part.label}</h4>
      {compare ? (
        <div className="space-y-2">
          <div className="rounded-xl bg-slate-50 p-3 text-slate-500"><span className="mb-1 block text-xs font-semibold">Customers see now</span><Value part={part} value={part.old} /></div>
          <div className="rounded-xl bg-brand-50 p-3"><span className="mb-1 block text-xs font-semibold text-brand-700">The seller wants</span><Value part={part} value={part.next} before={part.old} /></div>
        </div>
      ) : <Value part={part} value={part.next} />}
    </section>
  )
}

const REASONS = ['The photo is not clear.', 'The photo does not show this product.', 'Please write a longer description.', 'The category is wrong.', 'This product is not allowed on ApePola.']
function Check({ check: c, onClose }) {
  const { toast } = useApp()
  const [decide, decision] = useDecideProductMutation()
  const [takeDown, taking] = useTakeDownProductMutation()
  const [asking, setAsking] = useState(false) // the reason
  const sent = useRef(false)
  const { changed, same } = partsOf(c)
  const p = c.product
  const error = decision.error ?? taking.error
  const busy = decision.isLoading || taking.isLoading
  const run = async (ask, done) => {
    if (sent.current) return
    sent.current = true
    if ((await ask()).error) { sent.current = false; return }
    toast(done)
    onClose()
  }
  const turn = (on) => { decision.reset(); taking.reset(); setAsking(on) }
  return (
    <div className="space-y-5 text-sm">
      <div className="flex flex-wrap items-center gap-2"><Chip look={checkLook(c.status)} /><span className="text-slate-500">{c.kind === 'new' ? 'New product' : 'Changes to a product in the shop'} · {c.shop.name} · {fmtDate(c.sentAt, true)}</span></div>
      {c.reason && <p className="break-words rounded-xl bg-rose-50 p-3 text-rose-700">Why: {c.reason}</p>}
      {changed.map((part) => <Part key={part.key} part={part} compare={c.kind === 'edit' && c.status === 'waiting'} />)}
      {same.length > 0 && c.status === 'waiting' && <details className="rounded-xl ring-1 ring-slate-200"><summary className="cursor-pointer px-4 py-3 font-semibold">What does not change</summary><div className="space-y-4 px-4 pb-4">{same.map((part) => <Part key={part.key} part={part} />)}</div></details>}
      {c.status !== 'waiting' && same.map((part) => <Part key={part.key} part={part} />)}
      <dl className="divide-y divide-slate-100 rounded-xl px-4 ring-1 ring-slate-200">
        <Fact label="Price">{rs(p.discountPrice ?? p.price)}{p.discountPrice && <s className="ml-1 font-normal text-slate-400">{rs(p.price)}</s>} / {p.unit}</Fact>
        {p.options.length > 0 && <Fact label={p.optionName}>{p.options.join(', ')}</Fact>}
        {p.ingredients && <Fact label="Ingredients">{p.ingredients}</Fact>}
        {p.shelfLife && <Fact label="Stays good">{p.shelfLife}</Fact>}
        {c.status !== 'waiting' && <Fact label="The product now">{p.status === 'removed' ? 'Removed by the seller' : <Chip look={productLook(p.status)} />}{p.status === 'live' && <Link to={`/products/${p.slug}`} className="ml-2 text-brand-700">See it</Link>}</Fact>}
        {c.reviewedAt && <Fact label="Decided">{fmtDate(c.reviewedAt, true)}</Fact>}
      </dl>
      {error && <p role="alert" className="font-semibold text-rose-700">{problemText(error)}</p>}
      {c.status === 'waiting' && (asking
        ? <ReasonForm reasons={REASONS} button="Reject" busy={busy} onBack={() => turn(false)} onSend={(reason) => run(() => decide({ id: c.id, step: 'reject', reason }), 'Rejected. We told the seller why.')} />
        : <div className="flex gap-2"><button disabled={busy} className="btn-danger flex-1" onClick={() => turn(true)}>Reject…</button><button disabled={busy} className="btn-primary flex-1" onClick={() => run(() => decide({ id: c.id, step: 'approve' }), c.kind === 'new' ? 'Approved. It is in the shop now.' : 'Approved. Customers see the changes within a minute.')}>{busy ? 'One moment…' : 'Approve'}</button></div>)}
      {c.status === 'approved' && ['live', 'hidden'].includes(p.status) && (asking
        ? <><p className="rounded-xl bg-sun-50 p-3">Customers will not see this product any more. The seller can correct it and send it again.</p><ReasonForm reasons={REASONS} button="Take it out of the shop" busy={busy} onBack={() => turn(false)} onSend={(reason) => run(() => takeDown({ id: p.id, reason }), 'Taken out. We told the seller why.')} /></>
        : <button className="btn-ghost w-full text-rose-700" onClick={() => turn(true)}>Take it out of the shop…</button>)}
    </div>
  )
}
function CheckModal({ id, name, onClose }) {
  const { currentData: data, error, refetch } = useProductCheckQuery(id, { refetchOnMountOrArgChange: true })
  return (
    <Modal open wide onClose={onClose} title={name}>
      {data ? <Check key={data.status} check={data} onClose={onClose} /> : error ? <div className="space-y-3 text-sm"><p role="alert" className="text-rose-700">{problemText(error)}</p><button className="btn-outline" onClick={refetch}>Try again</button></div> : <Wait />}
    </Modal>
  )
}

function Checks() {
  const [params, setParams] = useSearchParams()
  const status = CHECK_TABS.some(([x]) => x === params.get('status')) ? params.get('status') : 'waiting'
  const q = params.get('q') ?? ''
  const [open, setOpen] = useState(null)
  const { data, currentData, error, refetch } = useProductChecksQuery({ status, ...(q && { q }), page: Math.max(1, Number(params.get('page')) || 1), size: 20 }, { ...NEWS, pollingInterval: 30_000 })
  const go = (next) => setParams(Object.fromEntries(Object.entries({ status, q, ...next }).filter(([, v]) => v && v !== 'waiting')))
  if (!data) return error ? <EmptyState emoji="🌧️" title="We can’t show this now" text={problemText(error)} action={<button className="btn-primary" onClick={refetch}>Try again</button>} /> : <Wait />
  return (
    <div className="space-y-5">
      <div><h1 className="text-2xl font-extrabold">Product approvals</h1><p className="text-sm text-slate-500">Customers see a new product only after you approve it.</p></div>
      <Tabs label="Show products" tabs={CHECK_TABS} value={status} counts={data.counts} onChange={(x) => go({ status: x })} />
      <form key={q} role="search" onSubmit={(e) => { e.preventDefault(); go({ q: new FormData(e.target).get('q').trim() }) }} className="relative max-w-sm"><Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" /><input type="search" name="q" aria-label="Search a product or shop" maxLength={100} defaultValue={q} placeholder="Search a product or shop" className="input pl-9" /></form>
      {error && <p role="alert" className="text-sm text-rose-700">{problemText(error)}</p>}
      {data.items.length ? (
        <ul className={`card divide-y divide-slate-100 ${currentData ? '' : 'opacity-60'}`} aria-busy={!currentData}>
          {data.items.map((c) => (
            <li key={c.id} data-check={c.id} className="flex flex-wrap items-center gap-4 px-5 py-4 text-sm">
              <span className="block h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-slate-100">{c.imageUrl && <img src={c.imageUrl} alt="" loading="lazy" className="h-full w-full object-cover" />}</span>
              <div className="min-w-0 flex-1 basis-40 break-words"><b>{c.name}</b><div className="text-xs text-slate-500">{c.shop} · {c.reviewedAt ? `Decided ${fmtDate(c.reviewedAt, true)}` : `Sent ${fmtDate(c.sentAt, true)}`}</div>{c.reason && <div className="text-xs text-rose-700">{c.reason}</div>}</div>
              <span className={`chip ${c.kind === 'new' ? 'bg-brand-50 text-brand-700' : 'bg-sky-50 text-sky-700'}`}>{c.kind === 'new' ? 'New product' : 'Changes'}</span>
              {status === 'approved' && c.productStatus !== 'live' && <span className="text-xs text-slate-500">{c.productStatus === 'removed' ? 'Removed by the seller' : 'Not in the shop now'}</span>}
              <button className={`${status === 'waiting' ? 'btn-primary' : 'btn-outline'} px-3 py-1.5 text-xs`} onClick={() => setOpen(c)}>{status === 'waiting' ? 'Check' : 'View'}</button>
            </li>
          ))}
        </ul>
      ) : <EmptyState emoji="🧺" title={q ? 'Nothing found' : status === 'waiting' ? 'Nothing to check' : 'Nothing here'} text={status === 'waiting' && !q ? 'New products come here by themselves.' : ''} />}
      <Pages list={data} />
      {open && <CheckModal id={open.id} name={open.name} onClose={() => setOpen(null)} />}
    </div>
  )
}
export const AdminProductChecks = () => <StaffGate role="admin" path="/admin/products"><Checks /></StaffGate>

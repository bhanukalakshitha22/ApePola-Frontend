'use client'
import { useCallback, useRef, useState } from 'react'
import { Search } from 'lucide-react'
import { Fact, FileView, ReasonForm, StaffGate, Tabs } from '@/components/finance'
import { Chip, NEWS, Wait } from '@/components/order'
import { Pages } from '@/components/Pages'
import { useSite } from '@/components/SiteData'
import { EmptyState, Modal } from '@/components/ui'
import { fmtDate, useApp } from '@/context/AppContext'
import { applicationLook, DOCUMENTS, documentLook, SELLER_TABS } from '@/lib/application'
import { Link, useSearchParams } from '@/lib/router'
import { pick } from '@/lib/site'
import { problemText, useDecideDocumentMutation, useDocumentLinkMutation, useMoveSellerMutation, useSellerQuery, useSellersQuery } from '@/store/api'

const FILE_REASONS = ['The photo is not clear.', 'We need both sides.', 'The name is not the same as in the application.', 'The number is not the same as in the application.', 'This is the wrong document.']
const SHOP_REASONS = ['Please correct your documents.', 'Please write your full address.', 'Please write more about what you sell.', 'These products are not allowed on ApePola.']
/** Without these, the shop cannot open (SEL-13). */
const missing = (s) => s.documents.filter((d) => (d.type === 'nic' || (d.type === 'br' && s.kind === 'registered')) && d.status !== 'approved')
const compare = (s, type) => ({ nic: [['Name', s.ownerName], ['NIC number', s.nicNumber]], br: [['Business', s.businessName], ['BR number', s.brNumber], ['Owner', s.ownerName]], bank_proof: (({ bank, branch, accountName, last4 } = {}) => [['Bank', bank && `${bank}, ${branch}`], ['Name', accountName], ['Number', last4 && `ending ${last4}`]])(s.bankAccounts.find((a) => a.status === 'pending') ?? s.bankAccounts[0]) })[type]

function Document({ seller: s, doc: d, canCheck }) {
  const { toast } = useApp()
  const [decide, { isLoading, error, reset }] = useDecideDocumentMutation()
  const [shown, setShown] = useState(false)
  const [asking, setAsking] = useState(false)
  const [version, setVersion] = useState(null) // the file that is on the screen
  const seen = useCallback((link) => setVersion(link.version), [])
  const id = s.documentIds[d.type]
  const [title] = DOCUMENTS[d.type]
  const send = async (step, body, done) => {
    if (isLoading) return
    const { error: no } = await decide({ id, step, ...body })
    if (no?.data?.code === 'FILE_CHANGED') { setShown(false); setVersion(null) }
    if (no) return
    setShown(false); setAsking(false); setVersion(null)
    toast(done)
  }
  return (
    <li data-document={d.type} className="py-3">
      <div className="flex flex-wrap items-center gap-3">
        <div className="min-w-0 flex-1 basis-40"><b>{title}</b>{d.reason && <div className="break-words text-xs text-rose-700">{d.reason}</div>}{d.checkedAt && <div className="text-xs text-slate-500">{fmtDate(d.checkedAt, true)}</div>}</div>
        <Chip look={documentLook(d.status)} />
        {id && <button className="btn-outline px-3 py-1.5 text-xs" aria-expanded={shown} onClick={() => { reset(); setAsking(false); setVersion(null); setShown(!shown) }}>{shown ? 'Close' : 'Open'}</button>}
      </div>
      {error && <p role="alert" className="mt-2 font-semibold text-rose-700">{problemText(error)}</p>}
      {shown && (
        <div className="mt-3 space-y-3 rounded-xl bg-slate-50 p-3">
          <FileView useLink={useDocumentLinkMutation} id={id} alt={title} onSeen={seen} />
          <div><h4 className="text-xs font-bold text-slate-500">Is this the same as in the file?</h4><dl className="divide-y divide-slate-200">{compare(s, d.type).map(([k, v]) => <Fact key={k} label={k}>{v ?? '—'}</Fact>)}</dl></div>
          {canCheck && (asking
            ? <>{s.status === 'approved' && d.type !== 'bank_proof' && s.shop?.isActive && <p className="rounded-xl bg-sun-50 p-3">Customers will not see this shop until the seller sends a good document.</p>}<ReasonForm reasons={FILE_REASONS} button="Do not accept" busy={isLoading} onBack={() => setAsking(false)} onSend={(reason) => send('reject', { reason }, 'Saved. We told the seller why.')} /></>
            : <div className="flex gap-2"><button disabled={isLoading} className="btn-ghost flex-1 text-rose-700" onClick={() => setAsking(true)}>{d.status === 'approved' ? 'Take back…' : 'Do not accept…'}</button>{d.status !== 'approved' && <button disabled={isLoading || !version} className="btn-primary flex-1" onClick={() => send('approve', { version }, 'Accepted')}>Accept</button>}</div>)}
        </div>
      )}
    </li>
  )
}

const ASK = { 'ask-more': ['Ask the seller', 'We asked the seller.'], reject: ['Reject the application', 'Rejected. We told the seller why.'] }
function Decision({ seller: s, onClose }) {
  const { toast } = useApp()
  const [move, { isLoading, error, reset }] = useMoveSellerMutation()
  const [asking, setAsking] = useState(null)
  const sent = useRef(false)
  const run = async (step, body, done, close = true) => {
    if (sent.current) return
    sent.current = true
    const { error: no } = await move({ id: s.id, step, ...body })
    sent.current = false
    if (no) return
    toast(done)
    if (close) onClose()
  }
  const left = missing(s)
  return (
    <div className="space-y-3">
      {error && <p role="alert" className="font-semibold text-rose-700">{problemText(error)}</p>}
      {s.status === 'submitted' && <button disabled={isLoading} className="btn-primary w-full" onClick={() => run('start-review', {}, 'You can check it now', false)}>Start checking</button>}
      {s.status === 'under_review' && (asking
        ? <ReasonForm key={asking} reasons={SHOP_REASONS} button={ASK[asking][0]} busy={isLoading} onBack={() => { reset(); setAsking(null) }} onSend={(reason) => run(asking, { reason }, ASK[asking][1])} />
        : <>
            {left.length > 0 && <p className="rounded-xl bg-sun-50 p-3">To approve, first accept: {left.map((d) => DOCUMENTS[d.type][0]).join(', ')}.</p>}
            <div className="flex flex-wrap gap-2"><button disabled={isLoading} className="btn-danger flex-1" onClick={() => { reset(); setAsking('reject') }}>Reject…</button><button disabled={isLoading} className="btn-outline flex-1" onClick={() => { reset(); setAsking('ask-more') }}>Ask for more…</button><button disabled={isLoading || left.length > 0} className="btn-primary flex-1" onClick={() => run('approve', {}, s.shop ? 'Approved. The shop is open now.' : 'Approved')}>Approve</button></div>
          </>)}
    </div>
  )
}

function Seller({ seller: s, onClose }) {
  const { lang } = useApp()
  const site = useSite()
  const place = s.shop?.pickupLocations[0]
  const canCheck = ['under_review', 'approved'].includes(s.status)
  return (
    <div className="space-y-5 text-sm">
      <div className="flex flex-wrap items-center gap-2"><Chip look={applicationLook(s.status)} />{s.status === 'approved' && s.shop && !s.shop.isActive && <span className="chip bg-rose-50 text-rose-700">Customers can’t see this shop</span>}{s.submittedAt && <span className="text-slate-500">Sent {fmtDate(s.submittedAt, true)}</span>}{s.shop?.isActive && <Link to={`/stores/${s.shop.slug}`} className="font-semibold text-brand-700">See the shop</Link>}</div>
      {s.reason && <p className="whitespace-pre-wrap break-words rounded-xl bg-rose-50 p-3 text-rose-700">Why: {s.reason}</p>}
      <dl className="divide-y divide-slate-100 rounded-xl px-4 ring-1 ring-slate-200">
        <Fact label="Owner">{s.ownerName}</Fact>
        <Fact label="Contact">{s.contact.phone ? <a className="text-brand-700" href={`tel:+${s.contact.phone.replace(/\D/g, '')}`}>{s.contact.phone}</a> : s.contact.email}</Fact>
        <Fact label="Works as">{s.kind === 'registered' ? `Registered business: ${s.businessName}` : 'One person'}</Fact>
        <Fact label="District">{site.districtName(s.districtId, lang)}</Fact>
        {place && <Fact label="Address">{place.address}</Fact>}
        {s.categoryIds.length > 0 && <Fact label="Sells">{site.categories.filter((c) => s.categoryIds.includes(c.id)).map((c) => pick(c.name, lang)).join(', ')}</Fact>}
        {!s.shop && <Fact label="Shop">Only buys, no shop</Fact>}
      </dl>
      {s.shop && Object.values(s.shop.description).some(Boolean) && <section><h3 className="mb-1 text-xs font-bold text-slate-500">Story</h3>{Object.entries(s.shop.description).filter(([, x]) => x).map(([l, x]) => <p key={l} lang={l} className="whitespace-pre-wrap break-words">{x}</p>)}</section>}
      <section>
        <h3 className="font-bold">Documents</h3>
        {s.status === 'submitted' && <p className="text-xs text-slate-500">Press “Start checking” to accept or refuse them.</p>}
        <ul className="divide-y divide-slate-100">{s.documents.map((d) => <Document key={d.type} seller={s} doc={d} canCheck={canCheck} />)}</ul>
        <p className="text-xs text-slate-500">We record every time someone opens a document.</p>
      </section>
      <Decision seller={s} onClose={onClose} />
    </div>
  )
}
function SellerModal({ id, name, onClose }) {
  const { currentData: data, error, refetch } = useSellerQuery(id, NEWS)
  return (
    <Modal open wide onClose={onClose} title={name}>
      {data ? <Seller seller={data} onClose={onClose} /> : error ? <div className="space-y-3 text-sm"><p role="alert" className="text-rose-700">{problemText(error)}</p><button className="btn-outline" onClick={refetch}>Try again</button></div> : <Wait />}
    </Modal>
  )
}

function List() {
  const { lang } = useApp()
  const site = useSite()
  const [params, setParams] = useSearchParams()
  const list = SELLER_TABS.some(([x]) => x === params.get('status')) ? params.get('status') : 'open'
  const q = params.get('q') ?? ''
  const [open, setOpen] = useState(null)
  const { data, currentData, error, refetch } = useSellersQuery({ list, ...(q && { q }), page: Math.max(1, Number(params.get('page')) || 1), size: 20 }, { ...NEWS, pollingInterval: 30_000 })
  const go = (next) => setParams(Object.fromEntries(Object.entries({ status: list, q, ...next }).filter(([, v]) => v && v !== 'open')))
  if (!data) return error ? <EmptyState emoji="🌧️" title="We can’t show this now" text={problemText(error)} action={<button className="btn-primary" onClick={refetch}>Try again</button>} /> : <Wait />
  return (
    <div className="space-y-5">
      <div><h1 className="text-2xl font-extrabold">Entrepreneurs</h1><p className="text-sm text-slate-500">Check who they are, then open their shop. The oldest application is first.</p></div>
      <Tabs label="Show entrepreneurs" tabs={SELLER_TABS} value={list} counts={data.counts} onChange={(x) => go({ status: x })} />
      <form key={q} role="search" onSubmit={(e) => { e.preventDefault(); go({ q: new FormData(e.target).get('q').trim() }) }} className="relative max-w-sm"><Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" /><input type="search" name="q" aria-label="Search a business or owner" maxLength={100} defaultValue={q} placeholder="Search a business or owner" className="input pl-9" /></form>
      {error && <p role="alert" className="text-sm text-rose-700">{problemText(error)}</p>}
      {data.items.length ? (
        <ul className={`card divide-y divide-slate-100 ${currentData ? '' : 'opacity-60'}`} aria-busy={!currentData}>
          {data.items.map((s) => (
            <li key={s.id} data-seller={s.id} className="flex flex-wrap items-center gap-3 px-5 py-4 text-sm">
              <div className="min-w-0 flex-1 basis-48 break-words"><b>{s.name}</b><div className="text-xs text-slate-500">{s.ownerName} · {site.districtName(s.districtId, lang)}{s.submittedAt && ` · Sent ${fmtDate(s.submittedAt, true)}`}</div>{s.reason && <div className="text-xs text-rose-700">{s.reason}</div>}</div>
              {list === 'open' && <Chip look={s.status === 'approved' ? { label: 'New document', tone: 'bg-sky-50 text-sky-700' } : applicationLook(s.status)} />}
              {s.status === 'approved' && !s.isVerified && <span className="chip bg-rose-50 text-rose-700">Shop is hidden</span>}
              <button className={`${list === 'open' ? 'btn-primary' : 'btn-outline'} px-3 py-1.5 text-xs`} onClick={() => setOpen(s)}>{list === 'open' ? 'Check' : 'View'}</button>
            </li>
          ))}
        </ul>
      ) : <EmptyState emoji="🏪" title={q ? 'Nothing found' : list === 'open' ? 'Nothing to check' : 'Nothing here'} text={list === 'open' && !q ? 'New applications come here by themselves.' : ''} />}
      <Pages list={data} />
      {open && <SellerModal id={open.id} name={open.name} onClose={() => setOpen(null)} />}
    </div>
  )
}
export const AdminSellers = () => <StaffGate role="admin" path="/admin/sellers"><List /></StaffGate>

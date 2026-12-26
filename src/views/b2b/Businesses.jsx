'use client'
// Finding businesses, and the page of one business (B2B-04, B2B-05).
import { useState } from 'react'
import { ChevronLeft, ClipboardList, Crown, Eye, Flag, MessageSquare, Send } from 'lucide-react'
import { NotHere, Problem, SearchBox } from '@/components/finance'
import { NEWS, Wait } from '@/components/order'
import { Pages } from '@/components/Pages'
import { useSite } from '@/components/SiteData'
import { EmptyState, Modal } from '@/components/ui'
import { VerificationInfo } from '@/components/verification'
import { BizLine, BizLogo, BizName, BizRating, BlockButton, BusinessReviews, DistrictSelect, OffersTable, PlanGate, ReportBusiness, useOnce } from '@/components/wholesale'
import { InquiryForm } from '@/components/wholesaleForms'
import { useApp } from '@/context/AppContext'
import { Link, useNavigate, useSearchParams } from '@/lib/router'
import { pick } from '@/lib/site'
import { useB2bProfileQuery, useBlockedQuery, useBusinessesQuery, useBusinessQuery, useStartChatMutation } from '@/store/wholesale'

/** The first message to a business. With an old chat, it continues there. */
function FirstMessage({ biz, onClose }) {
  const navigate = useNavigate()
  const once = useOnce()
  const [start, { isLoading, error }] = useStartChatMutation()
  const [text, setText] = useState('')
  const [as, setAs] = useState('buyer')
  const send = once(async () => {
    if (!text.trim()) return
    const { data } = await start({ businessId: biz.id, as, text: text.trim() })
    if (data) { onClose(); navigate(`/seller/b2b/messages/${data.id}`) }
  })
  return (
    <Modal open onClose={onClose} title={`Write to ${biz.name}`}>
      <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); send() }}>
        <fieldset className="grid grid-cols-2 gap-2 text-sm"><legend className="label">What do you want?</legend>
          {[['buyer', 'I want to buy'], ['supplier', 'I want to sell']].map(([x, label]) => <label key={x} className={`flex cursor-pointer items-center gap-2 rounded-xl border-2 p-3 ${as === x ? 'border-brand-500 bg-brand-50' : 'border-slate-200'}`}><input type="radio" name="as" className="accent-brand-600" checked={as === x} onChange={() => setAs(x)} />{label}</label>)}
        </fieldset>
        <label className="block"><span className="label">Your message</span><textarea required autoFocus rows={4} maxLength={4000} className="input" value={text} onChange={(e) => setText(e.target.value)} /></label>
        <Problem error={error} />
        <div className="flex justify-end gap-2"><button type="button" className="btn-ghost" onClick={onClose}>Cancel</button><button disabled={isLoading} className="btn-primary"><Send size={15} /> {isLoading ? 'Sending…' : 'Send'}</button></div>
      </form>
    </Modal>
  )
}

function Blocked() {
  const { data } = useBlockedQuery(undefined, NEWS)
  if (!data?.length) return null
  return (
    <details className="card p-5 text-sm"><summary className="cursor-pointer font-semibold">Businesses that you blocked ({data.length})</summary>
      <ul className="mt-3 divide-y divide-slate-100">{data.map(({ business: b }) => <li key={b.id} className="flex items-center gap-3 py-2"><BizLogo biz={b} className="h-9 w-9 rounded-lg text-base" /><span className="min-w-0 flex-1"><BizName biz={b} /></span><BlockButton biz={b} blocked /></li>)}</ul>
    </details>
  )
}

function Directory() {
  const { lang } = useApp()
  const site = useSite()
  const [params, setParams] = useSearchParams()
  const [writing, setWriting] = useState(null)
  const f = { q: params.get('q') ?? '', category: params.get('category') ?? '', districtId: params.get('district') ?? '' }
  const page = Math.max(1, Number(params.get('page')) || 1)
  const { data, currentData, error, refetch } = useBusinessesQuery({ ...Object.fromEntries(Object.entries(f).filter(([, x]) => x)), page, size: 18 }, NEWS)
  const show = (patch) => { const next = { q: f.q, category: f.category, district: f.districtId, ...patch }; setParams(Object.fromEntries(Object.entries(next).filter(([, x]) => x))) }
  return (
    <div className="space-y-5">
      <div className="card relative overflow-hidden bg-gradient-to-br from-brand-800 to-brand-600 p-6 text-white">
        <div className="leaf-pattern absolute inset-0 opacity-30" />
        <div className="relative flex flex-wrap items-end justify-between gap-4">
          <div><span className="chip gap-1 bg-sun-400 text-brand-950"><Crown size={12} /> Business plan</span><h1 className="mt-3 text-2xl font-extrabold">Find suppliers and business buyers</h1><p className="mt-1 max-w-xl text-sm text-brand-50/90">Chat in private, ask for a price, and agree on an order. ApePola takes no commission.</p></div>
          <Link to="/seller/b2b/messages" className="btn bg-white text-brand-800 hover:bg-brand-50"><MessageSquare size={16} /> My messages</Link>
        </div>
      </div>
      <div className="card flex flex-wrap items-center gap-3 p-4">
        <SearchBox label="A business or a product" value={f.q} onSearch={(q) => show({ q })} />
        <select aria-label="Category" className="input sm:w-auto" value={f.category} onChange={(e) => show({ category: e.target.value })}><option value="">All categories</option>{site.categories.map((c) => <option key={c.id} value={c.slug}>{pick(c.name, lang)}</option>)}</select>
        <div className="w-full sm:w-52"><DistrictSelect label="District" empty="All districts" value={f.districtId} onChange={(e) => show({ district: e.target.value })} /></div>
      </div>
      {!data ? <NotHere error={error} retry={refetch} /> : (
        <div className={currentData ? '' : 'opacity-60'} aria-busy={!currentData}>
          <p className="mb-3 text-sm text-slate-500">{data.total} business{data.total === 1 ? '' : 'es'}</p>
          {data.items.length ? (
            <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
              {data.items.map((b) => (
                <article key={b.id} data-business={b.name} className="card flex flex-col p-5">
                  <div className="flex items-start gap-3"><BizLogo biz={b} /><div className="min-w-0 flex-1"><BizName biz={b} /><BizLine biz={b} /><BizRating biz={b} /></div></div>
                  <p className="mt-3 line-clamp-3 flex-1 whitespace-pre-line break-words text-sm text-slate-600">{b.about || 'No description yet.'}</p>
                  <div className="mt-3 flex flex-wrap gap-1.5">{site.categories.filter((c) => b.categoryIds.includes(c.id)).map((c) => <span key={c.id} className="chip bg-slate-100 text-slate-600">{pick(c.name, lang)}</span>)}</div>
                  <div className="mt-4 flex gap-2"><Link to={`/seller/b2b/${b.id}`} className="btn-outline flex-1 py-2 text-sm">Offers and details</Link><button type="button" className="btn-primary px-3 py-2" aria-label={`Write to ${b.name}`} title="Write" onClick={() => setWriting(b)}><MessageSquare size={16} /></button></div>
                </article>
              ))}
            </div>
          ) : <EmptyState emoji="🔎" title="We found no business" text={f.q || f.category || f.districtId ? 'Try other words, another category or district.' : 'Businesses with the Business plan show here.'} />}
          <Pages list={data} />
        </div>
      )}
      <Blocked />
      {writing && <FirstMessage biz={writing} onClose={() => setWriting(null)} />}
    </div>
  )
}
export const Businesses = () => <PlanGate path="/seller/b2b"><Directory /></PlanGate>

function Profile({ id }) {
  const me = useB2bProfileQuery().data
  const { data: b, error, refetch } = useBusinessQuery(id, NEWS)
  const { data: blockedList } = useBlockedQuery()
  const [open, setOpen] = useState(null) // 'write' | 'report' | { offer }
  if (!b || !blockedList) return [400, 404].includes(error?.status) ? <EmptyState emoji="🔎" title="This business is not here" text="Maybe its Business plan has ended." action={<Link to="/seller/b2b" className="btn-primary">All businesses</Link>} /> : error ? <NotHere error={error} retry={refetch} /> : <Wait />
  const mine = b.id === me.businessId
  const blocked = blockedList.some((x) => x.business.id === b.id)
  const canWrite = !mine && !blocked
  return (
    <div className="space-y-5">
      <Link to={mine ? '/seller/b2b/offers' : '/seller/b2b'} className="inline-flex items-center gap-1 text-sm font-semibold text-brand-700 hover:underline"><ChevronLeft size={16} /> {mine ? 'My wholesale offers' : 'All businesses'}</Link>
      {mine && <p className="flex items-center gap-2 rounded-xl bg-sun-50 p-3 text-sm ring-1 ring-sun-200"><Eye size={16} className="shrink-0" /> Other businesses see your page like this.</p>}
      <div className="card flex flex-wrap items-start gap-4 p-6">
        <BizLogo biz={b} className="h-16 w-16 rounded-2xl text-3xl" />
        <div className="min-w-0 flex-1 basis-60"><h1 className="break-words text-2xl font-extrabold">{b.name}</h1><div className="mt-1 flex flex-wrap items-center gap-3"><BizLine biz={b} /><VerificationInfo level={b.badge} name={b.name} /></div><div className="mt-1"><BizRating biz={b} /></div>
          <p className="mt-3 max-w-3xl whitespace-pre-line break-words text-slate-600">{b.about || 'No description yet.'}</p>
          {b.storeSlug && <Link to={`/stores/${b.storeSlug}`} className="mt-2 inline-block text-sm font-semibold text-brand-700 hover:underline">See the shop for customers</Link>}
        </div>
        {!mine && <div className="flex flex-wrap gap-2">
          {canWrite && <><button type="button" className="btn-primary" onClick={() => setOpen('write')}><MessageSquare size={16} /> Write</button><button type="button" className="btn-sun" onClick={() => setOpen({})}><ClipboardList size={16} /> Ask for a price</button></>}
          <button type="button" className="btn-ghost" onClick={() => setOpen('report')}><Flag size={15} /> Report</button><BlockButton biz={b} blocked={blocked} />
        </div>}
        {blocked && <p className="basis-full rounded-xl bg-sun-50 p-3 text-sm">You blocked this business. Nobody can send new messages.</p>}
      </div>
      <section className="card"><h2 className="border-b border-slate-100 px-5 py-4 font-bold">Wholesale offers</h2>
        {b.offers.length ? <OffersTable offers={b.offers} action={(o) => canWrite && <button type="button" className="btn-outline whitespace-nowrap px-3 py-1.5 text-xs" onClick={() => setOpen({ offer: o })}>Ask for a price</button>} /> : <p className="p-5 text-sm text-slate-500">No offers yet.{canWrite && ' You can still ask for what you need.'}</p>}
      </section>
      <BusinessReviews key={b.id} id={b.id} name={b.name} mine={mine} />
      {open === 'write' && <FirstMessage biz={b} onClose={() => setOpen(null)} />}
      {open === 'report' && <ReportBusiness biz={b} blocked={blocked} onClose={() => setOpen(null)} />}
      {open && typeof open === 'object' && <InquiryForm supplier={b} offers={b.offers} first={open.offer} onClose={() => setOpen(null)} />}
    </div>
  )
}
export const Business = ({ id }) => <PlanGate path={`/seller/b2b/${id}`}><Profile key={id} id={id} /></PlanGate>

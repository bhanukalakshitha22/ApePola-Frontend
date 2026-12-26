'use client'
import { useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, Building2, Check, FileText, Hotel, Store, Upload, User } from 'lucide-react'
import LoginGate from '@/components/LoginGate'
import { Chip, NEWS, Wait } from '@/components/order'
import { useSite } from '@/components/SiteData'
import { EmptyState } from '@/components/ui'
import { fmtDate, useApp } from '@/context/AppContext'
import { bankOf, DOCUMENTS, documentLook, documentsOf, toBody, toForm } from '@/lib/application'
import { LANGS } from '@/lib/myProduct'
import { shrinkPhoto } from '@/lib/photo'
import { Link } from '@/lib/router'
import { lookOf, pick } from '@/lib/site'
import { PlainText } from '@/components/PlainText'
import { problemText, usePolicyQuery, useSaveApplicationMutation, useSellerApplicationQuery, useSendApplicationMutation, useSendDocumentMutation } from '@/store/api'

const STEPS = ['About you', 'Your shop', 'Bank account', 'Documents', 'Check and send']
const SHOP_ONLY = [1, 2] // a business that only buys has no shop and no bank account
const BANKS = ['Bank of Ceylon', 'People’s Bank', 'Commercial Bank', 'Sampath Bank', 'Hatton National Bank', 'National Savings Bank', 'Seylan Bank', 'Nations Trust Bank', 'DFCC Bank', 'Regional Development Bank']
const NO_BANK = { bank: '', branch: '', accountName: '', accountNumber: '' }

function Field({ label, hint, ...props }) {
  return <label className="block min-w-0"><span className="label">{label}</span><input required className="input" {...props} />{hint && <span className="mt-1 block text-xs text-slate-500">{hint}</span>}</label>
}

function Choice({ name, legend, choices, value, onChange }) {
  return (
    <fieldset className="grid gap-3 sm:grid-cols-2">
      <legend className="label">{legend}</legend>
      {choices.map(([key, title, text, Icon]) => (
        <label key={key} className={`flex cursor-pointer items-start gap-3 rounded-2xl border-2 p-4 focus-within:ring-2 focus-within:ring-brand-300 ${value === key ? 'border-brand-500 bg-brand-50' : 'border-slate-200'}`}>
          <input type="radio" name={name} className="sr-only" checked={value === key} onChange={() => onChange(key)} /><Icon className={value === key ? 'text-brand-600' : 'text-slate-400'} /><span><b className="block">{title}</b><span className="text-sm text-slate-500">{text}</span></span>
        </label>
      ))}
    </fieldset>
  )
}
function District({ f, set }) {
  const { lang } = useApp()
  const site = useSite()
  return (
    <label className="block"><span className="label">District</span>
      <select required className="input" value={f.districtId} onChange={(e) => set({ districtId: e.target.value })}><option value="">Choose</option>{site.provinces.map((p) => <optgroup key={p.id} label={pick(p.name, lang)}>{p.districts.map((d) => <option key={d.id} value={d.id}>{pick(d.name, lang)}</option>)}</optgroup>)}</select>
    </label>
  )
}

function AboutYou({ f, set, hasShop }) {
  return (
    <>
      {!hasShop && <Choice name="goal" legend="What do you want to do?" value={f.buyer ? 'buy' : 'sell'} onChange={(x) => set({ buyer: x === 'buy' })} choices={[['sell', 'Sell on ApePola', 'You get your own shop. You can also buy from other businesses.', Store], ['buy', 'Only buy for my business', 'A hotel, a restaurant or an exporter that looks for suppliers. No shop.', Hotel]]} />}
      <Choice name="kind" legend="How do you work?" value={f.kind} onChange={(kind) => set({ kind })} choices={[['individual', 'By myself', 'A farmer, a craftsperson, or someone who works at home', User], ['registered', 'Registered business', 'I have a business registration (BR) certificate', Building2]]} />
      <Field label="Your full name" hint="Exactly as on your NIC." maxLength={150} autoComplete="name" value={f.ownerName} onChange={(e) => set({ ownerName: e.target.value })} />
      <Field label="NIC number" hint="Customers never see it." pattern="\s*(\d{9}\s?[vVxX]|\d{12})\s*" title="For example 851234567V or 198512345678" autoComplete="off" value={f.nic} onChange={(e) => set({ nic: e.target.value })} />
      {f.kind === 'registered' && <><Field label="Name of the business" hint="Exactly as on the BR certificate." maxLength={150} value={f.businessName} onChange={(e) => set({ businessName: e.target.value })} /><Field label="Business registration number" hint="Customers never see it." maxLength={50} autoComplete="off" value={f.br} onChange={(e) => set({ br: e.target.value })} /></>}
      {f.buyer && <>{f.kind !== 'registered' && <Field label="Name of the business" hint="Suppliers see this name." maxLength={150} value={f.businessName} onChange={(e) => set({ businessName: e.target.value })} />}<District f={f} set={set} /></>}
    </>
  )
}

function YourShop({ f, set, problem }) {
  const { lang } = useApp()
  const site = useSite()
  const [text, setText] = useState(() => LANGS.find(([l]) => f.story[l])?.[0] ?? lang)
  return (
    <>
      <Field label="Name of your shop" hint="With English letters, the web address of your shop shows the name too." maxLength={100} placeholder="e.g. Village Craft House" value={f.shopName} onChange={(e) => set({ shopName: e.target.value })} />
      <div>
        <span className="label">Your story (you can add it later)</span>
        <div className="mb-2 flex flex-wrap gap-1.5">{LANGS.map(([code, label]) => <button key={code} type="button" aria-pressed={text === code} onClick={() => setText(code)} className={`chip ${text === code ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-brand-50'}`}>{label}{f.story[code].trim() && <Check size={12} aria-label="written" />}</button>)}</div>
        <textarea aria-label="Your story" rows={4} maxLength={3000} lang={text} className="input" placeholder="What do you make or grow? How did you start?" value={f.story[text]} onChange={(e) => set({ story: { ...f.story, [text]: e.target.value } })} />
      </div>
      <fieldset>
        <legend className="label">What do you sell?</legend>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {site.categories.map((c) => {
            const on = f.categoryIds.includes(c.id)
            return (
              <label key={c.id} data-category={c.slug} className={`flex cursor-pointer flex-col rounded-xl border-2 p-3 text-sm focus-within:ring-2 focus-within:ring-brand-300 ${on ? 'border-brand-500 bg-brand-50' : 'border-slate-200'}`}>
                <span className="flex items-start justify-between text-2xl">{lookOf(c.slug).emoji}<input type="checkbox" className="accent-brand-600" checked={on} onChange={() => set({ categoryIds: on ? f.categoryIds.filter((x) => x !== c.id) : [...f.categoryIds, c.id] })} /></span>
                <b className="mt-1 break-words">{pick(c.name, lang)}</b>
              </label>
            )
          })}
        </div>
        {problem && <p role="alert" className="mt-2 text-sm text-rose-700">{problem}</p>}
      </fieldset>
      <District f={f} set={set} />
      <label className="block"><span className="label">Address of your shop or home, with the town</span><textarea required rows={2} maxLength={300} className="input" value={f.address} onChange={(e) => set({ address: e.target.value })} />
        <span className="mt-1 block text-xs text-slate-500">Customers see this address, because they can pick up their orders there. After we approve your shop, you can switch pickup off.</span></label>
    </>
  )
}

function BankAccount({ saved, bank, setBank }) {
  const field = (key, props) => ({ value: bank[key], onChange: (e) => setBank({ ...bank, [key]: e.target.value }), ...props })
  if (!bank) return <div className="rounded-xl bg-slate-50 p-4 text-sm"><b>{saved.bank}, {saved.branch}</b><p>{saved.accountName} · ending {saved.last4}</p><button type="button" className="btn-outline mt-3 px-3 py-1.5 text-xs" onClick={() => setBank(NO_BANK)}>Use another account</button></div>
  return (
    <>
      <p className="text-sm text-slate-600">We send your earnings here. The account must be in your own name or the name of your business.</p>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Bank" list="banks" maxLength={100} {...field('bank')} /><Field label="Branch" maxLength={100} {...field('branch')} />
        <Field label="Name on the account" maxLength={150} {...field('accountName')} /><Field label="Account number" inputMode="numeric" autoComplete="off" pattern="(\s*\d[\s\-]*){6,20}" title="6 to 20 digits" maxLength={30} {...field('accountNumber')} />
      </div>
      <datalist id="banks">{BANKS.map((b) => <option key={b} value={b} />)}</datalist>
      {saved && <button type="button" className="btn-ghost px-3 py-1.5 text-xs" onClick={() => setBank(null)}>Keep the account ending {saved.last4}</button>}
    </>
  )
}

/** One document. The file goes at once, so nothing is lost when the seller stops here. */
function DocumentRow({ doc, ready }) {
  const { toast } = useApp()
  const [send, { isLoading, error }] = useSendDocumentMutation()
  const [problem, setProblem] = useState('')
  const [reading, setReading] = useState(false)
  const [title, hint] = DOCUMENTS[doc.type]
  const busy = reading || isLoading
  const choose = async (e) => {
    const file = e.target.files[0]
    e.target.value = '' // so the same file can be chosen again
    if (!file || busy) return
    setProblem('')
    setReading(true)
    // Large enough to read small letters.
    const small = file.type === 'application/pdf' ? file : await shrinkPhoto(file, 2400).catch(() => null)
    setReading(false)
    if (!small) return setProblem('We cannot read this file. Use a JPG, PNG or WebP photo, or a PDF.')
    if (!(await send({ type: doc.type, file: small })).error) toast('We got your file')
  }
  return (
    <li data-document={doc.type} className="flex flex-wrap items-start gap-4 py-4 text-sm">
      <FileText className="shrink-0 text-brand-600" />
      <div className="min-w-0 flex-1 basis-52 break-words">
        <b>{title}</b><p className="text-slate-500">{hint}</p>
        {doc.status === 'rejected' && doc.reason && <p className="mt-1 text-rose-700">Why not: {doc.reason}</p>}
        {(problem || error) && <p role="alert" className="mt-1 text-rose-700">{problem || problemText(error)}</p>}
      </div>
      <div className="flex items-center gap-3">
        <Chip look={{ ...documentLook(doc.status), ...(doc.status === 'pending' && (ready ? { ...documentLook('approved'), label: 'Ready' } : { label: 'We are checking it' })) }} />
        {doc.status !== 'approved' && (
          <label className={`${doc.status === 'pending' ? 'btn-outline' : 'btn-primary'} cursor-pointer px-3 py-1.5 text-xs focus-within:ring-2 focus-within:ring-brand-300 ${busy ? 'opacity-60' : ''}`}><Upload size={14} /> {busy ? 'Sending…' : doc.status === 'pending' ? 'Change' : 'Choose a file'}
            <input type="file" aria-label={title} accept="image/jpeg,image/png,image/webp,application/pdf" disabled={busy} className="sr-only" onChange={choose} /></label>
        )}
      </div>
    </li>
  )
}

function Summary({ app, onChange }) {
  const { lang } = useApp()
  const site = useSite()
  const bank = bankOf(app)
  const parts = !app.shop ? [
    ['About you', [['Name', app.ownerName], ['NIC number', app.nicNumber], ['Business', app.businessName], ...(app.kind === 'registered' ? [['BR number', app.brNumber]] : []), ['District', site.districtName(app.districtId, lang)], ['You want to', 'Only buy']]],
    ['Documents', documentsOf(app).map((d) => [DOCUMENTS[d.type][0], 'Ready'])],
  ] : [
    ['About you', [['Name', app.ownerName], ['NIC number', app.nicNumber], ...(app.kind === 'registered' ? [['Business', app.businessName], ['BR number', app.brNumber]] : [])]],
    ['Your shop', [['Name', app.shop.name], ['You sell', site.categories.filter((c) => app.categoryIds.includes(c.id)).map((c) => pick(c.name, lang)).join(', ')], ['Address', `${app.shop.pickupLocations[0].address}, ${site.districtName(app.districtId, lang)}`]]],
    ['Bank account', [['Bank', `${bank.bank}, ${bank.branch}`], ['Name', bank.accountName], ['Number', `ending ${bank.last4}`]]],
    ['Documents', documentsOf(app).map((d) => [DOCUMENTS[d.type][0], 'Ready'])],
  ]
  return parts.map(([title, rows]) => (
    <section key={title} className="border-b border-slate-100 pb-4 text-sm">
      <div className="flex items-center justify-between"><h3 className="font-bold">{title}</h3><button type="button" className="btn-ghost px-2 py-1 text-xs text-brand-700" onClick={() => onChange(STEPS.indexOf(title))}>Change</button></div>
      <dl>{rows.map(([k, v]) => <div key={k} className="flex justify-between gap-4 py-1"><dt className="shrink-0 text-slate-500">{k}</dt><dd className="min-w-0 break-words text-right font-medium">{v}</dd></div>)}</dl>
    </section>
  ))
}
function Terms({ terms: { data, error, isLoading, refetch }, accepted, onChange }) {
  const { lang } = useApp()
  return (
    <div className="space-y-3 text-sm">
      {data ? <details className="rounded-xl ring-1 ring-slate-200"><summary className="cursor-pointer px-4 py-3 font-semibold">Read the seller terms</summary><div className="max-h-80 overflow-y-auto px-4 pb-4"><PlainText text={pick(data.content, lang)} lang={data.content[lang] ? lang : 'en'} /></div></details>
        : error?.status === 404 ? <p className="text-slate-500">The full seller terms are not on the website yet. <Link to="/sell" className="text-brand-700 underline">See the plans and commission</Link></p>
          : isLoading ? <Wait /> : <p role="alert" className="text-rose-700">We could not load the seller terms. <button type="button" className="underline" onClick={refetch}>Try again</button></p>}
      <label className="flex items-start gap-3"><input required type="checkbox" className="mt-0.5 accent-brand-600" checked={accepted} onChange={(e) => onChange(e.target.checked)} /> I accept the seller terms of ApePola. Everything that I wrote here is true.</label>
    </div>
  )
}

/** The first step that is not finished. */
const nextStep = (app) => (!app ? 0 : app.shop && !bankOf(app) ? 2 : documentsOf(app).some((d) => ['missing', 'rejected'].includes(d.status)) ? 3 : 4)

function Form({ app }) {
  const { toast } = useApp()
  const [f, setF] = useState(() => toForm(app))
  const [bank, setBank] = useState(() => (bankOf(app) ? null : NO_BANK)) // null keeps the saved account
  const [step, setStep] = useState(() => nextStep(app))
  const [accepted, setAccepted] = useState(false)
  const [problem, setProblem] = useState('')
  const [saved, setSaved] = useState(() => (app ? JSON.stringify(toBody(toForm(app))) : ''))
  const [save, saving] = useSaveApplicationMutation()
  const [send, sending] = useSendApplicationMutation()
  const terms = usePolicyQuery('seller-terms', { refetchOnMountOrArgChange: true })
  const form = useRef(null)
  const working = useRef(false)
  const last = f.buyer || app?.shop ? nextStep(app) : 0
  const steps = STEPS.map((_, i) => i).filter((i) => !f.buyer || !SHOP_ONLY.includes(i))
  const near = (by) => steps[steps.indexOf(step) + by]
  const set = (patch) => { setProblem(''); setF((old) => ({ ...old, ...patch })) }

  /** Saves this step before leaving it. The first step alone is not enough for the backend, so it is saved with the second. */
  const go = async (to) => {
    if (working.current) return
    if (step < 3 && to > step && !form.current.reportValidity()) return
    if (step === 1 && to > step && !f.categoryIds.length) return setProblem('Choose at least one.')
    const body = toBody(f)
    const account = step === 2 && bank && to > step
    if (step < 3 && to > step && (f.buyer || app?.shop || step > 0) && (account || JSON.stringify(body) !== saved)) {
      working.current = true
      const { error } = await save(f.buyer ? body : { ...body, shop: { ...body.shop, ...(account && { bankAccount: bank }) } })
      working.current = false
      if (error) return
      setSaved(JSON.stringify(body))
      if (account) setBank(null)
    }
    saving.reset()
    setStep(to)
    window.scrollTo({ top: 0 })
  }
  const submit = async (e) => {
    e.preventDefault()
    if (step < 4) return go(near(1))
    if (working.current) return
    working.current = true
    const { error: no } = await send(terms.data?.version)
    if (no?.data?.code === 'TERMS_CHANGED') setAccepted(false)
    if (!no) { toast('We got your application'); window.scrollTo({ top: 0 }) }
    working.current = false
  }
  const error = saving.error ?? sending.error
  const busy = saving.isLoading || sending.isLoading
  const waitsForFiles = step === 3 && last < 4 // also while the saved application is on its way
  return (
    <div className="container-x max-w-3xl py-10">
      <h1 className="text-3xl font-extrabold">{f.buyer ? 'Register your business' : 'Open your shop'}</h1>
      <p className="mt-1 text-slate-500">It takes about 10 minutes. We save every step{f.buyer ? '' : ' from “Your shop” on'}, so you can stop and come back.</p>
      {app?.reason && <div className="mt-5 rounded-xl bg-rose-50 p-4 text-sm text-rose-800"><b>{app.status === 'rejected' ? 'We could not approve your application.' : 'We need something more from you.'}</b><p className="mt-1 whitespace-pre-wrap break-words">{app.reason}</p><p className="mt-1">Correct it here, and send it again.</p></div>}
      <ol className="no-scrollbar mt-6 flex gap-2 overflow-x-auto pb-1">
        {steps.map((i, place) => <li key={i} className="shrink-0"><button type="button" aria-current={i === step ? 'step' : undefined} disabled={i > step && i > last} onClick={() => i !== step && go(i)} className={`flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-semibold ${i === step ? 'bg-brand-600 text-white' : i < last ? 'bg-brand-100 text-brand-700' : 'bg-white text-slate-500 ring-1 ring-slate-200'}`}>{i < last && i !== step ? <Check size={12} /> : place + 1}<span>{STEPS[i]}</span></button></li>)}
      </ol>
      <form ref={form} onSubmit={submit} className="card mt-5 space-y-5 p-5 sm:p-8">
        <h2 className="text-xl font-bold">{STEPS[step]}</h2>
        {step === 0 && <AboutYou f={f} set={set} hasShop={!!app?.shop} />}
        {step === 1 && <YourShop f={f} set={set} problem={problem} />}
        {step === 2 && <BankAccount saved={bankOf(app)} bank={bank} setBank={setBank} />}
        {step >= 3 && !app && <Wait />}
        {step === 3 && app && <><p className="text-sm text-slate-600">Clear photos from your phone are fine. Only our own staff can open them.</p><ul className="divide-y divide-slate-100">{documentsOf(app).map((d) => <DocumentRow key={d.type} doc={d} ready />)}</ul></>}
        {step === 4 && app && <><Summary app={app} onChange={setStep} /><Terms terms={terms} accepted={accepted} onChange={setAccepted} /></>}
        {error && <p role="alert" className="text-sm font-semibold text-rose-700">{problemText(error)}</p>}
        {waitsForFiles && <p className="text-sm text-slate-500">Send every document to continue.</p>}
        <div className="flex justify-between gap-3 border-t border-slate-100 pt-5">
          {step ? <button type="button" disabled={busy} className="btn-ghost" onClick={() => go(near(-1))}><ArrowLeft size={16} /> Back</button> : <Link to="/sell" className="btn-ghost">Cancel</Link>}
          <button disabled={busy || waitsForFiles} className="btn-primary px-6">{busy ? 'One moment…' : step === 4 ? 'Send my application' : <>Continue <ArrowRight size={16} /></>}</button>
        </div>
      </form>
    </div>
  )
}

function Status({ app }) {
  const { user } = useApp()
  const approved = app.status === 'approved'
  const open = app.shop?.isActive
  const documents = documentsOf(app)
  const where = user?.phone ? 'your mobile' : 'your email'
  const [emoji, title, text] = !approved ? ['⏳', 'We got your application', `We check your details and documents. Then we send a message to ${where}.`]
    : !app.shop ? ['✅', 'Your business is approved', 'With the Business plan you can find suppliers, chat with them and order.']
      : open ? ['🎉', 'Your shop is open', 'Now add your first product. We check it, and then customers can buy it.'] : ['📄', 'Customers can’t see your shop now', 'We must accept your documents first. Then it opens again by itself.']
  return (
    <div className="container-x max-w-3xl py-10">
      <div className="card p-6 text-center sm:p-10">
        <div className="text-5xl" aria-hidden="true">{emoji}</div>
        <h1 className="mt-4 text-2xl font-extrabold">{title}</h1>
        <p className="mt-2 text-slate-600">{text}</p>
        <p className="mt-1 text-sm text-slate-500">{app.shop?.name ?? app.businessName}{app.submittedAt && ` · Sent ${fmtDate(app.submittedAt, true)}`}</p>
        {!approved && (
          <ol className="mx-auto mt-6 max-w-xs space-y-2 text-left text-sm">
            {[['You sent it', true], ['We check it', app.status === 'under_review'], [app.shop ? 'Your shop opens' : 'You can start', false]].map(([name, on], i) => <li key={name} className={`flex items-center gap-3 ${on ? 'font-semibold' : 'text-slate-500'}`}><span className={`grid h-7 w-7 place-items-center rounded-full text-xs ${on ? 'bg-brand-600 text-white' : 'bg-slate-100'}`}>{i === 0 ? <Check size={14} /> : i + 1}</span>{name}</li>)}
          </ol>
        )}
        {approved && !app.shop && <div className="mt-6 flex flex-wrap justify-center gap-2"><Link to="/seller/subscription" className="btn-primary">See the Business plan</Link><Link to="/seller/b2b" className="btn-outline">Find businesses</Link></div>}
        {approved && app.shop && <div className="mt-6 flex flex-wrap justify-center gap-2"><Link to="/seller/products/new" className="btn-primary">Add a product</Link><Link to="/seller/delivery" className="btn-outline">Delivery and pickup</Link>{open && <Link to={`/stores/${app.shop.slug}`} className="btn-ghost">See my shop</Link>}</div>}
      </div>
      {approved && <section className="card mt-5 p-5 sm:p-8"><h2 className="font-bold">Your documents</h2><ul className="divide-y divide-slate-100">{documents.map((d) => <DocumentRow key={d.type} doc={d} />)}</ul></section>}
    </div>
  )
}

function Application() {
  const { data, error, refetch } = useSellerApplicationQuery(undefined, { ...NEWS, pollingInterval: 60_000 })
  const fresh = error?.data?.code === 'NO_APPLICATION'
  if (data && ['submitted', 'under_review', 'approved'].includes(data.status)) return <Status app={data} />
  if (data || fresh) return <Form key="form" app={data} />
  return <div className="container-x py-16">{error ? <EmptyState emoji="🌧️" title="We can’t show this now" text={problemText(error)} action={<button className="btn-primary" onClick={refetch}>Try again</button>} /> : <Wait />}</div>
}
export const SellerApplication = () => <LoginGate newcomer path="/sell/register" title="First, you need an account" text="It is free. You use the same account to buy and to sell."><Application /></LoginGate>

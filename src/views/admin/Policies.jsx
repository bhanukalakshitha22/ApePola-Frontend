'use client'
import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, ExternalLink } from 'lucide-react'
import { StaffGate, Tabs } from '@/components/finance'
import { NEWS, Wait } from '@/components/order'
import { PlainText } from '@/components/PlainText'
import { EmptyState, Modal } from '@/components/ui'
import { fmtDate, useApp } from '@/context/AppContext'
import { POLICIES } from '@/lib/policies'
import { Link, useSearchParams } from '@/lib/router'
import { problemText, useAllPoliciesQuery, usePolicyVersionsQuery, usePublishPolicyMutation } from '@/store/api'

const LANGUAGES = [['en', 'English'], ['si', 'සිංහල'], ['ta', 'தமிழ்']]
const texts = (x) => Object.fromEntries(LANGUAGES.map(([l]) => [l, x?.[l] ?? '']))
const toForm = (p, slug) => ({ title: p ? texts(p.title) : texts({ en: POLICIES[slug][0] }), content: texts(p?.content) })
const written = (x) => Object.fromEntries(Object.entries(x).map(([l, t]) => [l, t.trim()]).filter(([, t]) => t))
const toBody = (f) => ({ title: written(f.title), content: written(f.content) })
/** What must be corrected first: [language, sentence] */
function wrong({ title, content }) {
  if (!title.en) return ['en', 'Write the English title.']
  if (!content.en) return ['en', 'Write the English text. People see it when there is no translation.']
  const half = LANGUAGES.find(([l]) => title[l] && !content[l])
  return half && [half[0], `${half[1]}: there is a title, but no text.`]
}

function Editor({ slug, versions, onBack }) {
  const { toast } = useApp()
  const [name, about] = POLICIES[slug]
  const [publish, { isLoading, error, reset }] = usePublishPolicyMutation()
  const [base, setBase] = useState(versions[0]) // the version that this text started from
  const [f, setF] = useState(() => toForm(versions[0], slug))
  const [language, setLanguage] = useState('en')
  const [look, setLook] = useState(false)
  const [ask, setAsk] = useState(false)
  const [old, setOld] = useState(null)
  const [problem, setProblem] = useState('')
  const sent = useRef(false)
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b)
  const changed = !same(toBody(f), toBody(toForm(base, slug)))
  const newer = versions[0] && versions[0].version !== (base?.version ?? 0) ? versions[0] : null
  useEffect(() => {
    if (!changed) return
    const stop = (e) => e.preventDefault()
    window.addEventListener('beforeunload', stop)
    return () => window.removeEventListener('beforeunload', stop)
  }, [changed])
  const set = (part, text) => { setProblem(''); setF((o) => ({ ...o, [part]: { ...o[part], [language]: text } })) }
  const next = (e) => {
    e.preventDefault()
    const no = wrong(toBody(f))
    if (no) { setLook(false); setLanguage(no[0]); return setProblem(no[1]) }
    reset()
    setAsk(true)
  }
  const send = async () => {
    if (sent.current) return
    sent.current = true
    const { data, error: no } = await publish({ slug, ...toBody(f), version: base?.version ?? 0 })
    sent.current = false
    if (no) return
    setBase(data); setF(toForm(data, slug)); setAsk(false)
    toast('Published. People see it in about a minute.')
  }
  return (
    <div className="space-y-5">
      <button className="btn-ghost -ml-3 px-3 py-1.5 text-sm" onClick={() => { if (!changed || window.confirm('Your changes are not published. Leave without them?')) onBack() }}><ArrowLeft size={16} /> All texts</button>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div><h1 className="text-2xl font-extrabold">{name}</h1><p className="text-sm text-slate-500">{about}</p></div>
        {base && <Link to={`/pages/${slug}`} target="_blank" className="btn-outline px-3 py-1.5 text-xs"><ExternalLink size={14} /> See it on the website</Link>}
      </div>
      {newer && <div role="alert" className="space-y-2 rounded-xl bg-sun-50 p-4 text-sm"><p><b>A colleague published version {newer.version}.</b> Your text is still here, but it is not published.</p><div className="flex flex-wrap gap-2"><button className="btn-outline px-3 py-1.5 text-xs" onClick={() => setOld(newer)}>Read version {newer.version}</button><button className="btn-ghost px-3 py-1.5 text-xs" onClick={() => { reset(); setBase(newer) }}>I read it. Go on with my text</button></div></div>}
      <form onSubmit={next} className="card space-y-4 p-5">
        <Tabs label="Language" tabs={LANGUAGES} value={language} onChange={setLanguage} />
        {language !== 'en' && !f.content[language].trim() && <p className="text-sm text-slate-500">Not translated yet. People see the English text.</p>}
        <label className="block"><span className="label">Title</span><input lang={language} maxLength={150} className="input" value={f.title[language]} onChange={(e) => set('title', e.target.value)} /></label>
        <div>
          <div className="mb-1 flex items-center justify-between"><label htmlFor="policy" className="label mb-0">Text</label><button type="button" aria-pressed={look} className="btn-ghost px-3 py-1 text-xs" onClick={() => setLook(!look)}>{look ? 'Write' : 'See how it looks'}</button></div>
          {look ? <div className="min-h-60 rounded-xl p-5 ring-1 ring-slate-200"><PlainText text={f.content[language]} lang={language} /></div>
            : <textarea id="policy" lang={language} rows={18} maxLength={60000} className="input leading-relaxed" value={f.content[language]} onChange={(e) => set('content', e.target.value)} />}
          <p className="mt-1 text-xs text-slate-500">Start a line with <b># </b> for a title, <b>## </b> for a small title, <b>- </b> for a point, or <b>1. </b> for a step. Leave an empty line between paragraphs.</p>
        </div>
        {problem && <p role="alert" className="text-sm font-semibold text-rose-700">{problem}</p>}
        <button disabled={!changed || !!newer} className="btn-primary">Publish…</button>
      </form>
      {versions.length > 0 && (
        <section className="card p-5">
          <h2 className="font-bold">All versions</h2>
          <p className="text-xs text-slate-500">We keep every version, so you always know what people read on a day.</p>
          <ul className="mt-2 divide-y divide-slate-100 text-sm">{versions.map((v, i) => <li key={v.version} data-version={v.version} className="flex items-center gap-3 py-2"><span className="flex-1">Version {v.version} · {fmtDate(v.publishedAt, true)}</span>{i === 0 && <span className="chip bg-brand-50 text-brand-700">On the website</span>}<button className="btn-ghost px-3 py-1 text-xs" onClick={() => setOld(v)}>Read</button></li>)}</ul>
        </section>
      )}
      {ask && (
        <Modal open onClose={() => setAsk(false)} title={`Publish the ${name.toLowerCase().replace('apepola', 'ApePola')} text?`}>
          <div className="space-y-4 text-sm">
            <p>Everyone can read it on the website in about a minute. You cannot delete it, but you can publish a new version at any time.</p>
            {slug === 'seller-terms' && <p className="rounded-xl bg-sun-50 p-3">New sellers accept this version. Sellers who are already here accepted an older one, and we do not ask them again.</p>}
            {error && <p role="alert" className="font-semibold text-rose-700">{problemText(error)}</p>}
            <div className="flex gap-2"><button className="btn-ghost flex-1" onClick={() => setAsk(false)}>Back</button><button disabled={isLoading || !!newer} className="btn-primary flex-1" onClick={send}>Publish</button></div>
          </div>
        </Modal>
      )}
      {old && (
        <Modal open wide onClose={() => setOld(null)} title={`Version ${old.version} · ${fmtDate(old.publishedAt, true)}`}>
          <div className="space-y-6 text-sm">
            {LANGUAGES.filter(([l]) => old.content[l]).map(([l]) => <section key={l}><h4 lang={l} className="mb-3 text-lg font-bold">{old.title[l] || old.title.en}</h4><PlainText text={old.content[l]} lang={l} /></section>)}
            <button className="btn-outline w-full" onClick={() => { if (changed && !window.confirm('This replaces the text that you are writing. Go on?')) return; setF(toForm(old, slug)); setProblem(''); setOld(null) }}>Copy this text into the form</button>
          </div>
        </Modal>
      )}
    </div>
  )
}
const Problem = ({ error, onAgain }) => <EmptyState emoji="🌧️" title="We can’t show this now" text={problemText(error)} action={<button className="btn-primary" onClick={onAgain}>Try again</button>} />
function One({ slug, onBack }) {
  const { currentData, error, refetch } = usePolicyVersionsQuery(slug, NEWS)
  return currentData ? <Editor slug={slug} versions={currentData} onBack={onBack} /> : error ? <Problem error={error} onAgain={refetch} /> : <Wait />
}
function List({ onOpen }) {
  const { data, error, refetch } = useAllPoliciesQuery(undefined, NEWS)
  if (!data) return error ? <Problem error={error} onAgain={refetch} /> : <Wait />
  const page = (slug) => data.find((p) => p.slug === slug)
  return (
    <div className="space-y-5">
      <div><h1 className="text-2xl font-extrabold">Terms and policies</h1><p className="text-sm text-slate-500">The texts at the bottom of the website. A text without a version is not on the website yet.</p></div>
      <ul className="card divide-y divide-slate-100">
        {Object.entries(POLICIES).map(([slug, [name, about]]) => (
          <li key={slug} data-policy={slug} className="flex flex-wrap items-center gap-3 px-5 py-4 text-sm">
            <div className="min-w-0 flex-1 basis-60"><b>{name}</b><div className="text-xs text-slate-500">{about}</div></div>
            {page(slug)?.version ? <span className="text-xs text-slate-500">Version {page(slug).version} · {fmtDate(page(slug).publishedAt)}</span> : <span className="chip bg-sun-100 text-sun-600">Not written yet</span>}
            <button className={`${page(slug)?.version ? 'btn-outline' : 'btn-primary'} px-3 py-1.5 text-xs`} onClick={() => onOpen(slug)}>{page(slug)?.version ? 'Change' : 'Write'}</button>
          </li>
        ))}
      </ul>
    </div>
  )
}
function Policies() {
  const [params, setParams] = useSearchParams()
  const slug = params.get('text')
  return Object.hasOwn(POLICIES, slug ?? '') ? <One key={slug} slug={slug} onBack={() => setParams({})} /> : <List onOpen={(x) => setParams({ text: x })} />
}
export const AdminPolicies = () => <StaffGate role="admin" path="/admin/pages"><Policies /></StaffGate>

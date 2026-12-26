'use client'
// Parts of the seller's product form.
import { useState } from 'react'
import { ArrowLeft, ArrowRight, Check, ImagePlus, Plus, X } from 'lucide-react'
import { LANGS, MAX_PHOTOS, MAX_TIERS, newKey, newOption, tierProblem } from '@/lib/myProduct'
import { shrinkPhoto } from '@/lib/photo'
import { rs } from '@/lib/product'

function Switch({ on, label, onClick }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} onClick={onClick} className="flex items-center gap-2 text-xs font-semibold text-slate-600">
      {on ? 'On' : 'Off'}
      <span className={`relative h-6 w-11 rounded-full transition ${on ? 'bg-brand-600' : 'bg-slate-300'}`}><span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${on ? 'left-[22px]' : 'left-0.5'}`} /></span>
    </button>
  )
}
function Box({ title, hint, action, children }) {
  return (
    <fieldset className="rounded-2xl border border-brand-100 bg-brand-50/40 p-4">
      <legend className="sr-only">{title}</legend>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div><div className="text-sm font-bold text-slate-800">{title}</div><div className="text-xs text-slate-500">{hint}</div></div>
        {action}
      </div>
      {children}
    </fieldset>
  )
}

/** The first photo is the main one. New photos are sent when the seller saves. */
export function PhotoPicker({ photos, onChange }) {
  const [problem, setProblem] = useState('')
  const [reading, setReading] = useState(false)
  const add = async (e) => {
    const files = [...e.target.files]
    e.target.value = '' // so the same photo can be chosen again
    setProblem('')
    setReading(true)
    const ready = await Promise.all(files.slice(0, MAX_PHOTOS - photos.length).map((file) => shrinkPhoto(file).catch(() => null)))
    setReading(false)
    const bad = files.filter((_, i) => ready[i] === null)
    if (bad.length) setProblem(`We cannot read ${bad.map((f) => f.name).join(', ')}. Use a JPG, PNG or WebP photo.`)
    else if (files.length > MAX_PHOTOS - photos.length) setProblem(`A product can have ${MAX_PHOTOS} photos.`)
    onChange((now) => [...now, ...ready.filter(Boolean).map((blob) => ({ key: newKey(), blob, url: URL.createObjectURL(blob) }))].slice(0, MAX_PHOTOS))
  }
  const swap = (i, j) => onChange((now) => now.map((p, n) => (n === i ? now[j] : n === j ? now[i] : p)))
  const small = 'grid h-8 w-8 place-items-center rounded-lg bg-white/90 text-slate-700 shadow-sm hover:text-brand-700'
  return (
    <div>
      <span className="label">Photos</span>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {photos.map((p, i) => (
          <li key={p.key} data-photo className="relative aspect-square overflow-hidden rounded-xl bg-white ring-1 ring-slate-200">
            <img src={p.url} alt={`Photo ${i + 1}`} className="h-full w-full object-cover" />
            {i === 0 && <span className="chip absolute left-2 top-2 bg-brand-600 text-white">Main photo</span>}
            <div className="absolute inset-x-2 bottom-2 flex justify-between">
              <div className="flex gap-1">
                {i > 0 && <button type="button" aria-label={`Move photo ${i + 1} forward`} className={small} onClick={() => swap(i, i - 1)}><ArrowLeft size={15} /></button>}
                {i < photos.length - 1 && <button type="button" aria-label={`Move photo ${i + 1} back`} className={small} onClick={() => swap(i, i + 1)}><ArrowRight size={15} /></button>}
              </div>
              <button type="button" aria-label={`Remove photo ${i + 1}`} className={small} onClick={() => onChange((now) => now.filter((x) => x.key !== p.key))}><X size={15} /></button>
            </div>
          </li>
        ))}
        {photos.length < MAX_PHOTOS && (
          <li>
            <label className="grid aspect-square cursor-pointer place-items-center rounded-xl border-2 border-dashed border-slate-300 bg-white p-2 text-center text-xs font-semibold text-slate-500 focus-within:border-brand-500 hover:border-brand-400">
              <span><ImagePlus size={22} className="mx-auto mb-1" />{reading ? 'One moment…' : 'Add photos'}</span>
              <input type="file" multiple accept="image/jpeg,image/png,image/webp" className="sr-only" disabled={reading} onChange={add} />
            </label>
          </li>
        )}
      </ul>
      <p className="mt-1.5 text-xs text-slate-500">1 to {MAX_PHOTOS} photos. Customers see the main photo first.</p>
      {problem && <p role="alert" className="mt-1.5 text-sm text-rose-700">{problem}</p>}
    </div>
  )
}

const EXAMPLES = { en: ['e.g. Handwoven Reed Basket', 'Description in English'], si: ['උදා: අතින් වියූ පන් කූඩය', 'සිංහලෙන් විස්තරය'], ta: ['எ.கா: கையால் நெய்த கூடை', 'தமிழில் விவரம்'] }
/** Name and description in three languages. ✓ marks a language that has a name. */
export function TextFields({ names, descs, onChange }) {
  const [lang, setLang] = useState(() => LANGS.find(([l]) => names[l])?.[0] ?? 'en')
  const shown = LANGS.find(([l]) => names[l].trim())
  return (
    <div>
      <span className="label">Name and description</span>
      <div className="mb-2 flex flex-wrap items-center gap-1.5">
        {LANGS.map(([code, label]) => <button key={code} type="button" onClick={() => setLang(code)} aria-pressed={lang === code} className={`chip transition ${lang === code ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-brand-50'}`}>{label}{names[code].trim() && <Check size={12} aria-label="written" />}</button>)}
      </div>
      <input aria-label="Product name" maxLength={120} className="input bg-white" lang={lang} placeholder={EXAMPLES[lang][0]} value={names[lang]} onChange={(e) => onChange({ names: { ...names, [lang]: e.target.value } })} />
      <textarea aria-label="Description" rows={5} maxLength={5000} className="input mt-2 bg-white" lang={lang} placeholder={EXAMPLES[lang][1]} value={descs[lang]} onChange={(e) => onChange({ descs: { ...descs, [lang]: e.target.value } })} />
      <p className="mt-1.5 text-xs text-slate-500">{shown && !names[lang].trim() ? `Empty: customers see your ${shown[1]} text.` : 'One language is enough. With more languages, more people find you on Google.'}</p>
    </div>
  )
}

/** Sizes, colours and so on, each with its own stock. Without options there is one row and no name. */
export function OptionsEditor({ form, counted, onChange }) {
  const { hasOptions, options } = form
  const set = (key, patch) => onChange({ options: options.map((o) => (o.key === key ? { ...o, ...patch } : o)) })
  const number = (o, key, label, props) => <label className="block min-w-0"><span className="label">{label}</span><input type="number" min="0" max="1000000" className="input bg-white" value={o[key]} onChange={(e) => set(o.key, { [key]: e.target.value })} {...props} /></label>
  const stock = (o) => counted && (o.id ? <div className="min-w-0"><span className="label">In stock</span><div className="py-2.5 text-sm font-bold">{o.stock}</div></div> : number(o, 'stock', 'In stock', { required: true }))
  const low = (o) => counted && number(o, 'low', 'Tell me below', { placeholder: 'Never' })
  const saved = options.some((o) => o.id)
  return (
    <Box title="Sizes, colours or other options" hint={hasOptions ? 'Every option has its own stock. Leave its price empty to use the normal price.' : 'Switch this on when customers can choose, for example Small or Large.'} action={<Switch on={hasOptions} label="Options" onClick={() => onChange({ hasOptions: !hasOptions })} />}>
      {hasOptions ? (
        <div className="mt-4 space-y-3">
          <label className="block sm:max-w-xs"><span className="label">What can customers choose?</span><input required maxLength={40} className="input bg-white" placeholder="e.g. Size" value={form.optionName} onChange={(e) => onChange({ optionName: e.target.value })} /></label>
          {options.map((o, i) => (
            <div key={o.key} data-option className="grid grid-cols-2 items-end gap-3 rounded-xl bg-white p-3 ring-1 ring-slate-200 sm:grid-cols-[2fr_1fr_1fr_1fr_auto]">
              <label className="col-span-2 block min-w-0 sm:col-span-1"><span className="label">Option {i + 1}</span><input required maxLength={60} className="input bg-white" placeholder={['e.g. Small', 'e.g. Large'][i] ?? ''} value={o.name} onChange={(e) => set(o.key, { name: e.target.value })} /></label>
              {number(o, 'price', 'Own price (Rs.)', { min: 1, max: 10000000, step: '0.01', placeholder: form.discountPrice || form.price })}{stock(o)}{low(o)}
              <button type="button" disabled={options.length < 2} aria-label={`Remove option ${i + 1}`} className="btn-ghost p-2.5 hover:text-rose-600 disabled:opacity-30" onClick={() => onChange({ options: options.filter((x) => x.key !== o.key) })}><X size={16} /></button>
            </div>
          ))}
          <button type="button" disabled={options.length >= 50} onClick={() => onChange({ options: [...options, newOption()] })} className="btn-outline px-3 py-1.5 text-xs"><Plus size={14} /> Add option</button>
        </div>
      ) : counted && <div className="mt-4 grid grid-cols-2 gap-3 sm:max-w-sm">{stock(options[0])}{low(options[0])}</div>}
      {counted && <p className="mt-3 text-xs text-slate-500">“Tell me below”: we send you a message when the stock is under this number.{saved && ' To change a stock number, use the Inventory page.'}</p>}
      {!counted && <p className="mt-3 text-xs text-slate-500">You make this after the order, so we do not count stock.</p>}
      {saved && (hasOptions || options.length > 1) && <p className="mt-1 text-xs text-slate-500">{hasOptions ? 'When you remove an option, its stock goes too.' : `Only the stock of “${options[0].name}” stays (${options[0].stock}). The other options go.`}</p>}
    </Box>
  )
}

export function TierEditor({ form, onChange }) {
  const { tiers, tiersOn } = form
  const base = +(form.discountPrice || form.price) || 0
  const set = (i, patch) => onChange({ tiers: tiers.map((x, n) => (n === i ? { ...x, ...patch } : x)) })
  // Removing the last price switches quantity prices off.
  const remove = (i) => onChange({ tiers: tiers.filter((_, n) => n !== i), tiersOn: tiers.length > 1 })
  const toggle = () => onChange({ tiersOn: !tiersOn, tiers: !tiersOn && !tiers.length ? [{ min: '', price: '' }] : tiers })
  const saved = tiers.filter((x) => x.min !== '' && x.price !== '').length
  const problem = tiers.every((x) => x.min !== '' && x.price !== '') ? tierProblem(form) : null
  const columns = 'grid grid-cols-[1fr_1fr_3.5rem_2rem] items-center gap-2'
  return (
    <Box title="Quantity prices" hint="A lower price when customers buy more. Example: Rs. 1,000 each, Rs. 900 from 10, Rs. 800 from 50." action={<Switch on={tiersOn} label="Quantity prices" onClick={toggle} />}>
      {!tiersOn && saved > 0 && <p className="mt-2 text-xs text-slate-500">Not used now. Your {saved} saved quantity {saved === 1 ? 'price comes' : 'prices come'} back when you switch this on.</p>}
      {tiersOn && !base && <p className="mt-2 text-xs text-slate-500">Enter the normal price first.</p>}
      {tiersOn && base > 0 && (
        <div className="mt-4 space-y-2">
          <div className={`${columns} text-xs font-semibold text-slate-500`}><span>From quantity</span><span>Price for one (Rs.)</span><span className="text-center">Discount</span><span /></div>
          <div className={`${columns} px-3 text-sm text-slate-500`}><span>{+form.minQty || 1}</span><span>{rs(base)}</span><span className="text-center">—</span><span /></div>
          {tiers.map((x, i) => {
            const bad = problem?.row === i ? 'border-rose-400' : ''
            return (
              <div key={i} className={columns}>
                <input aria-label={`From quantity, price ${i + 1}`} type="number" min="2" required className={`input bg-white ${bad}`} placeholder={String([10, 50, 100, 250, 500][i])} value={x.min} onChange={(e) => set(i, { min: e.target.value })} />
                <input aria-label={`Price for one, price ${i + 1}`} type="number" min="1" step="0.01" required className={`input bg-white ${bad}`} value={x.price} onChange={(e) => set(i, { price: e.target.value })} />
                <span className="text-center text-sm font-bold text-brand-700">{+x.price > 0 && +x.price < base ? `${Math.round(100 - (x.price / base) * 100)}%` : '—'}</span>
                <button type="button" aria-label={`Remove quantity price ${i + 1}`} className="btn-ghost p-2 hover:text-rose-600" onClick={() => remove(i)}><X size={15} /></button>
              </div>
            )
          })}
          {problem && <p role="alert" className="text-xs font-medium text-rose-600">{problem.text}</p>}
          <button type="button" disabled={tiers.length >= MAX_TIERS} onClick={() => onChange({ tiers: [...tiers, { min: '', price: '' }] })} className="btn-outline px-3 py-1.5 text-xs"><Plus size={14} /> Add quantity price</button>
        </div>
      )}
    </Box>
  )
}

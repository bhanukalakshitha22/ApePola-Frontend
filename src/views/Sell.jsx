'use client'
import { useState } from 'react'
import { Link, useNavigate } from '@/lib/router'
import {
  ArrowRight, BadgeCheck, Store, Wallet, Truck, Megaphone, Languages, HandHelping, Check, Upload, User, Building2, Home, FileText, MapPin, Landmark, ShieldCheck, Clock, PartyPopper, ChevronLeft,
} from 'lucide-react'
import { useApp } from '@/context/AppContext'
import { categories, provinces, districtsOf, townsOf } from '@/data/catalog'
import { PlanCards, PlanComparison } from '@/components/plans'

export function SellLanding() {
  const features = [
    { icon: Store, t: 'Your own digital storefront', d: 'A shareable shop page with your story, products and reviews — no rent.' },
    { icon: Wallet, t: 'Secure payments', d: 'Card, LankaQR and bank transfer, all recorded for you.' },
    { icon: Truck, t: 'Flexible delivery', d: 'Deliver in your own area, book a third-party courier for islandwide orders, or let customers pick up.' },
    { icon: Megaphone, t: 'Centralized marketing', d: 'Featured placements, seasonal campaigns and social sharing tools.' },
    { icon: Languages, t: 'Sinhala, Tamil & English', d: 'Manage your shop in the language you\'re most comfortable with.' },
    { icon: HandHelping, t: 'Assisted onboarding', d: 'Field agents help you register, photograph and list your products.' },
  ]
  return (
    <>
      <section className="relative overflow-hidden bg-gradient-to-br from-brand-700 via-brand-600 to-brand-800">
        <div className="leaf-pattern absolute inset-0" />
        <div className="container-x relative grid items-center gap-10 py-20 lg:grid-cols-2">
          <div>
            <span className="chip bg-sun-400 text-brand-950">For farmers · artisans · home businesses</span>
            <h1 className="mt-5 text-4xl font-extrabold leading-tight text-white sm:text-5xl">Grow your business<br /><span className="text-sun-300">without a physical shop.</span></h1>
            <p className="mt-5 max-w-lg text-lg text-brand-50/90">Join 1,280+ local entrepreneurs selling directly to customers across Sri Lanka. Registration is free, with no monthly fee on the Standard plan.</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/sell/register" className="btn-sun px-6 py-3 text-base">Register now — free <ArrowRight size={17} /></Link>
              <a href="#pricing" className="btn rounded-xl border border-white/25 px-6 py-3 text-base text-white hover:bg-white/10">See plans & commission</a>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            {[['0', 'Registration fee'], ['48 hrs', 'Verification time'], ['5–8%', 'Commission on retail sales'], ['3 days', 'Payout after you ask (working days)']].map(([n, l]) => (
              <div key={l} className="rounded-2xl bg-white/10 p-6 ring-1 ring-white/15 backdrop-blur">
                <div className="text-3xl font-extrabold text-sun-300">{n}</div>
                <div className="mt-1 text-sm text-brand-50">{l}</div>
              </div>
            ))}
          </div>
        </div>
      </section>
      <section className="container-x py-16">
        <h2 className="text-center text-3xl font-extrabold text-slate-900">Everything you need to sell online</h2>
        <div className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {features.map(({ icon: Icon, t, d }) => (
            <div key={t} className="card p-6 transition hover:-translate-y-1 hover:shadow-lg">
              <div className="grid h-12 w-12 place-items-center rounded-xl bg-brand-50 text-brand-700"><Icon size={22} /></div>
              <h3 className="mt-4 font-bold text-slate-800">{t}</h3>
              <p className="mt-1 text-sm text-slate-500">{d}</p>
            </div>
          ))}
        </div>
      </section>
      <section id="pricing" className="bg-sun-50 py-16">
        <div className="container-x">
          <h2 className="text-center text-3xl font-extrabold text-slate-900">Simple, fair pricing</h2>
          <p className="mt-2 text-center text-slate-500">Sell for free as long as you like. Upgrade to Business to trade with other businesses.</p>
          <div className="mt-10 space-y-8">
            <PlanCards action={(p) => <Link to="/sell/register" className={`w-full ${p.b2b ? 'btn-outline' : 'btn-primary'}`}>{p.b2b ? 'Choose Business' : 'Start free'}</Link>} />
            <PlanComparison />
          </div>
        </div>
      </section>
    </>
  )
}

const STEPS = ['Business type', 'Your details', 'Categories', 'Documents', 'Location & delivery', 'Bank account', 'Review']

export function SellerRegistration() {
  const { toast } = useApp()
  const navigate = useNavigate()
  const [step, setStep] = useState(0)
  const [done, setDone] = useState(false)
  const [data, setData] = useState({ type: 'individual', name: '', owner: '', nic: '', phone: '', email: '', br: '', cats: [], docs: {}, province: 'Sabaragamuwa', district: 'Ratnapura', town: 'Kuruwita', address: '', bank: 'Bank of Ceylon', branch: '', acc: '', accName: '', terms: false, assisted: false, dSeller: true, dCourier: true, dPickup: true })
  const set = (k, v) => setData((d) => ({ ...d, [k]: v }))
  const next = () => setStep((s) => Math.min(s + 1, STEPS.length - 1))
  const back = () => setStep((s) => Math.max(s - 1, 0))

  if (done)
    return (
      <div className="container-x max-w-2xl py-16 text-center">
        <div className="mx-auto grid h-20 w-20 place-items-center rounded-full bg-sun-100"><PartyPopper size={40} className="text-sun-600" /></div>
        <h1 className="mt-6 text-3xl font-extrabold">Application submitted!</h1>
        <p className="mt-2 text-slate-500">Reference <b>APP-2026-0418</b>. Our team will verify your documents within 48 hours. We'll notify you by SMS in your preferred language.</p>
        <div className="card mx-auto mt-8 max-w-md p-6 text-left">
          <div className="mb-4 font-bold">Approval status</div>
          {[['Application submitted', true], ['Document verification', false], ['Field verification (if required)', false], ['Storefront activated', false]].map(([l, ok], i) => (
            <div key={l} className="flex items-center gap-3 py-2">
              <span className={`grid h-7 w-7 place-items-center rounded-full text-xs font-bold ${ok ? 'bg-brand-600 text-white' : i === 1 ? 'bg-sun-400 text-brand-950' : 'bg-slate-100 text-slate-400'}`}>{ok ? <Check size={14} /> : i === 1 ? <Clock size={13} /> : i + 1}</span>
              <span className={ok || i === 1 ? 'font-medium text-slate-800' : 'text-slate-400'}>{l}</span>
            </div>
          ))}
        </div>
        <div className="mt-8 flex justify-center gap-3"><Link to="/seller" className="btn-primary">Preview seller portal</Link><Link to="/" className="btn-outline">Back to home</Link></div>
      </div>
    )

  const docList = data.type === 'business' ? ['Business registration (BR) certificate', 'NIC of owner', 'Bank statement / passbook'] : ['NIC (front & back)', 'Bank passbook', 'Grama Niladhari certificate (optional)']

  return (
    <div className="bg-slate-50/60">
      <div className="container-x max-w-4xl py-10">
        <h1 className="text-3xl font-extrabold text-slate-900">Register as an entrepreneur</h1>
        <p className="mt-1 text-slate-500">Takes about 10 minutes. You can save and continue later.</p>

        <div className="no-scrollbar mt-8 flex gap-2 overflow-x-auto pb-1">
          {STEPS.map((s, i) => (
            <button key={s} onClick={() => i < step && setStep(i)} className={`flex shrink-0 items-center gap-2 rounded-full px-3 py-1.5 text-xs font-semibold ${i === step ? 'bg-brand-600 text-white' : i < step ? 'bg-brand-100 text-brand-700' : 'bg-white text-slate-400 ring-1 ring-slate-200'}`}>
              <span className={`grid h-5 w-5 place-items-center rounded-full ${i === step ? 'bg-sun-400 text-brand-950' : i < step ? 'bg-brand-600 text-white' : 'bg-slate-100'}`}>{i < step ? <Check size={11} /> : i + 1}</span>{s}
            </button>
          ))}
        </div>
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-200"><div className="h-full rounded-full bg-gradient-to-r from-brand-500 to-sun-400 transition-all" style={{ width: `${((step + 1) / STEPS.length) * 100}%` }} /></div>

        <div className="card mt-6 p-6 sm:p-8">
          {step === 0 && (
            <div>
              <h2 className="text-xl font-bold">How do you sell?</h2>
              <div className="mt-5 grid gap-4 md:grid-cols-3">
                {[['individual', 'Individual entrepreneur', 'Farmers, artisans & self-employed', User], ['home', 'Home-based business', 'Cooking, crafts or sewing at home', Home], ['business', 'Registered business', 'Holds a BR certificate', Building2]].map(([k, t, d, Icon]) => (
                  <button key={k} onClick={() => set('type', k)} className={`rounded-2xl border-2 p-5 text-left transition ${data.type === k ? 'border-brand-500 bg-brand-50' : 'border-slate-200 hover:border-brand-200'}`}>
                    <Icon className={data.type === k ? 'text-brand-600' : 'text-slate-400'} />
                    <div className="mt-3 font-bold">{t}</div>
                    <div className="text-xs text-slate-500">{d}</div>
                  </button>
                ))}
              </div>
              <label className="mt-6 flex items-start gap-3 rounded-xl bg-sun-50 p-4 text-sm ring-1 ring-sun-200">
                <input type="checkbox" checked={data.assisted} onChange={(e) => set('assisted', e.target.checked)} className="mt-0.5 accent-brand-600" />
                <span><b>I'm registering on behalf of an entrepreneur</b> (field agent / assisted registration). The entrepreneur will confirm via SMS OTP.</span>
              </label>
            </div>
          )}
          {step === 1 && (
            <div className="grid gap-4 sm:grid-cols-2">
              <h2 className="text-xl font-bold sm:col-span-2">Personal & business information</h2>
              <div className="sm:col-span-2"><label className="label">Store / business name</label><input className="input" value={data.name} onChange={(e) => set('name', e.target.value)} placeholder="e.g. Village Craft House" /></div>
              <div><label className="label">Owner full name</label><input className="input" value={data.owner} onChange={(e) => set('owner', e.target.value)} /></div>
              <div><label className="label">NIC number</label><input className="input" value={data.nic} onChange={(e) => set('nic', e.target.value)} placeholder="199012345678" /></div>
              <div><label className="label">Mobile number</label><input className="input" value={data.phone} onChange={(e) => set('phone', e.target.value)} placeholder="077 123 4567" /></div>
              <div><label className="label">Email (optional)</label><input className="input" value={data.email} onChange={(e) => set('email', e.target.value)} /></div>
              {data.type === 'business' && <div className="sm:col-span-2"><label className="label">Business registration number</label><input className="input" value={data.br} onChange={(e) => set('br', e.target.value)} placeholder="PV 00123456" /></div>}
              <div className="sm:col-span-2"><label className="label">Tell customers your story</label><textarea className="input" rows={3} placeholder="What do you make or grow? How did you start?" /></div>
            </div>
          )}
          {step === 2 && (
            <div>
              <h2 className="text-xl font-bold">What do you sell?</h2>
              <p className="text-sm text-slate-500">Choose one or more categories.</p>
              <div className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-4">
                {categories.map((c) => {
                  const on = data.cats.includes(c.id)
                  return (
                    <button key={c.id} onClick={() => set('cats', on ? data.cats.filter((x) => x !== c.id) : [...data.cats, c.id])} className={`relative rounded-2xl border-2 p-4 text-left transition ${on ? 'border-brand-500 bg-brand-50' : 'border-slate-200 hover:border-brand-200'}`}>
                      {on && <Check size={16} className="absolute right-3 top-3 text-brand-600" />}
                      <div className="text-3xl">{c.emoji}</div>
                      <div className="mt-2 text-sm font-semibold">{c.name}</div>
                    </button>
                  )
                })}
              </div>
              <p className="mt-4 rounded-xl bg-slate-50 p-3 text-xs text-slate-500">Restricted items (medicines, alcohol, tobacco, wildlife products) cannot be sold. Food producers may be asked for a PHI certificate.</p>
            </div>
          )}
          {step === 3 && (
            <div>
              <h2 className="text-xl font-bold">Identity & supporting documents</h2>
              <p className="text-sm text-slate-500">Clear photos taken with your phone are fine.</p>
              <div className="mt-5 space-y-3">
                {docList.map((d) => (
                  <label key={d} className={`flex cursor-pointer items-center gap-4 rounded-xl border-2 border-dashed p-4 transition ${data.docs[d] ? 'border-brand-400 bg-brand-50' : 'border-slate-200 hover:border-brand-300'}`}>
                    <div className={`grid h-11 w-11 place-items-center rounded-xl ${data.docs[d] ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-400'}`}>{data.docs[d] ? <Check size={18} /> : <FileText size={18} />}</div>
                    <div className="flex-1"><div className="font-semibold text-slate-800">{d}</div><div className="text-xs text-slate-500">{data.docs[d] || 'JPG, PNG or PDF · max 5 MB'}</div></div>
                    <span className="btn-outline px-3 py-1.5 text-xs"><Upload size={14} /> {data.docs[d] ? 'Replace' : 'Upload'}</span>
                    <input type="file" className="hidden" onChange={(e) => set('docs', { ...data.docs, [d]: e.target.files[0]?.name })} />
                  </label>
                ))}
              </div>
            </div>
          )}
          {step === 4 && (
            <div className="grid gap-4 sm:grid-cols-3">
              <h2 className="text-xl font-bold sm:col-span-3">Pickup location & delivery</h2>
              <div><label className="label">Province</label><select className="input" value={data.province} onChange={(e) => { set('province', e.target.value); set('district', districtsOf(e.target.value)[0]); set('town', '') }}>{provinces.map((p) => <option key={p}>{p}</option>)}</select></div>
              <div><label className="label">District</label><select className="input" value={data.district} onChange={(e) => { set('district', e.target.value); set('town', '') }}>{districtsOf(data.province).map((d) => <option key={d}>{d}</option>)}</select></div>
              <div><label className="label">Town / village</label><select className="input" value={data.town} onChange={(e) => set('town', e.target.value)}><option value="">Select</option>{townsOf(data.province, data.district).map((t) => <option key={t}>{t}</option>)}</select></div>
              <div className="sm:col-span-3"><label className="label">Pickup address</label><input className="input" value={data.address} onChange={(e) => set('address', e.target.value)} placeholder="House no, road, landmark" /></div>
              <div className="sm:col-span-3">
                <label className="label">How will you deliver? (choose any — you can change this later)</label>
                <div className="grid gap-3 md:grid-cols-3">
                  {[['dSeller', '🛵', 'I deliver myself', 'Within my own district / nearby'], ['dCourier', '🚚', 'Third-party courier', 'For islandwide orders'], ['dPickup', '🏪', 'Customer self-pickup', 'From the address above']].map(([k, icon, t, d]) => (
                    <label key={k} className={`flex cursor-pointer items-start gap-3 rounded-xl border-2 p-3 transition ${data[k] ? 'border-brand-500 bg-brand-50' : 'border-slate-200'}`}>
                      <input type="checkbox" checked={!!data[k]} onChange={(e) => set(k, e.target.checked)} className="mt-1 accent-brand-600" />
                      <span><span className="block text-sm font-semibold">{icon} {t}</span><span className="text-xs text-slate-500">{d}</span></span>
                    </label>
                  ))}
                </div>
              </div>
              <div className="relative grid h-48 place-items-center overflow-hidden rounded-2xl bg-gradient-to-br from-brand-100 via-lime-50 to-sun-100 sm:col-span-3">
                <div className="leaf-pattern absolute inset-0 opacity-60" />
                <div className="relative text-center"><MapPin size={36} className="mx-auto fill-sun-400 text-brand-700" /><div className="mt-1 text-sm font-semibold text-brand-800">{data.town || data.district}, {data.district}</div><div className="text-xs text-brand-700/70">Drag pin to set exact pickup point (map in Phase 2)</div></div>
              </div>
            </div>
          )}
          {step === 5 && (
            <div className="grid gap-4 sm:grid-cols-2">
              <h2 className="text-xl font-bold sm:col-span-2">Where should we send your earnings?</h2>
              <div><label className="label">Bank</label><select className="input" value={data.bank} onChange={(e) => set('bank', e.target.value)}>{['Bank of Ceylon', "People's Bank", 'Commercial Bank', 'Sampath Bank', 'HNB', 'Regional Development Bank'].map((b) => <option key={b}>{b}</option>)}</select></div>
              <div><label className="label">Branch</label><input className="input" value={data.branch} onChange={(e) => set('branch', e.target.value)} /></div>
              <div><label className="label">Account number</label><input className="input" value={data.acc} onChange={(e) => set('acc', e.target.value)} /></div>
              <div><label className="label">Account holder name</label><input className="input" value={data.accName} onChange={(e) => set('accName', e.target.value)} /></div>
              <div className="flex items-center gap-2 rounded-xl bg-brand-50 p-3 text-xs text-brand-800 sm:col-span-2"><ShieldCheck size={16} /> Bank details are encrypted and only visible to the finance team.</div>
            </div>
          )}
          {step === 6 && (
            <div>
              <h2 className="text-xl font-bold">Review & submit</h2>
              <dl className="mt-5 grid gap-x-8 gap-y-3 text-sm sm:grid-cols-2">
                {[['Business type', { individual: 'Individual entrepreneur', home: 'Home-based business', business: 'Registered business' }[data.type]], ['Store name', data.name || '—'], ['Owner', data.owner || '—'], ['Mobile', data.phone || '—'], ['Categories', data.cats.map((c) => categories.find((x) => x.id === c).name).join(', ') || '—'], ['Documents', `${Object.values(data.docs).filter(Boolean).length} uploaded`], ['Location', `${data.town || '—'}, ${data.district}`], ['Delivery', [data.dSeller && 'Own delivery', data.dCourier && 'Courier', data.dPickup && 'Self-pickup'].filter(Boolean).join(', ') || '—'], ['Bank', `${data.bank} ${data.acc ? '· ****' + data.acc.slice(-4) : ''}`]].map(([k, v]) => (
                  <div key={k} className="flex justify-between border-b border-slate-100 pb-2"><dt className="text-slate-500">{k}</dt><dd className="text-right font-medium">{v}</dd></div>
                ))}
              </dl>
              <label className="mt-6 flex items-start gap-3 text-sm text-slate-600"><input type="checkbox" checked={data.terms} onChange={(e) => set('terms', e.target.checked)} className="mt-0.5 accent-brand-600" /> I accept the ApePola marketplace terms, commission policy and product quality guidelines.</label>
            </div>
          )}

          <div className="mt-8 flex justify-between border-t border-slate-100 pt-6">
            <button onClick={step ? back : () => navigate('/sell')} className="btn-ghost"><ChevronLeft size={16} /> {step ? 'Back' : 'Cancel'}</button>
            {step < STEPS.length - 1 ? (
              <button onClick={next} className="btn-primary px-6">Continue <ArrowRight size={16} /></button>
            ) : (
              <button disabled={!data.terms} onClick={() => { setDone(true); toast('Application submitted for verification') }} className="btn-sun px-6">Submit application <BadgeCheck size={16} /></button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

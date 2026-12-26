'use client'
import { Link } from '@/lib/router'
import { ArrowRight, Store, Wallet, Truck, Megaphone, Languages, HandHelping } from 'lucide-react'
import { PlanCards, PlanComparison } from '@/components/plans'

export function SellLanding({ plans }) {
  const features = [
    { icon: Store, t: 'Your own digital storefront', d: 'A shareable shop page with your story, products and reviews — no rent.' },
    { icon: Wallet, t: 'Secure payments', d: 'Card, LankaQR and bank transfer, all recorded for you.' },
    { icon: Truck, t: 'Flexible delivery', d: 'Deliver in your own area, book a third-party courier for islandwide orders, or let customers pick up.' },
    { icon: Megaphone, t: 'Centralized marketing', d: 'Featured placements, seasonal campaigns and social sharing tools.' },
    { icon: Languages, t: 'Sinhala, Tamil & English', d: 'Manage your shop in the language you\'re most comfortable with.' },
    { icon: HandHelping, t: 'Assisted onboarding', d: 'Not sure about a form? Our team can fill it in with you.' },
  ]
  return (
    <>
      <section className="relative overflow-hidden bg-gradient-to-br from-brand-700 via-brand-600 to-brand-800">
        <div className="leaf-pattern absolute inset-0" />
        <div className="container-x relative grid items-center gap-10 py-20 lg:grid-cols-2">
          <div>
            <span className="chip bg-sun-400 text-brand-950">For farmers · artisans · home businesses</span>
            <h1 className="mt-5 text-4xl font-extrabold leading-tight text-white sm:text-5xl">Grow your business<br /><span className="text-sun-300">without a physical shop.</span></h1>
            <p className="mt-5 max-w-lg text-lg text-brand-50/90">Sell directly to customers across Sri Lanka. Registration is free, with no monthly fee on the Standard plan.</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/sell/register" className="btn-sun px-6 py-3 text-base">Register now — free <ArrowRight size={17} /></Link>
              <a href="#pricing" className="btn rounded-xl border border-white/25 px-6 py-3 text-base text-white hover:bg-white/10">See plans & commission</a>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            {[['0', 'Registration fee'], ['25', 'Districts: join from anywhere'], ['5–8%', 'Commission on retail sales'], ['3 days', 'Payout after you ask (working days)']].map(([n, l]) => (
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
            <PlanCards known={plans} action={(p) => <Link to="/sell/register" className={`w-full ${p.b2b ? 'btn-outline' : 'btn-primary'}`}>{p.b2b ? 'Choose Business' : 'Start free'}</Link>} />
            <PlanComparison known={plans} />
          </div>
        </div>
      </section>
    </>
  )
}

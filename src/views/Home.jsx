'use client'
import { useState, useMemo } from 'react'
import { Link, useNavigate } from '@/lib/router'
import {
  Search, MapPin, ArrowRight, BadgeCheck, Truck, Wallet, Users, Sprout, Store, ShieldCheck, Smartphone, HandHeart, Languages,
  CreditCard, QrCode, Landmark, Banknote, PackageCheck, Star, Quote, Sparkles, ChevronRight, Leaf,
} from 'lucide-react'
import { VerifiedTick } from '@/components/verification'
import { useReviews } from '@/context/ReviewsContext'
import { useApp, money } from '@/context/AppContext'
import { byFairScore, categories, products, sellers, banners, testimonials, provinces, districtsOf, sellerById } from '@/data/catalog'
import { ProductCard, StoreCard, SectionHeader, Stars, Thumb } from '@/components/ui'

function Hero() {
  const { t } = useApp()
  const navigate = useNavigate()
  const [q, setQ] = useState('')
  const [district, setDistrict] = useState('')

  const go = (e) => {
    e.preventDefault()
    const params = new URLSearchParams()
    if (q) params.set('q', q)
    if (district) params.set('district', district)
    navigate(`/shop?${params}`)
  }

  return (
    <section className="relative overflow-hidden bg-gradient-to-br from-brand-700 via-brand-600 to-brand-800">
      <div className="leaf-pattern absolute inset-0" />
      <div className="absolute -right-32 -top-32 h-[28rem] w-[28rem] rounded-full bg-sun-400/20 blur-3xl" />
      <div className="absolute -bottom-40 -left-20 h-96 w-96 rounded-full bg-brand-300/20 blur-3xl" />

      <div className="container-x relative grid items-center gap-12 py-16 lg:grid-cols-2 lg:py-24">
        <div className="animate-fade-up">
          <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 text-xs font-semibold text-sun-200 ring-1 ring-white/20">
            <Sparkles size={14} /> Sri Lanka's marketplace for local entrepreneurs
          </span>
          <h1 className="mt-6 text-4xl font-extrabold leading-[1.1] tracking-tight text-white sm:text-5xl lg:text-6xl">
            {t('heroTitle1')}
            <br />
            <span className="relative inline-block text-sun-300">
              {t('heroTitle2')}
              <svg className="absolute -bottom-2 left-0 w-full" viewBox="0 0 300 12" preserveAspectRatio="none"><path d="M2 9c60-6 180-8 296-3" stroke="#fdc520" strokeWidth="4" fill="none" strokeLinecap="round" /></svg>
            </span>
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-brand-50/90">{t('heroSub')}</p>

          <form onSubmit={go} className="mt-8 flex flex-col gap-2 rounded-2xl bg-white p-2 shadow-2xl shadow-brand-950/30 sm:flex-row">
            <div className="relative flex-1">
              <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Baskets, kithul, carrots, batik…" className="w-full rounded-xl py-3 pl-10 pr-3 text-sm outline-none" />
            </div>
            <div className="relative sm:w-48 sm:border-l sm:border-slate-100">
              <MapPin size={17} className="absolute left-3 top-1/2 -translate-y-1/2 text-brand-600" />
              <select value={district} onChange={(e) => setDistrict(e.target.value)} className="w-full appearance-none rounded-xl bg-transparent py-3 pl-9 pr-3 text-sm text-slate-700 outline-none">
                <option value="">All of Sri Lanka</option>
                {districtsOf().map((d) => <option key={d}>{d}</option>)}
              </select>
            </div>
            <button className="btn-sun px-6 py-3">Search</button>
          </form>

          <div className="mt-6 flex flex-wrap items-center gap-2 text-sm text-brand-100">
            <span className="text-brand-200">Popular:</span>
            {['Kithul treacle', 'Reed basket', 'Buffalo curd', 'Cinnamon', 'Batik'].map((x) => (
              <Link key={x} to={`/shop?q=${encodeURIComponent(x.split(' ')[0])}`} className="rounded-full bg-white/10 px-3 py-1 text-xs font-medium ring-1 ring-white/15 hover:bg-white/20">{x}</Link>
            ))}
          </div>

          <div className="mt-10 grid max-w-lg grid-cols-3 gap-6 border-t border-white/15 pt-8">
            {[['1,280+', 'Entrepreneurs'], ['25', 'Districts reached'], ['18k+', 'Happy customers']].map(([n, l]) => (
              <div key={l}>
                <div className="text-2xl font-extrabold text-white sm:text-3xl">{n}</div>
                <div className="text-xs text-brand-200 sm:text-sm">{l}</div>
              </div>
            ))}
          </div>
        </div>

        {/* visual collage */}
        <div className="relative hidden h-[520px] lg:block">
          <div className="absolute left-10 top-6 w-72 rotate-[-4deg] animate-float">
            <StorefrontMock />
          </div>
          <div className="absolute right-0 top-24 w-56 rotate-[5deg] animate-float [animation-delay:1.5s]">
            <MiniProduct id="p15" />
          </div>
          <div className="absolute bottom-6 left-24 w-56 rotate-[3deg] animate-float [animation-delay:.8s]">
            <MiniProduct id="p4" />
          </div>
          <div className="absolute bottom-24 right-8 animate-float [animation-delay:2.2s]">
            <div className="card flex items-center gap-3 px-4 py-3">
              <div className="grid h-10 w-10 place-items-center rounded-full bg-brand-100 text-brand-700"><PackageCheck size={20} /></div>
              <div>
                <div className="text-xs text-slate-500">Order ORD-24117-B</div>
                <div className="text-sm font-bold text-slate-800">Out for delivery 🚚</div>
              </div>
            </div>
          </div>
          <div className="absolute right-20 top-0 animate-float [animation-delay:3s]">
            <div className="flex items-center gap-2 rounded-full bg-sun-400 px-4 py-2 text-sm font-bold text-brand-950 shadow-lg">
              <BadgeCheck size={16} /> Verified seller
            </div>
          </div>
        </div>
      </div>
      <svg className="relative block w-full text-white" viewBox="0 0 1440 60" preserveAspectRatio="none" height="40"><path fill="currentColor" d="M0,40 C360,80 1080,0 1440,40 L1440,60 L0,60 Z" /></svg>
    </section>
  )
}

function StorefrontMock() {
  const s = sellerById('s1')
  const items = products.filter((p) => p.sellerId === 's1')
  return (
    <div className="card overflow-hidden shadow-2xl shadow-brand-950/30">
      <div className={`h-16 bg-gradient-to-r ${s.cover}`} />
      <div className="px-4 pb-4">
        <div className="-mt-7 grid h-12 w-12 place-items-center rounded-xl border-4 border-white bg-white text-2xl shadow">{s.emoji}</div>
        <div className="mt-2 flex items-center gap-1 text-sm font-bold">{s.name} <VerifiedTick id={s.id} size={14} /></div>
        <div className="flex items-center gap-1 text-[11px] text-slate-500"><MapPin size={10} /> {s.district}, Sri Lanka</div>
        <div className="mt-3 grid grid-cols-3 gap-2">
          {items.map((p) => (
            <div key={p.id} className="overflow-hidden rounded-lg border border-slate-100">
              <Thumb emoji={p.emoji} bg={p.bg} className="h-14" size="text-2xl" />
              <div className="p-1.5">
                <div className="truncate text-[10px] font-medium text-slate-600">{p.name.split(' ').slice(-2).join(' ')}</div>
                <div className="text-[11px] font-bold text-brand-700">{money(p.price)}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

function MiniProduct({ id }) {
  const p = products.find((x) => x.id === id)
  const s = sellerById(p.sellerId)
  const { statsOfProduct } = useReviews()
  return (
    <div className="card overflow-hidden shadow-2xl shadow-brand-950/30">
      <Thumb emoji={p.emoji} bg={p.bg} className="h-28" size="text-5xl" />
      <div className="p-3">
        <div className="text-[11px] text-brand-700">{s.name}</div>
        <div className="truncate text-sm font-semibold">{p.name}</div>
        <div className="mt-1 flex items-center justify-between">
          <span className="font-extrabold text-brand-800">{money(p.discountPrice ?? p.price)}</span>
          <Stars value={statsOfProduct(p.id).avg} size={10} />
        </div>
      </div>
    </div>
  )
}

function Categories() {
  const { t } = useApp()
  return (
    <section className="container-x py-14">
      <SectionHeader eyebrow="Explore" title={t('byCategory')} subtitle="From up-country vegetables to hand-drawn batik — everything is made or grown by local hands." action={<Link to="/shop" className="btn-outline">{t('viewAll')} <ArrowRight size={16} /></Link>} />
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {categories.map((c, i) => (
          <Link key={c.id} to={`/shop?category=${c.id}`} style={{ animationDelay: `${i * 50}ms` }} className={`group relative overflow-hidden rounded-2xl bg-gradient-to-br ${c.color} p-5 ring-1 ring-black/5 transition animate-fade-up hover:-translate-y-1 hover:shadow-lg`}>
            <div className="text-4xl transition duration-300 group-hover:scale-110 sm:text-5xl">{c.emoji}</div>
            <div className="mt-4 font-bold text-slate-800">{c.name}</div>
            <div className="text-xs text-slate-500">{c.count} products</div>
            <ChevronRight className="absolute bottom-5 right-4 text-slate-400 transition group-hover:translate-x-1 group-hover:text-brand-700" size={18} />
          </Link>
        ))}
      </div>
    </section>
  )
}

function Banners() {
  return (
    <section className="container-x grid gap-5 md:grid-cols-2">
      {banners.map((b, i) => (
        <Link key={b.id} to={b.to} className={`group relative overflow-hidden rounded-3xl bg-gradient-to-br ${b.bg} p-8 transition hover:shadow-xl`}>
          <div className="leaf-pattern absolute inset-0" />
          <div className="relative max-w-[65%]">
            <span className={`chip ${i === 0 ? 'bg-brand-800 text-sun-300' : 'bg-sun-400 text-brand-950'}`}>Limited time</span>
            <h3 className={`mt-3 text-2xl font-extrabold ${i === 0 ? 'text-brand-950' : 'text-white'}`}>{b.title}</h3>
            <p className={`mt-1 text-sm ${i === 0 ? 'text-brand-900/80' : 'text-brand-50/90'}`}>{b.subtitle}</p>
            <span className={`mt-5 inline-flex items-center gap-2 text-sm font-bold ${i === 0 ? 'text-brand-900' : 'text-sun-300'}`}>{b.cta} <ArrowRight size={16} className="transition group-hover:translate-x-1" /></span>
          </div>
          <div className="absolute -bottom-4 right-4 text-[7rem] transition duration-500 group-hover:rotate-6 group-hover:scale-110">{b.emoji}</div>
        </Link>
      ))}
    </section>
  )
}

function Featured() {
  const { t } = useApp()
  const tabs = [{ id: 'all', name: 'All' }, ...categories.slice(0, 5)]
  const [tab, setTab] = useState('all')
  const list = useMemo(() => {
    const base = tab === 'all' ? products.filter((p) => p.featured) : products.filter((p) => p.category === tab)
    return base.slice(0, 8)
  }, [tab])
  return (
    <section className="container-x py-16">
      <SectionHeader eyebrow="Handpicked" title={t('featured')} subtitle="Best-loved products from verified entrepreneurs this week." />
      <div className="no-scrollbar -mt-2 mb-6 flex gap-2 overflow-x-auto">
        {tabs.map((x) => (
          <button key={x.id} onClick={() => setTab(x.id)} className={`shrink-0 rounded-full px-4 py-2 text-sm font-semibold transition ${tab === x.id ? 'bg-brand-600 text-white shadow-md shadow-brand-600/20' : 'bg-slate-100 text-slate-600 hover:bg-brand-50 hover:text-brand-700'}`}>
            {x.emoji && <span className="mr-1">{x.emoji}</span>}{x.name}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4 lg:gap-6">
        {list.map((p) => <ProductCard key={p.id} product={p} />)}
      </div>
      <div className="mt-10 text-center">
        <Link to="/shop" className="btn-outline px-6">Browse all products <ArrowRight size={16} /></Link>
      </div>
    </section>
  )
}

function DiscoverByLocation() {
  const [province, setProvince] = useState('Central')
  const districts = districtsOf(province)
  const nearby = sellers.filter((s) => s.province === province)
  return (
    <section className="relative overflow-hidden bg-gradient-to-b from-sun-50 to-white py-16">
      <div className="container-x">
        <SectionHeader eyebrow="Village · Town · District" title="Discover products near you" subtitle="Find entrepreneurs in your own district — fresher produce, faster delivery and the option to pick up in person." />
        <div className="grid gap-8 lg:grid-cols-[320px_1fr]">
          <div className="card p-5">
            <div className="mb-3 text-sm font-semibold text-slate-700">Choose a province</div>
            <div className="space-y-1.5">
              {provinces.map((p) => {
                const count = sellers.filter((s) => s.province === p).length
                return (
                  <button key={p} onClick={() => setProvince(p)} className={`flex w-full items-center justify-between rounded-xl px-4 py-3 text-left text-sm font-medium transition ${province === p ? 'bg-brand-600 text-white shadow-md shadow-brand-600/20' : 'text-slate-600 hover:bg-brand-50'}`}>
                    <span className="flex items-center gap-2"><MapPin size={15} /> {p}</span>
                    <span className={`chip ${province === p ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-500'}`}>{count} {count === 1 ? 'store' : 'stores'}</span>
                  </button>
                )
              })}
            </div>
            <div className="mt-5 border-t border-slate-100 pt-4">
              <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400">Districts</div>
              <div className="flex flex-wrap gap-2">
                {districts.map((d) => <Link key={d} to={`/shop?district=${d}`} className="chip bg-sun-100 text-sun-600 hover:bg-sun-200">{d}</Link>)}
              </div>
            </div>
          </div>
          <div>
            {nearby.length ? (
              <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {nearby.map((s) => <StoreCard key={s.id} seller={s} />)}
              </div>
            ) : (
              <div className="card grid h-full place-items-center p-10 text-center text-slate-500">
                <div>
                  <div className="text-5xl">🌱</div>
                  <p className="mt-3 font-semibold">No shops in {province} Province yet. Be the first!</p>
                  <Link to="/sell" className="btn-primary mt-4">Open a shop</Link>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}

function HowItWorks() {
  const [mode, setMode] = useState('buy')
  const steps = {
    buy: [
      { icon: Search, title: 'Discover', text: 'Search by product, category or village and meet the people behind every product.' },
      { icon: Store, title: 'Mix & match', text: 'Add items from many entrepreneurs to one cart — we split it into seller orders for you.' },
      { icon: Wallet, title: 'Pay your way', text: 'Card, LankaQR or bank transfer.' },
      { icon: Truck, title: 'Delivered your way', text: 'Seller delivery, a trusted courier, or free pickup straight from the producer — tracked end to end.' },
    ],
    sell: [
      { icon: Smartphone, title: 'Register for free', text: 'Sign up with your mobile number — or ask our field agents for assisted registration.' },
      { icon: ShieldCheck, title: 'Get verified', text: 'Upload your NIC and bank details. Our team verifies you within 48 hours.' },
      { icon: Sprout, title: 'List your products', text: 'Add photos, prices and daily stock in Sinhala, Tamil or English.' },
      { icon: Banknote, title: 'Deliver & get paid', text: 'Deliver yourself, book a courier or let customers pick up — then receive settlements to your bank.' },
    ],
  }
  return (
    <section className="container-x py-16">
      <div className="text-center">
        <div className="mb-2 text-xs font-bold uppercase tracking-[0.18em] text-sun-600">Simple by design</div>
        <h2 className="text-3xl font-extrabold tracking-tight text-slate-900">How ApePola works</h2>
        <div className="mx-auto mt-6 inline-flex rounded-full bg-slate-100 p-1">
          {[['buy', 'For customers'], ['sell', 'For entrepreneurs']].map(([id, l]) => (
            <button key={id} onClick={() => setMode(id)} className={`rounded-full px-5 py-2 text-sm font-semibold transition ${mode === id ? 'bg-white text-brand-700 shadow' : 'text-slate-500'}`}>{l}</button>
          ))}
        </div>
      </div>
      <div className="relative mt-12 grid gap-6 md:grid-cols-4">
        <div className="absolute left-[12%] right-[12%] top-8 hidden border-t-2 border-dashed border-brand-200 md:block" />
        {steps[mode].map(({ icon: Icon, title, text }, i) => (
          <div key={title} className="relative text-center animate-fade-up" style={{ animationDelay: `${i * 80}ms` }}>
            <div className="relative mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-brand-600 text-white shadow-lg shadow-brand-600/30">
              <Icon size={26} />
              <span className="absolute -right-2 -top-2 grid h-6 w-6 place-items-center rounded-full bg-sun-400 text-xs font-bold text-brand-950">{i + 1}</span>
            </div>
            <h3 className="mt-5 font-bold text-slate-800">{title}</h3>
            <p className="mx-auto mt-2 max-w-[15rem] text-sm text-slate-500">{text}</p>
          </div>
        ))}
      </div>
    </section>
  )
}

function TopStores() {
  const { t } = useApp()
  const { statsOfStore } = useReviews()
  const top = [...sellers].sort(byFairScore(statsOfStore)).slice(0, 4)
  return (
    <section className="container-x py-16">
      <SectionHeader eyebrow="Meet the makers" title={t('topStores')} subtitle="Every storefront is run by a real person or family — no warehouses, no middlemen." action={<Link to="/stores" className="btn-outline">All stores <ArrowRight size={16} /></Link>} />
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {top.map((s) => <StoreCard key={s.id} seller={s} />)}
      </div>
    </section>
  )
}

function Impact() {
  const stats = [
    { icon: HandHeart, n: 'Rs. 42M+', l: 'Paid directly to producers' },
    { icon: Users, n: '61%', l: 'Women-led businesses' },
    { icon: Leaf, n: '340+', l: 'Villages connected' },
    { icon: Languages, n: '3', l: 'Languages supported' },
  ]
  return (
    <section className="container-x">
      <div className="relative overflow-hidden rounded-3xl bg-sun-400 px-6 py-12 sm:px-12">
        <div className="absolute -right-16 -top-16 h-64 w-64 rounded-full bg-sun-300" />
        <div className="absolute -bottom-20 left-1/3 h-56 w-56 rounded-full bg-sun-300/70" />
        <div className="relative grid items-center gap-10 lg:grid-cols-[1fr_1.4fr]">
          <div>
            <div className="text-xs font-bold uppercase tracking-[0.18em] text-brand-800">Our impact</div>
            <h2 className="mt-2 text-3xl font-extrabold leading-tight text-brand-950">Every purchase empowers a local entrepreneur.</h2>
            <p className="mt-3 text-brand-900/80">We remove the cost of a physical shop and the dependence on intermediaries, so more of every rupee goes to the people who make and grow.</p>
          </div>
          <div className="grid grid-cols-2 gap-4">
            {stats.map(({ icon: Icon, n, l }) => (
              <div key={l} className="rounded-2xl bg-white/70 p-5 backdrop-blur">
                <Icon className="text-brand-700" size={24} />
                <div className="mt-3 text-2xl font-extrabold text-brand-900 sm:text-3xl">{n}</div>
                <div className="text-sm text-brand-900/70">{l}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}

function NewArrivals() {
  const { t } = useApp()
  const list = [...products].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 4)
  return (
    <section className="container-x py-16">
      <SectionHeader eyebrow="Just in" title={t('newArrivals')} action={<Link to="/shop?sort=newest" className="btn-outline">{t('viewAll')} <ArrowRight size={16} /></Link>} />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4 lg:gap-6">
        {list.map((p) => <ProductCard key={p.id} product={p} />)}
      </div>
    </section>
  )
}

function PaymentsDelivery() {
  const pay = [
    { icon: CreditCard, l: 'Card payments' }, { icon: QrCode, l: 'LankaQR' }, { icon: Landmark, l: 'Bank transfer + slip' },
  ]
  return (
    <section className="container-x py-4">
      <div className="grid gap-5 lg:grid-cols-3">
        <div className="card flex items-start gap-4 p-6">
          <div className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-700"><Truck size={22} /></div>
          <div>
            <div className="font-bold text-slate-800">Seller delivery, couriers & local pickup</div>
            <p className="mt-1 text-sm text-slate-500">Each producer delivers in their area, ships islandwide by courier, or lets you collect for free — every parcel is tracked.</p>
          </div>
        </div>
        <div className="card flex items-start gap-4 p-6">
          <div className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-sun-100 text-sun-600"><ShieldCheck size={22} /></div>
          <div>
            <div className="font-bold text-slate-800">Verified sellers & honest reviews</div>
            <p className="mt-1 text-sm text-slate-500">We check each seller’s NIC. “Verified business” means we also checked their business registration.</p>
          </div>
        </div>
        <div className="card p-6">
          <div className="font-bold text-slate-800">Pay the way you like</div>
          <div className="mt-3 flex flex-wrap gap-2">
            {pay.map(({ icon: Icon, l }) => <span key={l} className="chip bg-slate-50 py-1.5 text-slate-600 ring-1 ring-slate-100"><Icon size={13} className="text-brand-600" /> {l}</span>)}
          </div>
        </div>
      </div>
    </section>
  )
}

function SellerCta() {
  const { t } = useApp()
  return (
    <section className="container-x py-16">
      <div className="relative grid overflow-hidden rounded-3xl bg-brand-900 lg:grid-cols-2">
        <div className="leaf-pattern absolute inset-0" />
        <div className="relative p-8 sm:p-12">
          <span className="chip bg-sun-400 text-brand-950">Free registration · No monthly fee</span>
          <h2 className="mt-4 text-3xl font-extrabold leading-tight text-white sm:text-4xl">No shop? No problem.<br /><span className="text-sun-300">Open your digital storefront today.</span></h2>
          <p className="mt-4 max-w-md text-brand-100">Whether you weave baskets, grow vegetables or cook at home — reach customers across Sri Lanka without rent, middlemen or technical know-how.</p>
          <ul className="mt-6 space-y-3 text-sm text-brand-50">
            {['Assisted registration by our village field agents', 'List products in Sinhala, Tamil or English', 'Deliver yourself, use a courier, or offer free pickup', 'Ask for your money and get it in your bank within 3 working days'].map((x) => (
              <li key={x} className="flex items-center gap-3"><span className="grid h-5 w-5 place-items-center rounded-full bg-sun-400 text-brand-950"><BadgeCheck size={13} /></span>{x}</li>
            ))}
          </ul>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to="/sell/register" className="btn-sun px-6 py-3">{t('startSelling')} <ArrowRight size={16} /></Link>
            <Link to="/sell" className="btn rounded-xl border border-white/20 px-6 py-3 text-white hover:bg-white/10">Learn more</Link>
          </div>
        </div>
        <div className="relative hidden items-center justify-center p-12 lg:flex">
          <div className="card w-full max-w-sm p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <div className="text-sm font-semibold text-slate-500">This month · Village Craft House</div>
              <span className="chip bg-brand-50 text-brand-700">+22%</span>
            </div>
            <div className="mt-2 text-3xl font-extrabold text-slate-900">Rs. 118,300</div>
            <div className="mt-6 flex h-32 items-end gap-2">
              {[40, 52, 48, 68, 80, 100].map((h, i) => (
                <div key={i} className="flex flex-1 flex-col items-center gap-1">
                  <div className={`w-full rounded-t-lg ${i === 5 ? 'bg-sun-400' : 'bg-brand-200'}`} style={{ height: `${h}%` }} />
                  <span className="text-[10px] text-slate-400">{['Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][i]}</span>
                </div>
              ))}
            </div>
            <div className="mt-5 grid grid-cols-3 gap-3 border-t border-slate-100 pt-4 text-center">
              <div><div className="font-bold text-slate-800">79</div><div className="text-[11px] text-slate-500">Orders</div></div>
              <div><div className="font-bold text-slate-800">4.8★</div><div className="text-[11px] text-slate-500">Rating</div></div>
              <div><div className="font-bold text-slate-800">12</div><div className="text-[11px] text-slate-500">Districts</div></div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

function Testimonials() {
  return (
    <section className="bg-brand-50/60 py-16">
      <div className="container-x">
        <SectionHeader eyebrow="Stories" title="Voices from our community" />
        <div className="grid gap-6 md:grid-cols-3">
          {testimonials.map((x) => (
            <figure key={x.name} className="card relative p-6">
              <Quote className="absolute right-5 top-5 text-sun-300" size={34} />
              <div className="flex gap-0.5">{[1, 2, 3, 4, 5].map((i) => <Star key={i} size={15} className="fill-sun-400 text-sun-400" />)}</div>
              <blockquote className="mt-4 leading-relaxed text-slate-600">"{x.text}"</blockquote>
              <figcaption className="mt-5 flex items-center gap-3 border-t border-slate-100 pt-4">
                <span className="grid h-11 w-11 place-items-center rounded-full bg-sun-100 text-2xl">{x.emoji}</span>
                <span>
                  <span className="block font-bold text-slate-800">{x.name}</span>
                  <span className="text-xs text-slate-500">{x.role}</span>
                </span>
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  )
}

function Newsletter() {
  const { toast } = useApp()
  const [email, setEmail] = useState('')
  return (
    <section className="container-x pt-16">
      <div className="flex flex-col items-center justify-between gap-6 rounded-3xl border border-brand-100 bg-gradient-to-r from-white via-brand-50 to-sun-50 p-8 md:flex-row md:p-10">
        <div>
          <h3 className="text-2xl font-extrabold text-slate-900">Get fresh picks every Friday 🌿</h3>
          <p className="mt-1 text-slate-500">Seasonal harvests, new makers and member-only offers. No spam, ever.</p>
        </div>
        <form onSubmit={(e) => { e.preventDefault(); if (email) { toast('Subscribed! Welcome to the ApePola family.'); setEmail('') } }} className="flex w-full max-w-md gap-2">
          <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email or mobile number" className="input" />
          <button className="btn-primary shrink-0">Subscribe</button>
        </form>
      </div>
    </section>
  )
}

export default function Home() {
  return (
    <>
      <Hero />
      <Categories />
      <Banners />
      <Featured />
      <DiscoverByLocation />
      <HowItWorks />
      <Impact />
      <TopStores />
      <PaymentsDelivery />
      <NewArrivals />
      <SellerCta />
      <Testimonials />
      <Newsletter />
    </>
  )
}

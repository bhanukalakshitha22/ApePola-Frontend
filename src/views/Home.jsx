'use client'
import { useMemo, useState } from 'react'
import { Link, useNavigate } from '@/lib/router'
import {
  Search, MapPin, ArrowRight, BadgeCheck, Truck, Wallet, Sprout, Store, ShieldCheck, Smartphone, HandHeart, Languages,
  CreditCard, QrCode, Landmark, Banknote, PackageCheck, Sparkles, ChevronRight, Percent,
} from 'lucide-react'
import { useApp } from '@/context/AppContext'
import { ProductCard, ProductPicture, StoreCard, StoreCover, StoreLogo } from '@/components/shop'
import { useSite } from '@/components/SiteData'
import { SectionHeader } from '@/components/ui'
import { VerifiedTick } from '@/components/verification'
import { rs } from '@/lib/product'
import { lookOf, pick } from '@/lib/site'
import { useProductsQuery, useStoresQuery } from '@/store/api'

function Hero({ numbers, products, stores }) {
  // The shop with the most products in this list, so its picture is not empty.
  const ofShop = (s) => products.filter((p) => p.store.id === s.id)
  const shown = [...stores].sort((a, b) => ofShop(b).length - ofShop(a).length)[0]
  const { t, lang } = useApp()
  const site = useSite()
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
              <select aria-label="District" value={district} onChange={(e) => setDistrict(e.target.value)} className="w-full appearance-none rounded-xl bg-transparent py-3 pl-9 pr-3 text-sm text-slate-700 outline-none">
                <option value="">All of Sri Lanka</option>
                {site.districts.map((d) => <option key={d.id} value={d.slug}>{pick(d.name, lang)}</option>)}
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
            {[[numbers.shops, numbers.shops === 1 ? 'Shop' : 'Shops'], [numbers.products, 'Products'], [numbers.districts, 'Districts with products']].map(([n, l]) => (
              <div key={l}>
                <div className="text-2xl font-extrabold text-white sm:text-3xl">{n.toLocaleString('en-LK')}</div>
                <div className="text-xs text-brand-200 sm:text-sm">{l}</div>
              </div>
            ))}
          </div>
        </div>

        {/* visual collage */}
        <div className="relative hidden h-[520px] lg:block">
          <div className="absolute left-10 top-6 w-72 rotate-[-4deg] animate-float">
            {shown && <StorefrontMock store={shown} products={ofShop(shown)} />}
          </div>
          <div className="absolute right-0 top-24 w-56 rotate-[5deg] animate-float [animation-delay:1.5s]">
            {products[0] && <MiniProduct product={products[0]} />}
          </div>
          <div className="absolute bottom-6 left-24 w-56 rotate-[3deg] animate-float [animation-delay:.8s]">
            {products[1] && <MiniProduct product={products[1]} />}
          </div>
          <div className="absolute bottom-24 right-8 animate-float [animation-delay:2.2s]">
            <div className="card flex items-center gap-3 px-4 py-3">
              <div className="grid h-10 w-10 place-items-center rounded-full bg-brand-100 text-brand-700"><PackageCheck size={20} /></div>
              <div>
                <div className="text-xs text-slate-500">Your parcel</div>
                <div className="text-sm font-bold text-slate-800">Track it to your door 🚚</div>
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

function StorefrontMock({ store, products }) {
  const { lang } = useApp()
  const site = useSite()
  return (
    <div className="card overflow-hidden shadow-2xl shadow-brand-950/30">
      <StoreCover store={store} className="h-16" />
      <div className="relative px-4 pb-4">
        <StoreLogo store={store} className="-mt-7 h-12 w-12 rounded-xl border-4 border-white text-xl shadow" />
        <div className="mt-2 flex items-center gap-1 text-sm font-bold">{store.name} <VerifiedTick level={store.badge} size={14} /></div>
        <div className="flex items-center gap-1 text-[11px] text-slate-500"><MapPin size={10} /> {site.districtName(store.districtId, lang)}, Sri Lanka</div>
        <div className="mt-3 grid grid-cols-3 gap-2">
          {products.slice(0, 3).map((p) => (
            <div key={p.id} className="overflow-hidden rounded-lg border border-slate-100">
              <ProductPicture src={p.imageUrl} category={p.category} className="h-14" size="text-2xl" />
              <div className="p-1.5"><div className="truncate text-[10px] font-medium text-slate-600">{pick(p.name, lang)}</div><div className="text-[11px] font-bold text-brand-700">{rs(p.fromPrice)}</div></div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

function MiniProduct({ product: p }) {
  const { lang } = useApp()
  return (
    <div className="card overflow-hidden shadow-2xl shadow-brand-950/30">
      <ProductPicture src={p.imageUrl} category={p.category} className="h-28" size="text-5xl" />
      <div className="p-3">
        <div className="text-[11px] text-brand-700">{p.store.name}</div>
        <div className="truncate text-sm font-semibold">{pick(p.name, lang)}</div>
        <div className="mt-1 font-extrabold text-brand-800">{rs(p.fromPrice)}</div>
      </div>
    </div>
  )
}

function Categories() {
  const { t, lang } = useApp()
  const site = useSite()
  return (
    <section className="container-x py-14">
      <SectionHeader eyebrow="Explore" title={t('byCategory')} subtitle="From up-country vegetables to hand-drawn batik — everything is made or grown by local hands." action={<Link to="/shop" className="btn-outline">{t('viewAll')} <ArrowRight size={16} /></Link>} />
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {site.categories.map((c, i) => (
          <Link key={c.id} to={`/shop?category=${c.slug}`} style={{ animationDelay: `${i * 50}ms` }} className={`group relative overflow-hidden rounded-2xl bg-gradient-to-br ${lookOf(c.slug).color} p-5 ring-1 ring-black/5 transition animate-fade-up hover:-translate-y-1 hover:shadow-lg`}>
            <div className="text-4xl transition duration-300 group-hover:scale-110 sm:text-5xl">{lookOf(c.slug).emoji}</div>
            <div className="mt-4 font-bold text-slate-800">{pick(c.name, lang)}</div>
            <div className="text-xs text-slate-500">{site.productsIn({ category: c.slug })} products</div>
            <ChevronRight className="absolute bottom-5 right-4 text-slate-400 transition group-hover:translate-x-1 group-hover:text-brand-700" size={18} />
          </Link>
        ))}
      </div>
    </section>
  )
}

/** Banners from the administrator. Without any, this part is not shown. */
function Banners({ banners }) {
  const { lang } = useApp()
  if (!banners.length) return null
  return (
    <section className="container-x grid gap-5 md:grid-cols-2">
      {banners.map((b) => {
        const picture = <img src={b.imageUrl} alt={pick(b.title, lang)} loading="lazy" className="aspect-[5/2] w-full object-cover transition duration-500 group-hover:scale-105" />
        const box = 'group block overflow-hidden rounded-3xl transition hover:shadow-xl'
        return b.link ? <Link key={b.id} to={b.link} className={box}>{picture}</Link> : <div key={b.id} className={box}>{picture}</div>
      })}
    </section>
  )
}

function Featured({ featured }) {
  const { t, lang } = useApp()
  const site = useSite()
  const [tab, setTab] = useState(null)
  const { data, isFetching } = useProductsQuery({ category: tab, sort: 'popular', size: 8 }, { skip: !tab })
  const list = tab ? data?.items ?? [] : featured
  const tabs = [{ slug: null, label: 'All' }, ...site.categories.filter((c) => site.productsIn({ category: c.slug })).slice(0, 5).map((c) => ({ slug: c.slug, label: pick(c.name, lang) }))]
  if (!featured.length) return null
  return (
    <section className="container-x py-16">
      <SectionHeader eyebrow="Handpicked" title={t('featured')} subtitle="Good things from local entrepreneurs." />
      <div className="no-scrollbar -mt-2 mb-6 flex gap-2 overflow-x-auto">
        {tabs.map((x) => (
          <button key={x.slug} onClick={() => setTab(x.slug)} aria-pressed={tab === x.slug} className={`shrink-0 rounded-full px-4 py-2 text-sm font-semibold transition ${tab === x.slug ? 'bg-brand-600 text-white shadow-md shadow-brand-600/20' : 'bg-slate-100 text-slate-600 hover:bg-brand-50 hover:text-brand-700'}`}>
            {x.slug && <span className="mr-1">{lookOf(x.slug).emoji}</span>}{x.label}
          </button>
        ))}
      </div>
      <div className={`grid min-h-40 grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4 lg:gap-6 ${isFetching ? 'opacity-50' : ''}`}>
        {list.map((p) => <ProductCard key={p.id} product={p} />)}
      </div>
      <div className="mt-10 text-center">
        <Link to="/shop" className="btn-outline px-6">Browse all products <ArrowRight size={16} /></Link>
      </div>
    </section>
  )
}

function DiscoverByLocation({ stores }) {
  const { lang } = useApp()
  const site = useSite()
  // Starts with the province that has the most products.
  const best = useMemo(() => [...site.provinces].sort((a, b) => site.productsIn({ provinceId: b.id }) - site.productsIn({ provinceId: a.id }))[0], [site])
  const [chosen, setChosen] = useState(null)
  const province = chosen ?? best
  const first = stores.filter((s) => site.district(s.districtId)?.provinceId === province?.id).slice(0, 6)
  const { data, isFetching } = useStoresQuery({ provinceId: province?.id, size: 6 }, { skip: !chosen })
  const nearby = chosen ? data?.items ?? first : first
  if (!province) return null
  return (
    <section className="relative overflow-hidden bg-gradient-to-b from-sun-50 to-white py-16">
      <div className="container-x">
        <SectionHeader eyebrow="Village · Town · District" title="Discover products near you" subtitle="Find entrepreneurs in your own district — fresher produce, faster delivery and the option to pick up in person." />
        <div className="grid gap-8 lg:grid-cols-[320px_1fr]">
          <div className="card p-5">
            <div className="mb-3 text-sm font-semibold text-slate-700">Choose a province</div>
            <div className="space-y-1.5">
              {site.provinces.map((p) => {
                const [on, count] = [p.id === province.id, site.productsIn({ provinceId: p.id })]
                return (
                  <button key={p.id} onClick={() => setChosen(p)} aria-pressed={on} className={`flex w-full items-center justify-between rounded-xl px-4 py-3 text-left text-sm font-medium transition ${on ? 'bg-brand-600 text-white shadow-md shadow-brand-600/20' : 'text-slate-600 hover:bg-brand-50'}`}>
                    <span className="flex items-center gap-2"><MapPin size={15} className="shrink-0" /> {pick(p.name, lang)}</span>
                    <span className={`chip shrink-0 ${on ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-500'}`}>{count} {count === 1 ? 'product' : 'products'}</span>
                  </button>
                )
              })}
            </div>
            <div className="mt-5 border-t border-slate-100 pt-4">
              <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400">Districts</div>
              <div className="flex flex-wrap gap-2">
                {province.districts.map((d) => <Link key={d.id} to={`/shop?district=${d.slug}`} className="chip bg-sun-100 text-sun-600 hover:bg-sun-200">{pick(d.name, lang)}</Link>)}
              </div>
            </div>
          </div>
          <div className={isFetching ? 'opacity-50' : ''}>
            {nearby.length ? (
              <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {nearby.map((s) => <StoreCard key={s.id} store={s} />)}
              </div>
            ) : (
              <div className="card grid h-full place-items-center p-10 text-center text-slate-500">
                <div>
                  <div className="text-5xl">🌱</div>
                  <p className="mt-3 font-semibold">No shops in {pick(province.name, lang)} yet. Be the first!</p>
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

function TopStores({ stores }) {
  const { t } = useApp()
  if (!stores.length) return null
  return (
    <section className="container-x py-16">
      <SectionHeader eyebrow="Meet the makers" title={t('topStores')} subtitle="Every storefront is run by a real person or family — no warehouses, no middlemen." action={<Link to="/stores" className="btn-outline">All stores <ArrowRight size={16} /></Link>} />
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {stores.slice(0, 4).map((s) => <StoreCard key={s.id} store={s} />)}
      </div>
    </section>
  )
}

function Impact() {
  const stats = [
    { icon: HandHeart, n: '0', l: 'Middlemen between you and the maker' },
    { icon: Percent, n: 'Rs. 0', l: 'To open a shop' },
    { icon: ShieldCheck, n: 'NIC', l: 'Checked for every seller' },
    { icon: Languages, n: '3', l: 'Languages: සිංහල, தமிழ், English' },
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

function NewArrivals({ list }) {
  const { t } = useApp()
  if (!list.length) return null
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
              <div className="text-sm font-semibold text-slate-500">Your shop’s month</div>
              <span className="chip bg-brand-50 text-brand-700">Example</span>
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

export default function Home({ banners, featured, newest, stores, numbers }) {
  return (
    <>
      <Hero numbers={numbers} products={featured} stores={stores} />
      <Categories />
      <Banners banners={banners} />
      <Featured featured={featured} />
      <DiscoverByLocation stores={stores} />
      <HowItWorks />
      <Impact />
      <TopStores stores={stores} />
      <PaymentsDelivery />
      <NewArrivals list={newest} />
      <SellerCta />
    </>
  )
}

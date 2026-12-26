'use client'
import { useState, useEffect } from 'react'
import { Link, NavLink, useLocation, useNavigate } from '@/lib/router'
import {
  Search, ShoppingBasket, Heart, User, Menu, X, Globe, Truck, ShieldCheck, Store, LayoutDashboard, Bike, ChevronDown, Phone, Mail, MapPin, LogOut, Package, PencilRuler,
} from 'lucide-react'
import { useApp } from '@/context/AppContext'
import { languages } from '@/i18n'
import { useSite } from '@/components/SiteData'
import { lookOf, pick } from '@/lib/site'
import { problemText, useLogoutMutation } from '@/store/api'
import { useCart, useFavourites, useSessionStatus } from '@/store/hooks'
import { Logo, Toasts } from '@/components/ui'

function LanguageSwitcher({ dark = false }) {
  const { lang, setLang } = useApp()
  return (
    <div className={`flex items-center gap-1 rounded-full p-0.5 ${dark ? 'bg-white/10' : 'bg-brand-50'}`}>
      <Globe size={14} className={`ml-2 ${dark ? 'text-sun-300' : 'text-brand-600'}`} />
      {languages.map((l) => (
        <button
          key={l.code}
          onClick={() => setLang(l.code)}
          className={`rounded-full px-2.5 py-0.5 text-xs font-semibold transition ${
            lang === l.code ? 'bg-sun-400 text-brand-950' : dark ? 'text-white/80 hover:text-white' : 'text-brand-700 hover:bg-white'
          }`}
          title={l.label}
        >
          {l.label}
        </button>
      ))}
    </div>
  )
}

function PortalMenu() {
  const [open, setOpen] = useState(false)
  const items = [
    { to: '/seller', label: 'Entrepreneur portal', icon: Store },
    { to: '/admin', label: 'Administration portal', icon: LayoutDashboard },
    { to: '/delivery', label: 'Courier partner portal', icon: Bike },
  ]
  return (
    <div className="relative" onMouseLeave={() => setOpen(false)}>
      <button onClick={() => setOpen((o) => !o)} onMouseEnter={() => setOpen(true)} className="flex items-center gap-1 text-xs font-medium text-white/85 hover:text-white">
        Portals (demo) <ChevronDown size={13} />
      </button>
      {open && (
        <div className="absolute right-0 top-full z-50 pt-2">
          <div className="card w-60 p-2 text-slate-700">
            {items.map(({ to, label, icon: Icon }) => (
              <Link key={to} to={to} className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm hover:bg-brand-50 hover:text-brand-700">
                <Icon size={16} /> {label}
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

function Navbar() {
  const { t, user, lang, toast } = useApp()
  const site = useSite()
  const status = useSessionStatus()
  const { count } = useCart()
  const favourites = useFavourites().list
  const [logout] = useLogoutMutation()
  const [q, setQ] = useState('')
  const [mobile, setMobile] = useState(false)
  const [userMenu, setUserMenu] = useState(false)
  const navigate = useNavigate()
  const location = useLocation()

  useEffect(() => { setMobile(false) }, [location.pathname])

  const leave = async () => {
    setUserMenu(false)
    const { error } = await logout()
    if (error) toast(problemText(error), 'error')
    else navigate('/')
  }
  const submit = (e) => {
    e.preventDefault()
    navigate(`/shop?q=${encodeURIComponent(q)}`)
  }

  const links = [
    { to: '/', label: t('home'), end: true },
    { to: '/shop', label: t('shop') },
    { to: '/stores', label: t('stores') },
    { to: '/sell', label: t('sell') },
  ]

  return (
    <header className="sticky top-0 z-40">
      {/* top bar */}
      <div className="bg-brand-800 text-white">
        <div className="container-x flex h-9 items-center justify-between gap-4 text-xs">
          <div className="hidden items-center gap-5 md:flex">
            <span className="flex items-center gap-1.5"><Truck size={13} className="text-sun-300" /> Seller delivery · Courier · Free self-pickup</span>
            <span className="flex items-center gap-1.5"><ShieldCheck size={13} className="text-sun-300" /> Verified local entrepreneurs</span>
          </div>
          <div className="flex flex-1 items-center justify-end gap-4">
            <LanguageSwitcher dark />
            <PortalMenu />
          </div>
        </div>
      </div>

      {/* main bar */}
      <div className="border-b border-slate-100 bg-white/95 backdrop-blur">
        <div className="container-x flex h-[72px] items-center gap-2 sm:gap-4 lg:gap-8">
          <button className="btn-ghost p-2 xl:hidden" onClick={() => setMobile((m) => !m)} aria-label="Menu">
            {mobile ? <X size={22} /> : <Menu size={22} />}
          </button>
          <Logo />
          <nav className="hidden items-center gap-1 xl:flex">
            {links.map((l) => (
              <NavLink
                key={l.to}
                to={l.to}
                end={l.end}
                className={({ isActive }) => `whitespace-nowrap rounded-lg px-3 py-2 text-sm font-semibold transition ${isActive ? 'bg-brand-50 text-brand-700' : 'text-slate-600 hover:text-brand-700'}`}
              >
                {l.label}
              </NavLink>
            ))}
          </nav>
          <form onSubmit={submit} className="relative hidden flex-1 md:block">
            <Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('search')} className="input rounded-full border-slate-200 bg-slate-50 pl-10 pr-24" />
            <button className="btn-primary absolute right-1 top-1/2 -translate-y-1/2 rounded-full px-4 py-1.5">Search</button>
          </form>
          <div className="ml-auto flex items-center gap-1 md:ml-0">
            <Link to="/account/favourites" className="relative rounded-xl p-2.5 text-slate-600 hover:bg-brand-50 hover:text-brand-700" title={t('favourites')}>
              <Heart size={21} />
              {favourites.length > 0 && <span className="absolute right-1 top-1 grid h-4 min-w-4 place-items-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white">{favourites.length}</span>}
            </Link>
            <Link to="/cart" className="relative rounded-xl p-2.5 text-slate-600 hover:bg-brand-50 hover:text-brand-700" title={t('cart')}>
              <ShoppingBasket size={22} />
              {count > 0 && <span className="absolute right-0.5 top-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-sun-400 px-1 text-[11px] font-bold text-brand-950">{count}</span>}
            </Link>
            {user ? (
              <div className="relative" onMouseLeave={() => setUserMenu(false)}>
                <button onClick={() => setUserMenu((o) => !o)} onMouseEnter={() => setUserMenu(true)} className="ml-1 flex items-center gap-2 rounded-full border border-slate-200 py-1 pl-1 pr-3 hover:border-brand-300">
                  <span className="grid h-8 w-8 place-items-center rounded-full bg-gradient-to-br from-brand-500 to-brand-700 text-sm font-bold text-white relative">{user.name[0]}</span>
                  <span className="hidden text-sm font-semibold text-slate-700 sm:block">{user.name.split(' ')[0]}</span>
                </button>
                {userMenu && (
                  <div className="absolute right-0 top-full z-50 pt-2">
                    <div className="card w-56 p-2">
                      <Link to="/account" className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm hover:bg-brand-50"><User size={16} /> My account</Link>
                      <Link to="/account/orders" className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm hover:bg-brand-50"><Package size={16} /> {t('myOrders')}</Link>
                      <Link to="/account/custom-orders" className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm hover:bg-brand-50"><PencilRuler size={16} /> Custom orders</Link>
                      <Link to="/account/favourites" className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm hover:bg-brand-50"><Heart size={16} /> {t('favourites')}</Link>
                      <button onClick={leave} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-rose-600 hover:bg-rose-50"><LogOut size={16} /> Log out</button>
                    </div>
                  </div>
                )}
              </div>
            ) : status !== 'guest' ? (
              <span aria-hidden="true" className="ml-1 h-10 w-10 animate-pulse rounded-full bg-slate-100" />
            ) : (
              <Link to="/login" className="btn-primary ml-1 rounded-full px-5">{t('login')}</Link>
            )}
          </div>
        </div>
      </div>

      {/* category strip */}
      <div className="hidden border-b border-slate-100 bg-white lg:block">
        <div className="container-x no-scrollbar flex items-center gap-6 overflow-x-auto py-2.5 text-sm">
          {site.categories.map((c) => (
            <Link key={c.id} to={`/shop?category=${c.slug}`} className="flex shrink-0 items-center gap-1.5 font-medium text-slate-600 hover:text-brand-700">
              <span>{lookOf(c.slug).emoji}</span> {pick(c.name, lang)}
            </Link>
          ))}
        </div>
      </div>

      {/* mobile menu */}
      {mobile && (
        <div className="border-b border-slate-100 bg-white xl:hidden">
          <div className="container-x space-y-3 py-4">
            <form onSubmit={submit} className="relative">
              <Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('search')} className="input rounded-full pl-10" />
            </form>
            {links.map((l) => (
              <NavLink key={l.to} to={l.to} end={l.end} className="block rounded-xl px-3 py-2 font-semibold text-slate-700 hover:bg-brand-50">{l.label}</NavLink>
            ))}
            <div className="grid grid-cols-3 gap-2 pt-2 text-xs">
              <Link to="/seller" className="btn-outline px-2">Seller</Link>
              <Link to="/admin" className="btn-outline px-2">Admin</Link>
              <Link to="/delivery" className="btn-outline px-2">Delivery</Link>
            </div>
          </div>
        </div>
      )}
    </header>
  )
}

// Crawlable links to every local landing page (e.g. "Baskets in Ratnapura") — important for SEO.
function FooterLocations() {
  const { lang } = useApp()
  const site = useSite()
  const districts = site.activeDistricts()
  if (!districts.length) return null
  return (
    <div className="container-x relative border-t border-white/10 py-8">
      <h4 className="mb-3 font-bold text-white">Shop local by district</h4>
      <div className="grid gap-x-8 gap-y-4 text-xs sm:grid-cols-2 lg:grid-cols-5">
        {districts.map((d) => (
          <div key={d.id}>
            <Link to={`/${d.slug}`} className="font-semibold text-sun-300 hover:underline">{pick(d.name, lang)}</Link>
            <ul className="mt-1 space-y-0.5">
              {site.topicsOf(d.id).slice(0, 5).map((x) => <li key={x}><Link to={`/${d.slug}/${x}`} className="text-brand-200 hover:text-white">{capital(site.categoryShort(x, lang))} in {pick(d.name, lang)}</Link></li>)}
            </ul>
          </div>
        ))}
      </div>
    </div>
  )
}
const capital = (x) => x.charAt(0).toUpperCase() + x.slice(1)

function Footer() {
  const { lang } = useApp()
  const site = useSite()
  const policies = (slugs) => slugs.map(site.page).filter(Boolean).map((p) => <li key={p.slug}><Link className="hover:text-sun-300" to={`/pages/${p.slug}`}>{pick(p.title, lang)}</Link></li>)
  return (
    <footer className="relative mt-20 overflow-hidden bg-brand-900 text-brand-100">
      <div className="leaf-pattern absolute inset-0 opacity-40" />
      <div className="container-x relative grid gap-10 py-14 md:grid-cols-2 lg:grid-cols-5">
        <div className="lg:col-span-2">
          <Logo light />
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-brand-200">
            A digital economic empowerment platform connecting Sri Lanka's farmers, artisans and home-based entrepreneurs directly with customers — islandwide.
          </p>
          <div className="mt-5 space-y-2 text-sm">
            <div className="flex items-center gap-2"><Phone size={14} className="text-sun-300" /> 011 234 5678 (Sinhala · Tamil · English)</div>
            <div className="flex items-center gap-2"><Mail size={14} className="text-sun-300" /> hello@apepola.lk</div>
            <div className="flex items-center gap-2"><MapPin size={14} className="text-sun-300" /> Colombo, Sri Lanka</div>
          </div>
        </div>
        <div>
          <h4 className="mb-4 font-bold text-white">Shop</h4>
          <ul className="space-y-2 text-sm">
            {site.categories.slice(0, 5).map((c) => <li key={c.id}><Link className="hover:text-sun-300" to={`/shop?category=${c.slug}`}>{pick(c.name, lang)}</Link></li>)}
            <li><Link className="hover:text-sun-300" to="/locations">All districts</Link></li>
          </ul>
        </div>
        <div>
          <h4 className="mb-4 font-bold text-white">Entrepreneurs</h4>
          <ul className="space-y-2 text-sm">
            <li><Link className="hover:text-sun-300" to="/sell">Why sell with us</Link></li>
            <li><Link className="hover:text-sun-300" to="/sell/register">Register your business</Link></li>
            <li><Link className="hover:text-sun-300" to="/seller">Seller portal</Link></li>
            <li><Link className="hover:text-sun-300" to="/sell">Assisted onboarding</Link></li>
            {policies(['seller-terms'])}
          </ul>
        </div>
        <div>
          <h4 className="mb-4 font-bold text-white">Help</h4>
          <ul className="space-y-2 text-sm">
            <li><Link className="hover:text-sun-300" to="/account/orders">Track an order</Link></li>
            <li><Link className="hover:text-sun-300" to="/account/returns">Returns & refunds</Link></li>
            <li><Link className="hover:text-sun-300" to="/account/support">Contact support</Link></li>
            <li><Link className="hover:text-sun-300" to="/delivery">Courier partners</Link></li>
            {policies(['returns', 'delivery', 'terms', 'privacy', 'about'])}
          </ul>
        </div>
      </div>
      <FooterLocations />
      <div className="relative border-t border-white/10">
        <div className="container-x flex flex-col items-center justify-between gap-3 py-5 text-xs text-brand-300 sm:flex-row">
          <span>© 2026 ApePola · An ICIEOS initiative</span>
          <span className="flex gap-2">
            {['Visa', 'Mastercard', 'LankaQR', 'Bank transfer'].map((m) => <span key={m} className="rounded-md bg-white/10 px-2 py-1 font-semibold text-white/80">{m}</span>)}
          </span>
        </div>
      </div>
    </footer>
  )
}

export default function Layout({ children }) {
  const { pathname } = useLocation()
  useEffect(() => { window.scrollTo(0, 0) }, [pathname])
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="flex-1">
        {children}
      </main>
      <Footer />
      <Toasts />
    </div>
  )
}

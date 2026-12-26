'use client'
import { useEffect, useState } from 'react'
import { Link, NavLink, useLocation } from '@/lib/router'
import { User, Package, Heart, MapPin, LifeBuoy, Check, KeyRound, RotateCcw, PencilRuler, Star } from 'lucide-react'
import { skipToken } from '@reduxjs/toolkit/query/react'
import { NEWS } from '@/components/order'
import { useApp } from '@/context/AppContext'
import { ProductCard } from '@/components/shop'
import { problemText, useChangePasswordMutation, useCustomRequestsQuery, useMeQuery, useUpdateMeMutation } from '@/store/api'
import { useFavourites, useSessionStatus } from '@/store/hooks'
import { EmptyState } from '@/components/ui'

export function AccountLayout({ children }) {
  const { user } = useApp()
  const status = useSessionStatus()
  const me = useMeQuery(undefined, { skip: status !== 'user' })
  const { pathname } = useLocation()
  const waiting = useCustomRequestsQuery(status === 'user' ? { who: 'customer', waitingFor: 'customer', page: 1, size: 1 } : skipToken, { ...NEWS, pollingInterval: 60_000 }).data?.total
  const links = [
    { to: '/account', label: 'Profile', icon: User, end: true },
    { to: '/account/orders', label: 'My orders', icon: Package },
    { to: '/account/custom-orders', label: 'Custom orders', icon: PencilRuler, badge: waiting },
    { to: '/account/favourites', label: 'Favourites', icon: Heart },
    { to: '/account/addresses', label: 'Addresses', icon: MapPin },
    { to: '/account/returns', label: 'Returns', icon: RotateCcw },
    { to: '/account/reviews', label: 'My reviews', icon: Star },
    { to: '/account/support', label: 'Support', icon: LifeBuoy },
  ]
  if (status === 'guest') return <div className="container-x py-16"><EmptyState emoji="🔑" title="Please log in" text="Your account is only for you." action={<Link to={`/login?next=${encodeURIComponent(pathname)}`} className="btn-primary">Log in</Link>} /></div>
  if (me.isError && !user) return <div className="container-x py-16"><EmptyState emoji="🌧️" title="We can’t show your account now" text={problemText(me.error)} action={<button className="btn-primary" onClick={me.refetch}>Try again</button>} /></div>
  if (!user) return <div className="container-x py-16" aria-busy="true"><div className="card h-64 animate-pulse bg-slate-50" /></div>
  return (
    <div className="bg-slate-50/60">
      <div className="container-x grid gap-8 py-8 lg:grid-cols-[260px_1fr]">
        <aside>
          <div className="card sticky top-44 p-4">
            <div className="mb-4 flex items-center gap-3 border-b border-slate-100 px-2 pb-4">
              <span className="grid h-12 w-12 place-items-center rounded-full bg-gradient-to-br from-brand-500 to-brand-700 text-lg font-bold text-white">{user.name[0]}</span>
              <div><div className="font-bold text-slate-800">{user.name}</div><div className="break-all text-xs text-slate-500">{user.email ?? user.phone}</div></div>
            </div>
            <nav className="space-y-1">
              {links.map(({ to, label, icon: Icon, end, badge }) => (
                <NavLink key={to} to={to} end={end} className={({ isActive }) => `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${isActive ? 'bg-brand-600 text-white' : 'text-slate-600 hover:bg-brand-50'}`}>
                  <Icon size={17} /> {label}{badge > 0 && <span className="ml-auto grid h-5 min-w-5 place-items-center rounded-full bg-rose-500 px-1.5 text-[10px] font-bold text-white">{badge}</span>}
                </NavLink>
              ))}
            </nav>
          </div>
        </aside>
        <div className="min-w-0">{children}</div>
      </div>
    </div>
  )
}

const PLACES = { en: 'English', si: 'සිංහල (Sinhala)', ta: 'தமிழ் (Tamil)' }
export function Profile() {
  const { user, toast, lang, setLang } = useApp()
  const [save, { isLoading }] = useUpdateMeMutation()
  const [form, setForm] = useState({ name: user.name, language: user.language })
  useEffect(() => { setForm({ name: user.name, language: user.language }) }, [user.name, user.language])
  const submit = async (e) => {
    e.preventDefault()
    const { error } = await save({ name: form.name.trim(), language: form.language })
    if (error) return toast(problemText(error), 'error')
    toast('Profile updated')
    if (form.language !== lang) setLang(form.language)
  }
  return (
    <div className="space-y-6">
      <div className="card p-6">
        <h1 className="text-lg font-bold">Personal details</h1>
        <form className="mt-5 grid gap-4 sm:grid-cols-2" onSubmit={submit}>
          <label className="block"><span className="label">Full name</span><input required maxLength={100} autoComplete="name" className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></label>
          <label className="block"><span className="label">Language for messages and the website</span><select className="input" value={form.language} onChange={(e) => setForm({ ...form, language: e.target.value })}>{Object.entries(PLACES).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label>
          {[['Mobile number', user.phone && `+${user.phone}`], ['Email', user.email]].filter(([, v]) => v).map(([l, v]) => <div key={l}><div className="label">{l} <span className="chip ml-1 bg-brand-50 text-brand-700"><Check size={11} /> Verified</span></div><div className="input break-all bg-slate-50 text-slate-600">{v}</div></div>)}
          <div className="sm:col-span-2"><button disabled={isLoading} className="btn-primary">Save changes</button></div>
        </form>
      </div>
      <ChangePassword />
    </div>
  )
}

function ChangePassword() {
  const { toast } = useApp()
  const [change, { isLoading }] = useChangePasswordMutation()
  const [f, setF] = useState({ current: '', password: '' })
  const [problem, setProblem] = useState('')
  const submit = async (e) => {
    e.preventDefault()
    setProblem('')
    const { error } = await change(f)
    if (error) return setProblem(problemText(error))
    setF({ current: '', password: '' })
    toast('Your new password is saved')
  }
  return (
    <div className="card p-6">
      <h2 className="flex items-center gap-2 text-lg font-bold"><KeyRound size={18} /> Change password</h2>
      <form className="mt-5 grid gap-4 sm:grid-cols-2" onSubmit={submit}>
        <label className="block"><span className="label">Your password now</span><input required type="password" maxLength={128} autoComplete="current-password" className="input" value={f.current} onChange={(e) => setF({ ...f, current: e.target.value })} /></label>
        <label className="block"><span className="label">New password (8 letters or more)</span><input required type="password" minLength={8} maxLength={128} autoComplete="new-password" className="input" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} /></label>
        {problem && <p role="alert" className="text-sm text-rose-700 sm:col-span-2">{problem}</p>}
        <div className="sm:col-span-2"><button disabled={isLoading} className="btn-outline">Save new password</button><p className="mt-2 text-xs text-slate-500">Your other devices will be logged out.</p></div>
      </form>
    </div>
  )
}

export function Favourites() {
  const { list, isLoading } = useFavourites()
  if (isLoading) return <div className="card h-64 animate-pulse bg-slate-50" aria-busy="true" />
  return (
    <div>
      <h1 className="mb-5 text-2xl font-extrabold">Favourites</h1>
      {list.length ? <div className="grid grid-cols-2 gap-4 xl:grid-cols-3">{list.map((p) => <ProductCard key={p.id} product={p} />)}</div> : <EmptyState emoji="💚" title="No favourites yet" text="Tap the heart on any product to save it here." action={<Link to="/shop" className="btn-primary">Explore products</Link>} />}
    </div>
  )
}

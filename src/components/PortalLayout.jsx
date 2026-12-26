'use client'
import { useState, useEffect } from 'react'
import { Link, NavLink, useLocation } from '@/lib/router'
import { Menu, Bell, ArrowLeft, Search, X } from 'lucide-react'
import SampleNote from '@/components/SampleNote'
import { Logo, Toasts } from '@/components/ui'

export default function PortalLayout({ title, accent = 'Entrepreneur portal', nav, user, notifications = [], sample = false, children }) {
  const [open, setOpen] = useState(false)
  const [bell, setBell] = useState(false)
  const { pathname } = useLocation()
  useEffect(() => { setOpen(false); window.scrollTo(0, 0) }, [pathname])

  const Sidebar = (
    <div className="flex h-full flex-col bg-brand-900 text-brand-100">
      <div className="flex h-16 items-center justify-between px-5">
        <Logo light />
        <button className="lg:hidden" onClick={() => setOpen(false)}><X size={20} /></button>
      </div>
      <div className="mx-4 mb-4 rounded-xl bg-white/5 px-3 py-2 text-[11px] font-bold uppercase tracking-[0.16em] text-sun-300">{accent}</div>
      <nav className="flex-1 space-y-0.5 overflow-y-auto px-3">
        {nav.map((item) =>
          item.section ? (
            <div key={item.section} className="px-3 pb-1 pt-4 text-[10px] font-bold uppercase tracking-[0.16em] text-brand-400">{item.section}</div>
          ) : (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) => `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${isActive ? 'bg-sun-400 text-brand-950 shadow' : 'text-brand-100 hover:bg-white/5 hover:text-white'}`}
            >
              <item.icon size={18} />
              <span className="flex-1">{item.label}</span>
              {item.badge != null && <span className="grid h-5 min-w-5 place-items-center rounded-full bg-rose-500 px-1.5 text-[10px] font-bold text-white">{item.badge}</span>}
            </NavLink>
          ),
        )}
      </nav>
      <div className="m-3 rounded-xl bg-white/5 p-3">
        <Link to="/" className="flex items-center gap-2 text-sm text-brand-100 hover:text-white"><ArrowLeft size={16} /> Back to marketplace</Link>
      </div>
    </div>
  )

  return (
    <div className="min-h-screen bg-slate-50">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 lg:block">{Sidebar}</aside>
      {open && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 lg:hidden" onClick={() => setOpen(false)}>
          <div className="h-full w-64" onClick={(e) => e.stopPropagation()}>{Sidebar}</div>
        </div>
      )}
      <div className="lg:pl-64">
        <header className="sticky top-0 z-30 flex h-16 items-center gap-4 border-b border-slate-200 bg-white/90 px-4 backdrop-blur sm:px-6">
          <button className="btn-ghost p-2 lg:hidden" onClick={() => setOpen(true)}><Menu size={20} /></button>
          <h1 className="text-lg font-bold text-slate-800">{title}</h1>
          {sample && <div className="relative ml-auto hidden max-w-xs flex-1 md:block">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input className="input rounded-full bg-slate-50 py-2 pl-9" placeholder="Search orders, products…" />
          </div>}
          <div className={`relative ${sample ? '' : 'ml-auto'}`} onMouseLeave={() => setBell(false)}>
            <button aria-label="Notifications" onClick={() => setBell((b) => !b)} className="relative rounded-xl p-2 text-slate-500 hover:bg-slate-100">
              <Bell size={20} />
              {notifications.length > 0 && <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-rose-500" />}
            </button>
            {bell && (
              <div className="absolute right-0 top-full z-50 pt-2">
                <div className="card max-h-[75vh] w-80 overflow-y-auto p-2">
                  <div className="px-3 py-2 text-sm font-bold">Notifications</div>
                  {!notifications.length && <p className="px-3 pb-3 text-sm text-slate-500">Nothing new.</p>}
                  {notifications.map((n, i) => {
                    const Row = n.to ? Link : 'div'
                    return (
                      <Row key={i} {...(n.to && { to: n.to, onClick: () => setBell(false) })} className="flex gap-3 rounded-xl px-3 py-2.5 hover:bg-slate-50">
                        <span className="text-lg">{n.icon}</span>
                        <div className="min-w-0">
                          {n.title && <div className="text-sm font-bold text-slate-900">{n.title}</div>}
                          <div className="text-sm text-slate-700">{n.text}</div>
                          {n.lines && <ul className="my-1 list-disc pl-4 text-xs text-slate-600">{n.lines.map((x) => <li key={x}>{x}</li>)}</ul>}
                          {n.tag && <div className="chip my-1 bg-brand-50 text-brand-700">{n.tag}</div>}
                          <div className="text-xs text-slate-400">{n.time}</div>
                        </div>
                      </Row>
                    )
                  })}
                </div>
              </div>
            )}
          </div>
          {user && <div className="flex items-center gap-2">
            <span className="grid h-9 w-9 place-items-center rounded-full bg-gradient-to-br from-sun-300 to-sun-500 text-sm font-bold text-brand-950">{user.initials}</span>
            <div className="hidden text-sm leading-tight sm:block"><div className="font-semibold text-slate-800">{user.name}</div><div className="text-xs text-slate-500">{user.role}</div></div>
          </div>}
        </header>
        <main className="p-4 sm:p-6 lg:p-8">{sample && <SampleNote className="mb-6" />}{children}</main>
      </div>
      <Toasts />
    </div>
  )
}

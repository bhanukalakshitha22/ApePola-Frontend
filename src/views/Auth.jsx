'use client'
import { useState } from 'react'
import { Link, useNavigate } from '@/lib/router'
import { Smartphone, Mail, ShoppingBasket, Store, LayoutDashboard, Bike, ShieldCheck, ArrowRight } from 'lucide-react'
import { useApp } from '@/context/AppContext'
import { Logo } from '@/components/ui'

export default function Auth({ mode = 'login' }) {
  const { setUser, toast } = useApp()
  const navigate = useNavigate()
  const [via, setVia] = useState('mobile')
  const [otpSent, setOtpSent] = useState(false)
  const isLogin = mode === 'login'

  const demo = (role, to, name) => {
    setUser({ name, role, email: `${role}@example.lk` })
    toast(`Signed in as demo ${role}`)
    navigate(to)
  }

  const submit = (e) => {
    e.preventDefault()
    if (!isLogin && !otpSent) { setOtpSent(true); toast('Verification code sent (demo code: 123456)'); return }
    setUser({ name: 'Ishara Dissanayake', role: 'customer', email: 'ishara@example.lk' })
    toast(isLogin ? 'Welcome back!' : 'Account created and verified 🎉')
    navigate('/')
  }

  return (
    <div className="grid min-h-[calc(100vh-160px)] lg:grid-cols-2">
      <div className="relative hidden overflow-hidden bg-gradient-to-br from-brand-700 to-brand-900 p-12 lg:flex lg:flex-col lg:justify-between">
        <div className="leaf-pattern absolute inset-0" />
        <div className="absolute -right-20 bottom-10 h-80 w-80 rounded-full bg-sun-400/20 blur-3xl" />
        <div className="relative"><Logo light /></div>
        <div className="relative">
          <h2 className="text-4xl font-extrabold leading-tight text-white">Support local.<br /><span className="text-sun-300">Shop direct from the source.</span></h2>
          <p className="mt-4 max-w-md text-brand-100">Thousands of farmers, artisans and home-based entrepreneurs are waiting to serve you.</p>
          <div className="mt-8 flex gap-3 text-6xl">🥕 🧺 🍯 👘 🌶️</div>
        </div>
        <div className="relative flex items-center gap-2 text-sm text-brand-200"><ShieldCheck size={16} className="text-sun-300" /> Your data is protected and never shared with sellers.</div>
      </div>

      <div className="flex items-center justify-center p-6 sm:p-12">
        <div className="w-full max-w-md">
          <h1 className="text-3xl font-extrabold text-slate-900">{isLogin ? 'Welcome back 👋' : 'Create your account'}</h1>
          <p className="mt-1 text-slate-500">{isLogin ? 'Log in to track orders and checkout faster.' : 'Register with your mobile number or email.'}</p>

          <div className="mt-6 grid grid-cols-2 rounded-xl bg-slate-100 p-1">
            {[['mobile', 'Mobile number', Smartphone], ['email', 'Email', Mail]].map(([k, l, Icon]) => (
              <button key={k} onClick={() => setVia(k)} className={`flex items-center justify-center gap-2 rounded-lg py-2 text-sm font-semibold ${via === k ? 'bg-white text-brand-700 shadow' : 'text-slate-500'}`}><Icon size={15} /> {l}</button>
            ))}
          </div>

          <form onSubmit={submit} className="mt-6 space-y-4">
            {!isLogin && <div><label className="label">Full name</label><input required className="input" placeholder="Your name" /></div>}
            {via === 'mobile' ? (
              <div><label className="label">Mobile number</label><div className="flex"><span className="grid place-items-center rounded-l-xl border border-r-0 border-slate-200 bg-slate-50 px-3 text-sm text-slate-500">+94</span><input required className="input rounded-l-none" placeholder="77 123 4567" /></div></div>
            ) : (
              <div><label className="label">Email</label><input required type="email" className="input" placeholder="you@example.lk" /></div>
            )}
            <div>
              <div className="flex justify-between"><label className="label">Password</label>{isLogin && <button type="button" onClick={() => toast('Password reset link sent')} className="text-xs font-semibold text-brand-700">Forgot password?</button>}</div>
              <input required type="password" className="input" placeholder="••••••••" />
            </div>
            {otpSent && <div><label className="label">Verification code</label><input required className="input tracking-[0.5em]" placeholder="123456" maxLength={6} /></div>}
            {!isLogin && <label className="flex items-start gap-2 text-sm text-slate-600"><input required type="checkbox" className="mt-1 accent-brand-600" /> I agree to the ApePola terms of service and privacy policy.</label>}
            <button className="btn-primary w-full py-3">{isLogin ? 'Log in' : otpSent ? 'Verify & create account' : 'Send verification code'} <ArrowRight size={16} /></button>
          </form>

          <p className="mt-5 text-center text-sm text-slate-500">
            {isLogin ? <>New to ApePola? <Link to="/register" className="font-semibold text-brand-700">Create an account</Link></> : <>Already registered? <Link to="/login" className="font-semibold text-brand-700">Log in</Link></>}
          </p>

          <div className="mt-8 rounded-2xl border border-sun-200 bg-sun-50 p-4">
            <div className="mb-3 text-xs font-bold uppercase tracking-wide text-sun-600">Demo access — explore each role</div>
            <div className="grid grid-cols-2 gap-2">
              <button onClick={() => demo('customer', '/', 'Ishara Dissanayake')} className="btn-outline justify-start bg-white text-xs"><ShoppingBasket size={15} /> Customer</button>
              <button onClick={() => demo('seller', '/seller', 'Kumari Perera')} className="btn-outline justify-start bg-white text-xs"><Store size={15} /> Entrepreneur</button>
              <button onClick={() => demo('admin', '/admin', 'Dilani (Admin)')} className="btn-outline justify-start bg-white text-xs"><LayoutDashboard size={15} /> Admin / Finance</button>
              <button onClick={() => demo('delivery', '/delivery', 'Saman Kumara')} className="btn-outline justify-start bg-white text-xs"><Bike size={15} /> Delivery partner</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

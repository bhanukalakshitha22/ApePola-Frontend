'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowRight, Mail, ShieldCheck, Smartphone } from 'lucide-react'
import { useApp } from '@/context/AppContext'
import { Logo } from '@/components/ui'
import { PolicyLink } from '@/components/PolicyLink'
import { Link, localize, useSearchParams } from '@/lib/router'
import { problemText, useForgotPasswordMutation, useLoginMutation, useRegisterMutation, useResetPasswordMutation, useSendCodeMutation, useVerifyMutation } from '@/store/api'
import { useSessionStatus } from '@/store/hooks'

/** Only a page of this website, so nobody can make a login link that leads somewhere else. */
const safeNext = (to) => (to && /^\/(?![/\\])/.test(to) && !/[\\\s]/.test(to) ? to : '/')
const AGAIN = 60 // seconds. The backend sends at most one code each minute.

function Contact({ via, setVia, value, onChange }) {
  return (
    <>
      <div className="grid grid-cols-2 rounded-xl bg-slate-100 p-1">
        {[['mobile', 'Mobile number', Smartphone], ['email', 'Email', Mail]].map(([k, l, Icon]) => (
          <button key={k} type="button" aria-pressed={via === k} onClick={() => { setVia(k); onChange('') }} className={`flex items-center justify-center gap-2 rounded-lg py-2 text-sm font-semibold ${via === k ? 'bg-white text-brand-700 shadow' : 'text-slate-500'}`}><Icon size={15} /> {l}</button>
        ))}
      </div>
      {via === 'mobile' ? (
        <label className="block"><span className="label">Mobile number</span><input required type="tel" autoComplete="tel" className="input" placeholder="077 123 4567" value={value} onChange={(e) => onChange(e.target.value)} /></label>
      ) : (
        <label className="block"><span className="label">Email</span><input required type="email" autoComplete="email" className="input" placeholder="you@example.lk" value={value} onChange={(e) => onChange(e.target.value)} /></label>
      )}
    </>
  )
}
const Password = ({ label = 'Password', fresh, value, onChange }) => (
  <label className="block"><span className="label">{label}</span><input required type="password" minLength={fresh ? 8 : undefined} maxLength={128} autoComplete={fresh ? 'new-password' : 'current-password'} className="input" placeholder={fresh ? '8 letters or more' : ''} value={value} onChange={(e) => onChange(e.target.value)} /></label>
)

/** The 6-digit code, and a button to ask for a new one. */
function Code({ contact, value, onChange, onAgain }) {
  const [wait, setWait] = useState(AGAIN)
  useEffect(() => {
    if (!wait) return
    const t = setTimeout(() => setWait(wait - 1), 1000)
    return () => clearTimeout(t)
  }, [wait])
  return (
    <div>
      <label className="block"><span className="label">6-digit code</span><input required autoFocus inputMode="numeric" autoComplete="one-time-code" pattern="\d{6}" title="6 digits" maxLength={6} className="input tracking-[0.5em]" value={value} onChange={(e) => onChange(e.target.value.replace(/\D/g, ''))} /></label>
      <p className="mt-2 text-xs text-slate-500">We sent it to <b>{contact}</b>. It can take a minute. {wait > 0 ? `You can ask for a new code in ${wait} seconds.` : <button type="button" className="font-semibold text-brand-700" onClick={async () => { if (await onAgain()) setWait(AGAIN) }}>Send a new code</button>}</p>
    </div>
  )
}

const TITLES = {
  login: ['Welcome back 👋', 'Log in to see your cart and favourites.'], register: ['Create your account', 'Register with your mobile number or email.'],
  verify: ['Enter your code', 'This shows us that the number or email is yours.'], forgot: ['Forgot your password?', 'We send you a code to choose a new one.'], reset: ['Choose a new password', 'You will be logged out on your other devices.'],
}

export default function Auth({ mode = 'login' }) {
  const { lang, toast } = useApp()
  const router = useRouter()
  const next = useSearchParams()[0].get('next')
  const status = useSessionStatus()
  const [step, setStep] = useState(mode)
  const [via, setVia] = useState('mobile')
  const [f, setF] = useState({ name: '', contact: '', password: '', code: '' })
  const [problem, setProblem] = useState('')
  const [login, a] = useLoginMutation()
  const [register, b] = useRegisterMutation()
  const [verify, c] = useVerifyMutation()
  const [sendCode, d] = useSendCodeMutation()
  const [forgot, e] = useForgotPasswordMutation()
  const [reset, g] = useResetPasswordMutation()
  const busy = [a, b, c, d, e, g].some((x) => x.isLoading)
  const set = (key) => (value) => setF((x) => ({ ...x, [key]: value }))
  const go = (to) => { setProblem(''); setF((x) => ({ ...x, code: '', ...(to === 'reset' && { password: '' }) })); setStep(to) }

  // After a login, and also when someone who is already logged in opens this page.
  useEffect(() => { if (status === 'user') router.replace(localize(safeNext(next), lang)) }, [status, next, lang, router])

  /** Runs one request. Gives its error code when something is wrong. */
  const send = async (request) => {
    setProblem('')
    const { error } = await request
    if (error) setProblem(problemText(error))
    return error ? error.data?.code ?? 'NO_ANSWER' : null
  }
  const steps = {
    login: async () => {
      if ((await send(login({ contact: f.contact, password: f.password }))) !== 'ACCOUNT_NOT_VERIFIED') return
      const error = await send(sendCode(f.contact)) // the account waits for its code
      if (!error || error === 'TOO_MANY_TRIES') go('verify')
    },
    register: async () => { if (!(await send(register({ name: f.name.trim(), contact: f.contact, password: f.password, language: lang })))) go('verify') },
    verify: async () => { if (!(await send(verify({ contact: f.contact, code: f.code })))) toast('Welcome to ApePola! 🎉') },
    forgot: async () => { if (!(await send(forgot(f.contact)))) go('reset') },
    reset: async () => {
      if (await send(reset({ contact: f.contact, code: f.code, password: f.password }))) return
      if (!(await send(login({ contact: f.contact, password: f.password })))) toast('Your new password is saved')
      else go('login')
    },
  }
  const again = async () => {
    const error = await send(step === 'reset' ? forgot(f.contact) : sendCode(f.contact))
    if (!error) toast('We sent a new code')
    return !error
  }
  const [title, text] = TITLES[step]
  const other = next ? `?next=${encodeURIComponent(next)}` : ''

  return (
    <div className="grid min-h-[calc(100vh-160px)] lg:grid-cols-2">
      <div className="relative hidden overflow-hidden bg-gradient-to-br from-brand-700 to-brand-900 p-12 lg:flex lg:flex-col lg:justify-between">
        <div className="leaf-pattern absolute inset-0" />
        <div className="absolute -right-20 bottom-10 h-80 w-80 rounded-full bg-sun-400/20 blur-3xl" />
        <div className="relative"><Logo light /></div>
        <div className="relative">
          <h2 className="text-4xl font-extrabold leading-tight text-white">Support local.<br /><span className="text-sun-300">Shop direct from the source.</span></h2>
          <p className="mt-4 max-w-md text-brand-100">Farmers, artisans and home-based entrepreneurs from all over Sri Lanka, in one place.</p>
          <div className="mt-8 flex gap-3 text-6xl">🥕 🧺 🍯 👘 🌶️</div>
        </div>
        <div className="relative flex items-center gap-2 text-sm text-brand-200"><ShieldCheck size={16} className="text-sun-300" /> We never show your password to anyone.</div>
      </div>

      <div className="flex items-center justify-center p-6 sm:p-12">
        <div className="w-full max-w-md">
          <h1 className="text-3xl font-extrabold text-slate-900">{title}</h1>
          <p className="mt-1 text-slate-500">{text}</p>
          <form key={step} onSubmit={(ev) => { ev.preventDefault(); if (!busy) steps[step]() }} className="mt-6 space-y-4">
            {step === 'register' && <label className="block"><span className="label">Full name</span><input required maxLength={100} autoComplete="name" className="input" placeholder="Your name" value={f.name} onChange={(ev) => set('name')(ev.target.value)} /></label>}
            {['login', 'register', 'forgot'].includes(step) && <Contact via={via} setVia={setVia} value={f.contact} onChange={set('contact')} />}
            {['verify', 'reset'].includes(step) && <Code contact={f.contact} value={f.code} onChange={set('code')} onAgain={again} />}
            {step === 'login' && <Password value={f.password} onChange={set('password')} />}
            {step === 'register' && <Password fresh value={f.password} onChange={set('password')} />}
            {step === 'reset' && <Password fresh label="New password" value={f.password} onChange={set('password')} />}
            {step === 'login' && <button type="button" onClick={() => go('forgot')} className="text-xs font-semibold text-brand-700">Forgot password?</button>}
            {step === 'register' && <label className="flex items-start gap-2 text-sm text-slate-600"><input required type="checkbox" className="mt-1 accent-brand-600" /> <span>I agree to the ApePola <PolicyLink slug="terms">terms of service</PolicyLink> and <PolicyLink slug="privacy">privacy policy</PolicyLink>.</span></label>}
            {problem && <p role="alert" className="rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-700">{problem}</p>}
            <button disabled={busy || status === 'user'} className="btn-primary w-full py-3">{busy ? 'One moment…' : { login: 'Log in', register: 'Send verification code', verify: 'Confirm', forgot: 'Send code', reset: 'Save new password' }[step]} <ArrowRight size={16} /></button>
          </form>
          <p className="mt-5 text-center text-sm text-slate-500">
            {step === 'login' && <>New to ApePola? <Link to={`/register${other}`} className="font-semibold text-brand-700">Create an account</Link></>}
            {step === 'register' && <>Already registered? <Link to={`/login${other}`} className="font-semibold text-brand-700">Log in</Link></>}
            {['verify', 'forgot', 'reset'].includes(step) && <button type="button" onClick={() => go(mode)} className="font-semibold text-brand-700">Go back</button>}
          </p>
        </div>
      </div>
    </div>
  )
}

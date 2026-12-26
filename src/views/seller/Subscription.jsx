'use client'
// The plan of a business (SUB-01 to SUB-05). The Business plan is paid for one month at a time, on PayHere's page.
import { useEffect, useRef, useState } from 'react'
import { Crown } from 'lucide-react'
import { useDispatch } from 'react-redux'
import { NotHere, Problem, Title } from '@/components/finance'
import { PlanCards, PlanComparison } from '@/components/plans'
import { Modal } from '@/components/ui'
import { BusinessGate } from '@/components/wholesale'
import { fmtDate, useApp } from '@/context/AppContext'
import { rs } from '@/lib/product'
import { usePaymentMethodsQuery, usePlansQuery, useSellerApplicationQuery } from '@/store/api'
import { goToPayHere } from '@/store/hooks'
import { usePayPlanMutation, wholesaleApi } from '@/store/wholesale'

const WAIT = 'ap.plan' // Set before PayHere opens: the end of the plan at that moment.
const waited = () => { try { return JSON.parse(sessionStorage.getItem(WAIT)) } catch { return null } }
const forget = () => { try { sessionStorage.removeItem(WAIT) } catch { /* private window */ } }

function Pay({ price, renews, endsAt, onClose }) {
  const { user } = useApp()
  const { data: methods, error: no } = usePaymentMethodsQuery()
  const [start, { error }] = usePayPlanMutation()
  const [leaving, setLeaving] = useState(false)
  const [payer, setPayer] = useState({ email: '', phone: '' })
  const sent = useRef(false)
  const asks = [!user?.email && ['email', 'Email', { type: 'email', autoComplete: 'email' }], !user?.phone && ['phone', 'Mobile number', { type: 'tel', autoComplete: 'tel', placeholder: '077 123 4567' }]].filter(Boolean)
  const pay = async (e) => {
    e.preventDefault()
    if (sent.current) return
    sent.current = true
    setLeaving(true)
    const { data } = await start(Object.fromEntries(asks.map(([k]) => [k, payer[k].trim()])))
    if (data) {
      try { sessionStorage.setItem(WAIT, JSON.stringify({ endsAt: endsAt ?? null, at: Date.now() })) } catch { /* then the page only does not say that it waits */ }
      return goToPayHere(data.form, window.location.pathname)
    }
    sent.current = false
    setLeaving(false)
  }
  return (
    <Modal open onClose={leaving ? () => {} : onClose} title={renews ? 'Pay one more month' : 'Start the Business plan'}>
      <form onSubmit={pay} className="space-y-4 text-sm">
        <p>You pay <b>{rs(price)}</b> for one month. {renews ? `It starts after the time that you already paid, on ${fmtDate(endsAt)}.` : 'It starts at once, after PayHere tells us about your payment.'} It does not renew by itself, so we never take money without you.</p>
        {asks.map(([k, label, props]) => <label key={k} className="block"><span className="label">{label}</span><input required maxLength={100} className="input" value={payer[k]} onChange={(e) => setPayer({ ...payer, [k]: e.target.value })} {...props} /></label>)}
        {asks.length > 0 && <p className="text-xs text-slate-500">PayHere, the payment company, needs this. We use it only for this payment.</p>}
        <Problem error={error ?? no}>{methods && !methods.card && 'Card payment is not possible at the moment. Please try again later.'}</Problem>
        <button disabled={leaving || !methods?.card} className="btn-primary w-full">{leaving ? 'Opening PayHere…' : `Pay ${rs(price)} with a card`}</button>
        <p className="text-center text-xs text-slate-500">You pay on PayHere’s secure page. ApePola never sees your card number.</p>
      </form>
    </Modal>
  )
}

function Plan() {
  const { toast } = useApp()
  const dispatch = useDispatch()
  const [before, setBefore] = useState(null)
  useEffect(() => { const w = waited(); if (w && Date.now() - w.at < 3_600_000) setBefore(w); else forget() }, [])
  const { data: app, error, refetch } = useSellerApplicationQuery(undefined, { refetchOnMountOrArgChange: true, refetchOnFocus: true, pollingInterval: before ? 5000 : 0 })
  const { data: plans, error: no, refetch: again } = usePlansQuery()
  const [paying, setPaying] = useState(false)
  const endsAt = app?.plan?.endsAt ?? null
  const arrived = before && app && endsAt && endsAt !== before.endsAt
  useEffect(() => {
    if (!arrived) return
    forget()
    setBefore(null)
    dispatch(wholesaleApi.util.invalidateTags(['Business'])) // wholesale is open now, also in the menu
    toast('We got your payment. Thank you!')
  }, [arrived, toast, dispatch])
  if (!app || !plans) return <NotHere error={error ?? no} retry={() => { refetch(); again() }} />
  const business = app.plan?.name === 'business'
  const price = plans.find((p) => p.name === 'business').monthlyPrice
  const days = business ? Math.ceil((Date.parse(endsAt) - Date.now()) / 86_400_000) : 0
  return (
    <div className="space-y-6">
      <Title title="My plan" text="Sell to customers for free. Pay only when you want to trade with other businesses." />
      {before && <div role="status" className="flex flex-wrap items-center gap-3 rounded-xl bg-sun-50 p-4 text-sm ring-1 ring-sun-200"><span className="min-w-0 flex-1">Did you pay? PayHere tells us in about a minute, and then this page changes by itself.</span><button type="button" className="btn-ghost px-3 py-1.5 text-xs" onClick={() => { forget(); setBefore(null) }}>I did not pay</button></div>}
      <section className="card flex flex-wrap items-center gap-4 p-6" data-plan={app.plan?.name}>
        <span className={`grid h-14 w-14 place-items-center rounded-2xl ${business ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-500'}`}><Crown /></span>
        <div className="min-w-0 flex-1 basis-52"><div className="text-sm text-slate-500">You have now</div><h2 className="text-2xl font-extrabold">{business ? 'Business' : 'Standard'}</h2>
          <p className="text-sm text-slate-600">{business ? `Paid until ${fmtDate(endsAt, true)}${days <= 7 ? ` · ${days} day${days === 1 ? '' : 's'} left` : ''}` : 'Free, for as long as you like'}</p></div>
        <button type="button" className="btn-primary" onClick={() => setPaying(true)}><Crown size={16} /> {business ? 'Pay one more month' : 'Start the Business plan'}</button>
      </section>
      <PlanCards known={plans} currentId={app.plan?.name} action={(p) => (p.id === app.plan?.name ? <p className="text-center text-sm font-semibold text-brand-700">You have this plan</p> : p.b2b ? <button type="button" className="btn-primary w-full" onClick={() => setPaying(true)}>Start the Business plan</button> : <p className="text-center text-sm text-slate-500">You go back to this by itself when Business ends</p>)} />
      <PlanComparison known={plans} currentId={app.plan?.name} />
      <p className="text-sm text-slate-500">When the Business plan ends, you can still read your chats, and your wholesale orders continue. New messages, quotations and requests wait until you pay again.</p>
      {paying && <Pay price={price} renews={business} endsAt={endsAt} onClose={() => setPaying(false)} />}
    </div>
  )
}
export const Subscription = () => <BusinessGate path="/seller/subscription"><Plan /></BusinessGate>

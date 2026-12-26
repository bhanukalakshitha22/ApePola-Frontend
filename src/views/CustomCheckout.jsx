'use client'
import { useRef, useState } from 'react'
import { useAddressText } from '@/components/address'
import { OfferCard } from '@/components/customOrders'
import LoginGate, { Loading } from '@/components/LoginGate'
import { PaymentChoice, usePaymentChoice } from '@/components/payment'
import { PolicyLink } from '@/components/PolicyLink'
import { EmptyState } from '@/components/ui'
import { useApp } from '@/context/AppContext'
import { rs } from '@/lib/product'
import { Link, useNavigate, useParams } from '@/lib/router'
import { problemText, useCustomCheckoutMutation, useCustomRequestQuery } from '@/store/api'
import { usePay } from '@/store/hooks'

/** Pays an accepted offer. The prices, the delivery and the address are agreed, and the cart stays as it is (CUS-06). */
function Form({ id }) {
  const { toast } = useApp()
  const go = useNavigate()
  const where = useAddressText()
  const { data: r, error, refetch } = useCustomRequestQuery({ who: 'customer', id }, { refetchOnMountOrArgChange: true })
  const [place, { isLoading }] = useCustomCheckoutMutation()
  const { pay } = usePay()
  const choice = usePaymentChoice('card')
  const [problem, setProblem] = useState('')
  const [placed, setPlaced] = useState(false)
  const working = useRef(false)
  const back = <Link to={`/account/custom-orders/${id}`} className="btn-primary">See my request</Link>
  if (placed) return <div className="container-x py-24 text-center" role="status"><div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-brand-100 border-t-brand-600" /><p className="mt-4 font-semibold text-slate-700">Your order is saved. Taking you to the payment…</p></div>
  if (!r) return error ? <div className="container-x py-16"><EmptyState emoji="🌧️" title="We can’t open this now" text={problemText(error)} action={<button className="btn-primary" onClick={refetch}>Try again</button>} /></div> : <Loading />
  if (r.status !== 'waiting_payment') return <div className="container-x py-16"><EmptyState emoji="📄" title="This offer does not wait for a payment" action={back} /></div>

  const submit = async (e) => {
    e.preventDefault()
    if (working.current || !choice.ready) return
    working.current = true
    setProblem('')
    const { data, error: no } = await place({ id, paymentMethod: choice.method })
    if (no) { working.current = false; return setProblem(problemText(no)) }
    setPlaced(true)
    if (choice.method === 'bank') return go(`/order-success/${data.orderNumber}`)
    const wrong = await pay(data.orderNumber, choice.method, choice.body)
    if (wrong) { toast(wrong, 'error'); go(`/account/orders/${data.orderNumber}`) } // the order is saved, and can be paid there
  }
  const pickup = r.offer.delivery.method === 'pickup'
  return (
    <div className="bg-slate-50/60">
      <form className="container-x py-8" onSubmit={submit}>
        <h1 className="text-3xl font-extrabold tracking-tight">Pay for your custom order</h1>
        <p className="mt-1 text-slate-500">{r.number} from {r.shop.name}</p>
        <div className="mt-8 grid grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-[minmax(0,1fr)_400px]">
          <div className="space-y-5">
            {!pickup && <section className="card p-6"><h2 className="mb-2 font-bold">It goes to</h2><p className="break-words text-sm"><b>{r.to.name}</b><br />{where(r.to)}<br />+{r.to.phone}</p><p className="mt-2 text-xs text-slate-500">The delivery price in the offer is for this address.</p></section>}
            <section className="card p-6"><h2 className="mb-4 font-bold">How do you want to pay?</h2><PaymentChoice choice={choice} /></section>
          </div>
          <div className="space-y-4">
            <div className="card p-0"><OfferCard offer={r.offer} /></div>
            <p className="rounded-xl bg-sun-50 p-3 text-sm">This product is made only for you. After you pay, you can cancel only if the shop agrees.</p>
            {problem && <p role="alert" className="rounded-xl bg-rose-50 p-3 text-sm text-rose-700">{problem}</p>}
            <button disabled={!choice.ready || isLoading} className="btn-primary w-full py-3.5 text-base">{isLoading ? 'One moment…' : `Place order · ${rs(r.offer.total)}`}</button>
            <p className="text-center text-xs text-slate-500">By placing your order you agree to the ApePola <PolicyLink slug="terms">terms</PolicyLink> and <PolicyLink slug="returns">return policy</PolicyLink>.</p>
            <Link to={`/account/custom-orders/${id}`} className="btn-ghost w-full">Back to my request</Link>
          </div>
        </div>
      </form>
    </div>
  )
}
export default function CustomCheckout() {
  const { id } = useParams()
  return <LoginGate path={`/checkout/custom/${id}`} text="Log in to pay for your custom order."><Form id={id} /></LoginGate>
}

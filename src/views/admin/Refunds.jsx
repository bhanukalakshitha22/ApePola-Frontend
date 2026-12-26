'use client'
import { useState } from 'react'
import { Copyable, Fact, FinanceGate, StepForm, Tabs } from '@/components/finance'
import { Chip, NEWS, Wait } from '@/components/order'
import { Pages } from '@/components/Pages'
import { EmptyState, Modal } from '@/components/ui'
import { fmtDate, useApp } from '@/context/AppContext'
import { METHODS, refundReason, refundWorkLook, REFUND_TABS } from '@/lib/order'
import { rs } from '@/lib/product'
import { useSearchParams } from '@/lib/router'
import { problemText, useAllRefundsQuery, useMoveRefundMutation } from '@/store/api'

/** What finance can do now. The backend has the same rules, and its answer counts. */
function Work({ refund: r, busy, go }) {
  const [failing, setFailing] = useState(false)
  const bank = r.method === 'bank'
  const act = (step, label, look = 'btn-primary w-full') => <button disabled={busy} className={look} onClick={() => go(step)}>{busy ? 'One moment…' : label}</button>
  if (r.status === 'account_needed') return <p className="rounded-xl bg-sun-50 p-3">We asked the customer for a bank account. You can go on when they answer.</p>
  if (r.status === 'requested') {
    return bank ? <>
      <p className="rounded-xl bg-sun-50 p-3">Press the button before you send the money. After that, the customer can’t change the bank account.</p>
      {act('approve', 'Start the bank transfer')}
    </> : <>
      <p className="rounded-xl bg-sun-50 p-3">PayHere sends {rs(r.amount)} back at once. This cannot be undone.</p>
      {act('approve', `Give ${rs(r.amount)} back`)}
      {act('use-bank', 'Pay to a bank account instead', 'btn-ghost w-full')}
    </>
  }
  if (r.status === 'failed') {
    return <>
      {act('approve', 'Try again')}
      {act('use-bank', bank ? 'Ask for another bank account' : 'Pay to a bank account instead', 'btn-outline w-full')}
    </>
  }
  if (r.status !== 'processing') return null
  return <>
    {!failing && <p className="rounded-xl bg-sun-50 p-3">{bank ? 'Send the money now from ApePola’s bank account, to the account above.' : 'First look in the PayHere portal. Is this refund there? Then enter its number.'}</p>}
    {failing
      ? <StepForm key="failed" label="What went wrong? Only staff see this." field="reason" button="Save the problem" danger busy={busy} onSend={(b) => go('failed', b)} />
      : <StepForm key="paid" label={bank ? 'Reference number from the bank' : 'Refund number in the PayHere portal'} field="bankReference" button="The money is sent" busy={busy} onSend={(b) => go('paid', b)} />}
    <button type="button" disabled={busy} className="btn-ghost w-full" onClick={() => setFailing(!failing)}>{failing ? 'Back' : bank ? 'The transfer did not work' : 'It is not in the portal'}</button>
  </>
}

const DONE = { approve: 'The money is on its way back', paid: 'Done. We told the customer.', failed: 'Saved. You can try again.', 'use-bank': 'We asked the customer for a bank account' }

function RefundModal({ refund, onClose }) {
  const { toast } = useApp()
  const [move, { isLoading, error }] = useMoveRefundMutation()
  const [r, setR] = useState(refund)
  const go = async (step, body) => {
    if (isLoading) return
    const { data } = await move({ id: r.id, step, ...body })
    if (!data) return
    setR({ ...r, ...data })
    // After "start", the window stays open with the bank account. When PayHere says no, it shows why.
    if (step === 'approve' && data.status !== 'paid') return
    toast(DONE[step])
    onClose()
  }
  const a = r.bankAccount
  return (
    <Modal open onClose={onClose} title={`Refund ${r.number}`}>
      <div className="space-y-4 text-sm">
        <dl className="divide-y divide-slate-100">
          <Fact label="Amount"><span className="text-lg text-brand-800">{rs(r.amount)}</span></Fact>
          <Fact label="Status"><Chip look={refundWorkLook(r.status)} /></Fact>
          <Fact label="Customer">{r.customer.name}{r.customer.phone && <><br /><a className="font-normal text-brand-700" href={`tel:+${r.customer.phone}`}>+{r.customer.phone}</a></>}</Fact>
          {r.orderNumber && <Fact label="Order">{r.parcelNumber ?? r.orderNumber}</Fact>}
          <Fact label="Why">{refundReason(r.reason)}</Fact>
          <Fact label="Customer paid">{rs(r.payment.amount)} · {METHODS[r.payment.method]}</Fact>
          {r.payment.gatewayRef && <Fact label="PayHere payment"><Copyable text={r.payment.gatewayRef} /></Fact>}
          {a && r.status !== 'account_needed' && <>
            <Fact label="Bank">{a.bank}, {a.branch}</Fact>
            <Fact label="Name on the account">{a.accountName}</Fact>
            <Fact label="Account number"><Copyable text={a.accountNumber} /></Fact>
          </>}
          {r.reference && <Fact label="Reference">{r.reference}</Fact>}
          {r.paidAt && <Fact label="Paid back">{fmtDate(r.paidAt, true)}{r.handler && <><br />by {r.handler}</>}</Fact>}
        </dl>
        {r.problem && <p role="status" className="break-words rounded-xl bg-rose-50 p-3 text-rose-700">{r.problem}</p>}
        {error && <p role="alert" className="text-rose-700">{problemText(error)}</p>}
        <Work key={r.status} refund={r} busy={isLoading} go={go} />
      </div>
    </Modal>
  )
}

function Refunds() {
  const [params, setParams] = useSearchParams()
  const status = REFUND_TABS.some(([x]) => x === params.get('status')) ? params.get('status') : 'requested'
  const page = Math.max(1, Number(params.get('page')) || 1)
  const [refund, setRefund] = useState(null)
  const { data, currentData, error, refetch } = useAllRefundsQuery({ status, page, size: 20 }, { ...NEWS, pollingInterval: 30_000 })
  if (!data) return error ? <EmptyState emoji="🌧️" title="We can’t show this now" text={problemText(error)} action={<button className="btn-primary" onClick={refetch}>Try again</button>} /> : <Wait />
  const work = ['requested', 'processing', 'failed'].includes(status)
  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-extrabold">Refunds</h1>
      <Tabs label="Show refunds" tabs={REFUND_TABS} value={status} counts={data.counts} onChange={(x) => setParams(x === 'requested' ? {} : { status: x })} />
      <div className={currentData ? '' : 'opacity-60'} aria-busy={!currentData}>
        {data.items.length ? (
          <ul className="card divide-y divide-slate-100">
            {data.items.map((r) => (
              <li key={r.id} data-refund={r.parcelNumber ?? r.orderNumber ?? r.number} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-4">
                <div className="min-w-0 flex-1 basis-48"><div className="break-words font-semibold">{r.parcelNumber ?? r.orderNumber ?? r.number} · {r.customer.name}</div><div className="break-words text-xs text-slate-500">{fmtDate(r.createdAt, true)} · {r.method === 'bank' ? 'By bank transfer' : 'By PayHere'} · {refundReason(r.reason)}</div>{r.problem && <div className="break-words text-xs font-semibold text-rose-700">{r.problem}</div>}</div>
                <div className="font-extrabold">{rs(r.amount)}</div>
                <button className={`${work ? 'btn-primary' : 'btn-outline'} px-3 py-1.5 text-xs`} onClick={() => setRefund(r)}>{work ? 'Open' : 'View'}</button>
              </li>
            ))}
          </ul>
        ) : <EmptyState emoji="💸" title={status === 'requested' ? 'Nothing to do' : 'No refunds here'} text={status === 'requested' ? 'New refunds come here by themselves.' : ''} />}
      </div>
      <Pages list={data} />
      {refund && <RefundModal refund={refund} onClose={() => setRefund(null)} />}
    </div>
  )
}

export function AdminRefunds() {
  return <FinanceGate path="/admin/refunds"><Refunds /></FinanceGate>
}

'use client'
import { useRef, useState } from 'react'
import { Fact, FinanceGate, StepForm, Tabs } from '@/components/finance'
import { Chip, NEWS, Wait } from '@/components/order'
import { Pages } from '@/components/Pages'
import { EmptyState, Modal } from '@/components/ui'
import { fmtDate, useApp } from '@/context/AppContext'
import { rs } from '@/lib/product'
import { CLAIM_TABS, claimLook } from '@/lib/returns'
import { useSearchParams } from '@/lib/router'
import { problemText, useCourierClaimsQuery, useMoveClaimMutation } from '@/store/api'

function ClaimModal({ claim: c, onClose }) {
  const { toast } = useApp()
  const [move, { isLoading, error }] = useMoveClaimMutation()
  const [amount, setAmount] = useState(c.claimedAmount)
  const [reference, setReference] = useState('')
  const [lost, setLost] = useState(false)
  const sent = useRef(false)
  const go = async (step, body) => {
    if (sent.current) return
    sent.current = true
    const x = await move({ id: c.id, step, ...body })
    sent.current = false
    if (x.error) return
    toast('Saved')
    onClose()
  }
  return (
    <Modal open onClose={onClose} title={`Claim for ${c.number}`}>
      <div className="space-y-4 text-sm">
        <dl className="divide-y divide-slate-100"><Fact label="Courier">{c.courier}</Fact><Fact label="ApePola paid">{rs(c.claimedAmount)}</Fact><Fact label="Since">{fmtDate(c.createdAt, true)}</Fact></dl>
        <p className="rounded-xl bg-sun-50 p-3">The shop booked this courier, so the shop asks for the compensation. The money goes to ApePola.</p>
        {lost ? <StepForm label="Why does the courier not pay?" field="reason" button="Give up this claim" danger busy={isLoading} onSend={(b) => go('give-up', b)} /> : (
          <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); if (reference.trim()) go('received', { amount: Number(amount), reference: reference.trim() }) }}>
            <label className="block"><span className="label">Money received</span><input required type="number" inputMode="decimal" min="0.01" step="0.01" max={c.claimedAmount} className="input" value={amount} onChange={(e) => setAmount(e.target.value)} /></label>
            <label className="block"><span className="label">Reference number from the bank</span><input required maxLength={100} autoComplete="off" className="input" value={reference} onChange={(e) => setReference(e.target.value)} /></label>
            <button disabled={isLoading} className="btn-primary w-full">Save the money</button>
          </form>
        )}
        {error && <p role="alert" className="text-rose-700">{error.data?.code === 'STATUS' ? 'A colleague already closed this claim.' : problemText(error)}</p>}
        <button type="button" disabled={isLoading} className="btn-ghost w-full" onClick={() => setLost(!lost)}>{lost ? 'Back' : 'The courier does not pay'}</button>
      </div>
    </Modal>
  )
}

function Claims() {
  const [params, setParams] = useSearchParams()
  const status = CLAIM_TABS.some(([x]) => x === params.get('status')) ? params.get('status') : 'open'
  const page = Math.max(1, Number(params.get('page')) || 1)
  const [claim, setClaim] = useState(null)
  const { data, currentData, error, refetch } = useCourierClaimsQuery({ status, page, size: 20 }, { ...NEWS, pollingInterval: 60_000 })
  if (!data) return error ? <EmptyState emoji="🌧️" title="We can’t show this now" text={problemText(error)} action={<button className="btn-primary" onClick={refetch}>Try again</button>} /> : <Wait />
  return (
    <div className="space-y-5">
      <div><h1 className="text-2xl font-extrabold">Courier claims</h1><p className="text-sm text-slate-600">ApePola paid these customers, because a courier broke or lost the product.</p></div>
      <Tabs label="Show claims" tabs={CLAIM_TABS} value={status} onChange={(x) => setParams(x === 'open' ? {} : { status: x })} />
      <div className={currentData ? '' : 'opacity-60'} aria-busy={!currentData}>
        {data.items.length ? (
          <ul className="card divide-y divide-slate-100">
            {data.items.map((c) => (
              <li key={c.id} data-claim={c.number} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-4">
                <div className="min-w-0 flex-1 basis-48"><div className="font-semibold">{c.number} · {c.courier}</div><div className="break-words text-xs text-slate-500">{fmtDate(c.createdAt, true)}{c.reference && ` · Got ${rs(c.receivedAmount)} · ${c.reference}`}{c.note && ` · ${c.note}`}</div></div>
                <div className="font-extrabold">{rs(c.claimedAmount)}</div>
                {c.status === 'open' ? <button className="btn-primary px-3 py-1.5 text-xs" onClick={() => setClaim(c)}>Open</button> : <Chip look={claimLook(c.status)} />}
              </li>
            ))}
          </ul>
        ) : <EmptyState emoji="🚚" title="No claims here" />}
      </div>
      <Pages list={data} />
      {claim && <ClaimModal claim={claim} onClose={() => setClaim(null)} />}
    </div>
  )
}
export function AdminCourierClaims() {
  return <FinanceGate path="/admin/courier-claims"><Claims /></FinanceGate>
}

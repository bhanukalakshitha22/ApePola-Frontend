'use client'
import { useState } from 'react'
import { Check, X } from 'lucide-react'
import { Fact, FileView, FinanceGate, Tabs } from '@/components/finance'
import { Chip, NEWS, Wait } from '@/components/order'
import { Pages } from '@/components/Pages'
import { EmptyState, Modal } from '@/components/ui'
import { fmtDate, useApp } from '@/context/AppContext'
import { slipLook, SLIP_TABS } from '@/lib/order'
import { rs } from '@/lib/product'
import { useSearchParams } from '@/lib/router'
import { problemText, useDecideSlipMutation, useSlipFileMutation, useSlipsQuery } from '@/store/api'

const REASONS = ['We can’t read the slip. Please send a clearer photo.', 'The amount is not the same as your order.', 'The money is not in our account yet.', 'This slip is for another payment.']

function SlipModal({ slip: s, onClose }) {
  const { toast } = useApp()
  const [decide, { isLoading, error, reset }] = useDecideSlipMutation()
  const [refusing, setRefusing] = useState(false)
  const [reference, setReference] = useState('')
  const [reason, setReason] = useState('')
  const open = s.status === 'waiting'
  const turn = (x) => { setRefusing(x); reset() }
  const submit = async (e) => {
    e.preventDefault()
    const body = refusing ? { reason: reason.trim() } : { bankReference: reference.trim() }
    if (isLoading || !Object.values(body)[0]) return
    if ((await decide({ id: s.id, step: refusing ? 'reject' : 'approve', ...body })).error) return
    toast(refusing ? 'Rejected. We told the customer.' : s.orderCancelled ? 'Approved. The money must go back to the customer.' : 'Approved. The shops have the order now.')
    onClose()
  }
  return (
    <Modal open wide onClose={onClose} title={`Bank slip for ${s.orderNumber}`}>
      <div className="grid gap-6 md:grid-cols-2">
        <FileView useLink={useSlipFileMutation} id={s.id} alt="The bank slip of the customer" />
        <div className="min-w-0 space-y-4 text-sm">
          <dl className="divide-y divide-slate-100">
            <Fact label="Amount"><span className="text-lg text-brand-800">{rs(s.amount)}</span></Fact>
            <Fact label="Text on the transfer">{s.orderNumber}</Fact>
            <Fact label="Customer">{s.customer.name}</Fact>
            <Fact label="Slip sent">{fmtDate(s.createdAt, true)}</Fact>
            {!open && <Fact label={s.status === 'approved' ? 'Approved' : 'Rejected'}>{fmtDate(s.reviewedAt, true)}{s.reviewer && <><br />by {s.reviewer}</>}</Fact>}
            {s.bankReference && <Fact label="Bank reference">{s.bankReference}</Fact>}
            {s.reason && <Fact label="Reason">{s.reason}</Fact>}
          </dl>
          {open && <>
            {s.orderCancelled && <p className="rounded-xl bg-rose-50 p-3 text-rose-700">This order was cancelled. If the money arrived, approve the slip. We then ask the customer where to send it back.</p>}
            <form onSubmit={submit} className="space-y-3">
              {refusing ? <>
                <div className="flex flex-wrap gap-2">{REASONS.map((x) => <button key={x} type="button" onClick={() => setReason(x)} className="rounded-lg bg-slate-100 px-2.5 py-1.5 text-left text-xs hover:bg-slate-200">{x}</button>)}</div>
                <label className="block"><span className="label">Why? The customer sees this.</span><textarea required rows={3} maxLength={500} value={reason} onChange={(e) => setReason(e.target.value)} className="input" /></label>
              </> : <>
                <p className="rounded-xl bg-sun-50 p-3">First look in ApePola’s bank account. A slip alone does not prove that the money arrived.</p>
                <label className="block"><span className="label">Reference number from the bank</span><input required autoComplete="off" maxLength={60} value={reference} onChange={(e) => setReference(e.target.value)} className="input" /></label>
              </>}
              {error && <p role="alert" className="text-rose-700">{problemText(error)}</p>}
              <div className="flex gap-2">
                <button type="button" disabled={isLoading} className="btn-ghost" onClick={() => turn(!refusing)}>{refusing ? 'Back' : <><X size={14} /> Reject…</>}</button>
                <button disabled={isLoading} className={`${refusing ? 'btn-danger' : 'btn-primary'} flex-1`}>{refusing ? 'Reject the slip' : <><Check size={14} /> The money is here</>}</button>
              </div>
            </form>
          </>}
        </div>
      </div>
    </Modal>
  )
}

function Slips() {
  const [params, setParams] = useSearchParams()
  const status = SLIP_TABS.some(([x]) => x === params.get('status')) ? params.get('status') : 'waiting'
  const page = Math.max(1, Number(params.get('page')) || 1)
  const [slip, setSlip] = useState(null)
  const { data, currentData, error, refetch } = useSlipsQuery({ status, page, size: 20 }, { ...NEWS, pollingInterval: 30_000 })
  if (!data) return error ? <EmptyState emoji="🌧️" title="We can’t show this now" text={problemText(error)} action={<button className="btn-primary" onClick={refetch}>Try again</button>} /> : <Wait />
  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-extrabold">Bank slips</h1>
      <Tabs label="Show slips" tabs={SLIP_TABS} value={status} onChange={(x) => setParams(x === 'waiting' ? {} : { status: x })} />
      <div className={currentData ? '' : 'opacity-60'} aria-busy={!currentData}>
        {data.items.length ? (
          <ul className="card divide-y divide-slate-100">
            {data.items.map((s) => (
              <li key={s.id} data-slip={s.orderNumber} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-4">
                <div className="min-w-0 flex-1 basis-48"><div className="break-words font-semibold">{s.orderNumber} · {s.customer.name}</div><div className="text-xs text-slate-500">Sent {fmtDate(s.createdAt, true)}{s.bankReference && ` · Bank reference ${s.bankReference}`}</div>{s.orderCancelled && <div className="text-xs font-semibold text-rose-700">The order is cancelled</div>}</div>
                <div className="font-extrabold">{rs(s.amount)}</div>
                <Chip look={slipLook(s.status)} />
                <button className={`${s.status === 'waiting' ? 'btn-primary' : 'btn-outline'} px-3 py-1.5 text-xs`} onClick={() => setSlip(s)}>{s.status === 'waiting' ? 'Check' : 'View'}</button>
              </li>
            ))}
          </ul>
        ) : <EmptyState emoji="🧾" title={status === 'waiting' ? 'Nothing to check' : 'No slips here'} text={status === 'waiting' ? 'New slips come here by themselves.' : ''} />}
      </div>
      <Pages list={data} />
      {slip && <SlipModal slip={slip} onClose={() => setSlip(null)} />}
    </div>
  )
}

export function AdminSlips() {
  return <FinanceGate path="/admin/payments"><Slips /></FinanceGate>
}

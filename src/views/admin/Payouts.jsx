'use client'
import { useState } from 'react'
import { Copyable, Fact, FinanceGate, StepForm, Tabs } from '@/components/finance'
import { Chip, NEWS, Wait } from '@/components/order'
import { Pages } from '@/components/Pages'
import { EmptyState, Modal } from '@/components/ui'
import { fmtDate, useApp } from '@/context/AppContext'
import { PAYOUT_TABS, payoutWorkLook } from '@/lib/money'
import { rs } from '@/lib/product'
import { useSearchParams } from '@/lib/router'
import { problemText, useDecideAccountMutation, useMovePayoutMutation, usePayoutsQuery, useShopAccountsQuery } from '@/store/api'

const today = () => new Date(Date.now() + 5.5 * 3_600_000).toISOString().slice(0, 10) // in Sri Lanka

const AccountFacts = ({ account: a }) => <>
  <Fact label="Bank">{a.bank}, {a.branch}</Fact>
  <Fact label="Name on the account">{a.accountName}</Fact>
  <Fact label="Account number"><Copyable text={a.accountNumber} /></Fact>
</>

function PayoutModal({ payout, onClose }) {
  const { toast } = useApp()
  const [move, { isLoading, error, reset }] = useMovePayoutMutation()
  const [p, setP] = useState(payout)
  const [refusing, setRefusing] = useState(false)
  const go = async (step, body) => {
    if (isLoading) return
    const { data } = await move({ id: p.id, step, ...body })
    if (!data) return
    // After "start", the window stays open with the account, for the transfer.
    if (step === 'start') return setP({ ...p, ...data })
    toast(step === 'paid' ? 'Done. We told the shop.' : 'Rejected. The money is back in the shop’s balance.')
    onClose()
  }
  const open = ['requested', 'processing'].includes(p.status)
  return (
    <Modal open onClose={onClose} title={`Payout ${p.number}`}>
      <div className="space-y-4 text-sm">
        <dl className="divide-y divide-slate-100">
          <Fact label="Amount"><span className="text-lg text-brand-800">{rs(p.amount)}</span></Fact>
          <Fact label="Status"><Chip look={payoutWorkLook(p.status)} /></Fact>
          <Fact label="Shop">{p.shop}</Fact>
          <Fact label={open ? 'Pay before the end of' : 'Asked'}>{fmtDate(open ? p.payBy : p.requestedAt)}</Fact>
          <AccountFacts account={p.account} />
          {p.bankReference && <Fact label="Bank reference">{p.bankReference}</Fact>}
          {p.reason && <Fact label="Why">{p.reason}</Fact>}
          {!open && <Fact label={p.status === 'paid' ? 'Paid' : 'Rejected'}>{p.paidAt && fmtDate(p.paidAt, true)}{p.handler && <> by {p.handler}</>}</Fact>}
        </dl>
        {open && !p.account.isActive && <p className="rounded-xl bg-rose-50 p-3 text-rose-700">The shop has a newer bank account now. If the money can’t go to this one, reject the payout. The shop can then ask again.</p>}
        {error && <p role="alert" className="text-rose-700">{problemText(error)}</p>}
        {open && (refusing
          ? <StepForm key="reject" label="Why? The shop sees this." field="reason" button="Reject the payout" danger busy={isLoading} onSend={(b) => go('reject', b)} />
          : p.status === 'requested'
            ? <button disabled={isLoading} className="btn-primary w-full" onClick={() => go('start')}>{isLoading ? 'One moment…' : 'Start the bank transfer'}</button>
            : <>
              <p className="rounded-xl bg-sun-50 p-3">Send the money now from ApePola’s bank account, to the account above.</p>
              <StepForm key="paid" label="Reference number from the bank" field="bankReference" button="The money is sent" busy={isLoading} onSend={(b) => go('paid', b)} />
            </>)}
        {open && refusing && p.status === 'processing' && <p className="rounded-xl bg-rose-50 p-3 text-rose-700">Only reject this if the transfer did not go out. The shop gets the money back in its balance and can ask again.</p>}
        {open && <button type="button" disabled={isLoading} className="btn-ghost w-full" onClick={() => { reset(); setRefusing(!refusing) }}>{refusing ? 'Back' : 'Reject…'}</button>}
      </div>
    </Modal>
  )
}

function AccountModal({ account: a, onClose }) {
  const { toast } = useApp()
  const [decide, { isLoading, error, reset }] = useDecideAccountMutation()
  const [refusing, setRefusing] = useState(false)
  const go = async (step, body) => {
    if (isLoading || (await decide({ id: a.id, step, ...body })).error) return
    toast(step === 'approve' ? 'Approved. We told the shop.' : 'We told the shop')
    onClose()
  }
  return (
    <Modal open onClose={onClose} title="Check a bank account">
      <div className="space-y-4 text-sm">
        <dl className="divide-y divide-slate-100">
          <Fact label="Business">{a.businessName}</Fact>
          <Fact label="Owner, as on the NIC">{a.ownerName}</Fact>
          <AccountFacts account={a} />
          <Fact label="Sent">{fmtDate(a.createdAt, true)}</Fact>
        </dl>
        <p className="rounded-xl bg-sun-50 p-3">The name on the account must be the owner or the business. All payouts of this shop go to this account after you approve it.</p>
        {error && <p role="alert" className="text-rose-700">{problemText(error)}</p>}
        {refusing
          ? <StepForm label="Why? The shop sees this." field="reason" button="Don’t accept the account" danger busy={isLoading} onSend={(b) => go('reject', b)} />
          : <button disabled={isLoading} className="btn-primary w-full" onClick={() => go('approve')}>Approve the account</button>}
        <button type="button" disabled={isLoading} className="btn-ghost w-full" onClick={() => { reset(); setRefusing(!refusing) }}>{refusing ? 'Back' : 'Reject…'}</button>
      </div>
    </Modal>
  )
}

const Row = ({ name, title, lines, late, amount, work, onOpen }) => (
  <li data-row={name} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-4">
    <div className="min-w-0 flex-1 basis-48"><div className="break-words font-semibold">{title}</div><div className="break-words text-xs text-slate-500">{lines}</div>{late && <div className="text-xs font-semibold text-rose-700">{late}</div>}</div>
    {amount && <div className="font-extrabold">{rs(amount)}</div>}
    <button className={`${work ? 'btn-primary' : 'btn-outline'} px-3 py-1.5 text-xs`} onClick={onOpen}>{work ? 'Open' : 'View'}</button>
  </li>
)

function PayoutWork() {
  const [params, setParams] = useSearchParams()
  const status = PAYOUT_TABS.some(([x]) => x === params.get('status')) ? params.get('status') : 'requested'
  const page = Math.max(1, Number(params.get('page')) || 1)
  const checking = status === 'accounts'
  const [open, setOpen] = useState(null)
  const fresh = { ...NEWS, pollingInterval: 30_000 }
  const payouts = usePayoutsQuery({ status: checking ? 'requested' : status, page: checking ? 1 : page, size: 20 }, fresh)
  const accounts = useShopAccountsQuery({ page: checking ? page : 1, size: 20 }, fresh)
  const { data, currentData } = checking ? accounts : payouts
  const error = payouts.error ?? accounts.error
  if (!payouts.data || !accounts.data) return error ? <EmptyState emoji="🌧️" title="We can’t show this now" text={problemText(error)} action={<button className="btn-primary" onClick={() => { payouts.refetch(); accounts.refetch() }}>Try again</button>} /> : <Wait />
  const work = ['requested', 'processing'].includes(status)
  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-extrabold">Seller payouts</h1>
      <Tabs label="Show payouts" tabs={PAYOUT_TABS} value={status} counts={{ ...payouts.data.counts, accounts: accounts.data.total }} onChange={(x) => setParams(x === 'requested' ? {} : { status: x })} />
      <div className={currentData ? '' : 'opacity-60'} aria-busy={!currentData}>
        {data.items.length ? (
          <ul className="card divide-y divide-slate-100">
            {checking
              ? data.items.map((a) => <Row key={a.id} name={a.businessName} title={a.businessName} lines={`${a.bank}, ${a.branch} · ${a.accountName} · ${fmtDate(a.createdAt, true)}`} work onOpen={() => setOpen(a)} />)
              : data.items.map((p) => <Row key={p.id} name={p.number} title={`${p.number} · ${p.shop}`} lines={`Asked ${fmtDate(p.requestedAt)} · ${p.status === 'paid' ? `Paid ${fmtDate(p.paidAt)} · Bank reference ${p.bankReference}` : p.status === 'rejected' ? p.reason : `Pay before the end of ${fmtDate(p.payBy)}`}`} late={work && p.payBy < today() && 'This is late'} amount={p.amount} work={work} onOpen={() => setOpen(p)} />)}
          </ul>
        ) : <EmptyState emoji="🏦" title={work || checking ? 'Nothing to do' : 'No payouts here'} text={status === 'requested' ? 'When a shop asks for its money, you see it here.' : ''} />}
      </div>
      <Pages list={data} />
      {open && (open.businessName ? <AccountModal account={open} onClose={() => setOpen(null)} /> : <PayoutModal payout={open} onClose={() => setOpen(null)} />)}
    </div>
  )
}

export function AdminPayouts() {
  return <FinanceGate path="/admin/settlements"><PayoutWork /></FinanceGate>
}

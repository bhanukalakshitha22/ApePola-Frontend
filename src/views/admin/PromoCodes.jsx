'use client'
import { useRef, useState } from 'react'
import { Plus } from 'lucide-react'
import { NotHere, Problem, StaffGate, Title } from '@/components/finance'
import { Chip, NEWS } from '@/components/order'
import { EmptyState, Modal } from '@/components/ui'
import { fmtDate, useApp } from '@/context/AppContext'
import { dayOf, endOf, PROMO_TYPES, promoText, startOf, timeLook } from '@/lib/admin'
import { dayIn } from '@/lib/customOrders'
import { rs } from '@/lib/product'
import { usePromoCodesQuery, useSavePromoCodeMutation } from '@/store/api'

const num = (x) => (x == null ? '' : String(Number(x)))
const toForm = (p) => ({ code: p?.code ?? '', type: p?.type ?? 'percent', value: p ? num(p.value) : '10', minOrder: num(p?.minOrder), usageLimit: num(p?.usageLimit), perUserLimit: p ? num(p.perUserLimit) : '1', from: p ? dayOf(p.startsAt) : dayIn(), to: p ? dayOf(p.endsAt) : dayIn(30) })
/** A day that did not change keeps its exact time. */
const toBody = (f, p, isActive) => ({ code: f.code.trim(), type: f.type, value: f.type === 'free_delivery' ? 0 : Number(f.value), ...Object.fromEntries(['minOrder', 'usageLimit', 'perUserLimit'].map((k) => [k, f[k] === '' ? null : Number(f[k])])), startsAt: p && dayOf(p.startsAt) === f.from ? p.startsAt : startOf(f.from), endsAt: p && dayOf(p.endsAt) === f.to ? p.endsAt : endOf(f.to), isActive })

function CodeModal({ promo, onClose }) {
  const { toast } = useApp()
  const [save, { isLoading, error }] = useSavePromoCodeMutation()
  const [f, setF] = useState(() => toForm(promo))
  const sent = useRef(false)
  const set = (patch) => setF((old) => ({ ...old, ...patch }))
  const submit = async (e) => {
    e.preventDefault()
    if (sent.current) return
    sent.current = true
    const { error: no } = await save({ id: promo?.id, ...toBody(f, promo, promo?.isActive ?? true) })
    sent.current = false
    if (no) return
    toast(promo ? 'Saved' : 'Added. Customers can use it from the first day.')
    onClose()
  }
  const number = (key, label, more) => <label className="block"><span className="label">{label}</span><input type="number" min="1" className="input" value={f[key]} onChange={(e) => set({ [key]: e.target.value })} {...more} /></label>
  return (
    <Modal open onClose={onClose} title={promo ? `Change ${promo.code}` : 'New promo code'}>
      <form onSubmit={submit} className="space-y-4 text-sm">
        <label className="block"><span className="label">Code that customers write</span><input required pattern="[A-Za-z0-9]{3,20}" title="3 to 20 English letters and numbers" autoComplete="off" className="input uppercase" value={f.code} onChange={(e) => set({ code: e.target.value.toUpperCase() })} placeholder="AVURUDU10" /></label>
        <div className="grid grid-cols-2 items-end gap-3">
          <label className="block"><span className="label">What it gives</span><select className="input" value={f.type} onChange={(e) => set({ type: e.target.value })}>{PROMO_TYPES.map(([x, name]) => <option key={x} value={x}>{name}</option>)}</select></label>
          {f.type === 'percent' && number('value', 'Percent (%)', { required: true, max: 100, step: 0.01 })}
          {f.type === 'fixed' && number('value', 'Amount (Rs.)', { required: true, max: 1_000_000, step: 0.01, min: 0.01 })}
        </div>
        <div className="grid grid-cols-2 gap-3"><label className="block"><span className="label">First day</span><input required type="date" className="input" value={f.from} onChange={(e) => set({ from: e.target.value })} /></label><label className="block"><span className="label">Last day</span><input required type="date" min={f.from} className="input" value={f.to} onChange={(e) => set({ to: e.target.value })} /></label></div>
        {number('minOrder', 'Smallest order (Rs.), if you want', { step: 0.01, placeholder: 'No limit' })}
        <div className="grid grid-cols-2 items-end gap-3">{number('usageLimit', 'How many orders can use it?', { placeholder: 'No limit' })}{number('perUserLimit', 'How often for one customer?', { placeholder: 'No limit' })}</div>
        <p className="rounded-xl bg-sun-50 p-3">ApePola pays for this code. The shops still get their full money.{f.usageLimit === '' && ' Without a limit on orders, it can cost a lot.'}</p>
        <Problem error={error}>{error?.data?.code === 'ALREADY_EXISTS' && 'There is already a code with this name.'}</Problem>
        <button disabled={isLoading} className="btn-primary w-full">{promo ? 'Save' : 'Add the code'}</button>
      </form>
    </Modal>
  )
}

function Code({ promo: p, onChange }) {
  const { toast } = useApp()
  const [save, { isLoading, error }] = useSavePromoCodeMutation()
  const look = timeLook(p)
  const turn = async () => { if (!isLoading && !(await save({ id: p.id, ...toBody(toForm(p), p, !p.isActive) })).error) toast(p.isActive ? `${p.code} is off` : `${p.code} is on`) }
  return (
    <li data-code={p.code} className="flex flex-wrap items-center gap-2 px-5 py-4 text-sm">
      <div className="min-w-0 flex-1 basis-56 break-words"><b>{p.code}</b> · {promoText(p)}<div className="text-xs text-slate-500">{fmtDate(p.startsAt)} – {fmtDate(p.endsAt)}{p.minOrder && ` · from ${rs(p.minOrder)}`}{p.perUserLimit && ` · ${p.perUserLimit}× for one customer`}</div><Problem error={error} /></div>
      <span className="text-xs text-slate-600">Used {p.used}{p.usageLimit != null && ` of ${p.usageLimit}`}</span>
      <Chip look={look} />
      <button className="btn-outline px-3 py-1.5 text-xs" onClick={onChange}>Change</button>
      {look.state !== 'ended' && <button disabled={isLoading} className="btn-ghost px-3 py-1.5 text-xs" onClick={turn}>{p.isActive ? 'Switch off' : 'Switch on'}</button>}
    </li>
  )
}
function List() {
  const { data, error, refetch } = usePromoCodesQuery(undefined, NEWS)
  const [open, setOpen] = useState(null)
  if (!data) return <NotHere error={error} retry={refetch} />
  const add = <button className="btn-primary" onClick={() => setOpen({ promo: null })}><Plus size={16} /> New code</button>
  return (
    <div className="space-y-5">
      <Title title="Promo codes" text="Customers write a code in the cart. ApePola pays the discount, not the shop.">{data.length > 0 && add}</Title>
      {data.length ? <ul className="card divide-y divide-slate-100">{data.map((p) => <Code key={p.id} promo={p} onChange={() => setOpen({ promo: p })} />)}</ul> : <EmptyState emoji="🎟️" title="No codes yet" action={add} />}
      {open && <CodeModal promo={open.promo} onClose={() => setOpen(null)} />}
    </div>
  )
}
export const AdminPromoCodes = () => <StaffGate role="admin" path="/admin/promo-codes"><List /></StaffGate>

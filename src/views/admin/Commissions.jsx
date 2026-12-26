'use client'
import { useRef, useState } from 'react'
import { Plus } from 'lucide-react'
import { NotHere, Problem, StaffGate, Title } from '@/components/finance'
import { NEWS } from '@/components/order'
import { None, Panel } from '@/components/report'
import { SearchPick } from '@/components/SearchPick'
import { Modal } from '@/components/ui'
import { fmtDate, useApp } from '@/context/AppContext'
import { dayOf, endOf } from '@/lib/admin'
import { dayIn } from '@/lib/customOrders'
import { rs } from '@/lib/product'
import { useEndSpecialRatesMutation, usePlansQuery, useRatesQuery, useSavePlanPriceMutation, useSaveRatesMutation, useSaveSpecialRatesMutation, useStoresQuery } from '@/store/api'

const FIELDS = ['orderLimit', 'rateUpToLimit', 'rateAboveLimit']
const toForm = (r) => Object.fromEntries(FIELDS.map((k) => [k, String(Number(r[k]))]))
const toBody = (f) => Object.fromEntries(FIELDS.map((k) => [k, Number(f[k])]))
const words = (r) => `${Number(r.rateUpToLimit)}% up to ${rs(r.orderLimit)}, and ${Number(r.rateAboveLimit)}% above`

function RateFields({ value: f, onChange }) {
  const field = (key, label, max) => <label className="block"><span className="label">{label}</span><input required type="number" min="0" max={max} step="0.01" inputMode="decimal" className="input" value={f[key]} onChange={(e) => onChange({ ...f, [key]: e.target.value })} /></label>
  return <>{field('orderLimit', 'Limit of one shop’s products in an order (Rs.)', 10_000_000)}<div className="grid grid-cols-2 items-end gap-3">{field('rateUpToLimit', 'Up to the limit (%)', 50)}{field('rateAboveLimit', 'Above the limit (%)', 50)}</div></>
}

function Normal({ rates }) {
  const { toast } = useApp()
  const [save, { isLoading, error }] = useSaveRatesMutation()
  const [f, setF] = useState(() => toForm(rates))
  const [asking, setAsking] = useState(false)
  const sent = useRef(false)
  const same = FIELDS.every((k) => Number(f[k]) === Number(rates[k]))
  const submit = async (e) => {
    e.preventDefault()
    if (!asking) return setAsking(true)
    if (sent.current) return
    sent.current = true
    const { error: no } = await save(toBody(f))
    sent.current = false
    if (no) return
    setAsking(false)
    toast('Saved. New orders use the new commission.')
  }
  return (
    <form onSubmit={submit} className="space-y-4 p-5 text-sm">
      <p className="text-slate-500">The commission is a part of the products, never of the delivery. Orders that customers already placed keep their old commission.</p>
      <RateFields value={f} onChange={(x) => { setAsking(false); setF(x) }} />
      <Problem error={error} />
      {asking && <p role="status" className="rounded-xl bg-sun-50 p-3">New commission for all shops without their own: <b>{words(f)}</b>. Is this right?</p>}
      <div className="flex gap-2">{asking && <button type="button" className="btn-ghost flex-1" onClick={() => setAsking(false)}>Back</button>}<button disabled={same || isLoading} className="btn-primary flex-1">{asking ? 'Yes, change it' : 'Save'}</button></div>
    </form>
  )
}

function SpecialModal({ special, normal, onClose }) {
  const { toast } = useApp()
  const [save, { isLoading, error }] = useSaveSpecialRatesMutation()
  const [shop, setShop] = useState(special && { id: special.storeId, name: special.shop })
  const [f, setF] = useState(() => toForm(special ?? normal))
  const [day, setDay] = useState(special ? dayOf(special.endsAt) : dayIn(90))
  const sent = useRef(false)
  const submit = async (e) => {
    e.preventDefault()
    if (sent.current || !shop) return
    sent.current = true
    const { error: no } = await save({ storeId: shop.id, ...toBody(f), endsAt: endOf(day) })
    sent.current = false
    if (no) return
    toast(`${shop.name} has its own commission now`)
    onClose()
  }
  return (
    <Modal open onClose={onClose} title={special ? `Commission of ${special.shop}` : 'A shop’s own commission'}>
      <form onSubmit={submit} className="space-y-4 text-sm">
        {shop ? <div className="flex items-center justify-between gap-3 rounded-xl bg-brand-50 p-3"><b className="min-w-0 break-words">{shop.name}</b>{!special && <button type="button" className="btn-ghost px-3 py-1 text-xs" onClick={() => setShop(null)}>Another shop</button>}</div>
          : <SearchPick label="Which shop? Write a part of its name." useList={useStoresQuery} row={(s) => <b className="min-w-0 break-words">{s.name}</b>} onPick={setShop} />}
        <RateFields value={f} onChange={setF} />
        <label className="block"><span className="label">Last day</span><input required type="date" min={dayIn()} className="input" value={day} onChange={(e) => setDay(e.target.value)} /></label>
        <p className="text-xs text-slate-500">After this day, the shop pays the normal commission again.</p>
        <Problem error={error} />
        <button disabled={isLoading || !shop} className="btn-primary w-full">Save</button>
      </form>
    </Modal>
  )
}
function EndModal({ special: s, onClose }) {
  const { toast } = useApp()
  const [end, { isLoading, error }] = useEndSpecialRatesMutation()
  const go = async () => { if (isLoading || (await end(s.storeId)).error) return; toast(`${s.shop} pays the normal commission now`); onClose() }
  return <Modal open onClose={onClose} title="End it today?"><div className="space-y-4 text-sm"><p>{s.shop} pays the normal commission for new orders, from now.</p><Problem error={error} /><div className="flex gap-2"><button className="btn-ghost flex-1" onClick={onClose}>Back</button><button disabled={isLoading} className="btn-danger flex-1" onClick={go}>End it</button></div></div></Modal>
}

function PlanPrice({ price }) {
  const { toast } = useApp()
  const [save, { isLoading, error }] = useSavePlanPriceMutation()
  const [value, setValue] = useState(String(Number(price)))
  const submit = async (e) => { e.preventDefault(); if (!isLoading && !(await save(Number(value))).error) toast('Saved. The next payments use the new price.') }
  return (
    <form onSubmit={submit} className="space-y-4 p-5 text-sm">
      <p className="text-slate-500">Shops pay this for wholesale. A month that is already paid does not change.</p>
      <label className="block"><span className="label">Price for one month (Rs.)</span><input required type="number" min="1" step="0.01" inputMode="decimal" className="input" value={value} onChange={(e) => setValue(e.target.value)} /></label>
      <Problem error={error} />
      <button disabled={isLoading || Number(value) === Number(price)} className="btn-primary w-full">Save</button>
    </form>
  )
}

function Calculator({ rates }) {
  const [amount, setAmount] = useState('5000')
  const n = Number(amount) || 0
  const rate = Number(n <= Number(rates.orderLimit) ? rates.rateUpToLimit : rates.rateAboveLimit)
  const part = Math.round(n * rate) / 100
  return (
    <div className="space-y-4 p-5 text-sm">
      <label className="block"><span className="label">A customer buys products for (Rs.)</span><input type="number" min="0" className="input" value={amount} onChange={(e) => setAmount(e.target.value)} /></label>
      <dl className="grid grid-cols-2 gap-3"><div className="rounded-xl bg-sun-50 p-3"><dt className="text-xs text-slate-600">ApePola gets {rate}%</dt><dd className="text-xl font-extrabold">{rs(part)}</dd></div><div className="rounded-xl bg-brand-50 p-3"><dt className="text-xs text-slate-600">The shop gets</dt><dd className="text-xl font-extrabold">{rs(n - part)}</dd></div></dl>
      <p className="text-xs text-slate-500">An example with the normal commission that is saved now. The fee of the payment company also comes off the shop’s part.</p>
    </div>
  )
}

function Page() {
  const rates = useRatesQuery(undefined, NEWS)
  const plans = usePlansQuery(undefined, NEWS)
  const [open, setOpen] = useState(null) // { form: special or null } or { end: special }
  if (!rates.data || !plans.data) return <NotHere error={rates.error ?? plans.error} retry={() => { rates.refetch(); plans.refetch() }} />
  const { normal, special } = rates.data
  const price = plans.data.find((p) => p.name === 'business').monthlyPrice
  return (
    <div className="space-y-6">
      <Title title="Commission & fees" text="Wholesale orders have no commission." />
      <div className="grid items-start gap-6 xl:grid-cols-2">
        <Panel title="Normal commission"><Normal key={normal.id} rates={normal} /></Panel>
        <Panel title="Shops with their own commission" link={<button className="btn-outline px-3 py-1.5 text-xs" onClick={() => setOpen({ form: null })}><Plus size={14} /> Add</button>}>
          {special.length ? <ul className="divide-y divide-slate-100">{special.map((s) => <li key={s.id} data-special={s.shop} className="flex flex-wrap items-center gap-2 px-5 py-3 text-sm"><div className="min-w-0 flex-1 basis-48 break-words"><b>{s.shop}</b><div className="text-xs text-slate-500">{words(s)} · until {fmtDate(s.endsAt)}</div></div><button className="btn-outline px-3 py-1.5 text-xs" onClick={() => setOpen({ form: s })}>Change</button><button className="btn-ghost px-3 py-1.5 text-xs" onClick={() => setOpen({ end: s })}>End…</button></li>)}</ul> : <None>All shops pay the normal commission.</None>}
        </Panel>
        <Panel title="Example"><Calculator rates={normal} /></Panel>
        <Panel title="Business plan"><PlanPrice key={price} price={price} /></Panel>
      </div>
      {open && ('end' in open ? <EndModal special={open.end} onClose={() => setOpen(null)} /> : <SpecialModal special={open.form} normal={normal} onClose={() => setOpen(null)} />)}
    </div>
  )
}
export const AdminCommissions = () => <StaffGate role="admin" path="/admin/commissions"><Page /></StaffGate>

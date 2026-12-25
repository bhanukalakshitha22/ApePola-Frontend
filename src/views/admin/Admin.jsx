'use client'
import { useState } from 'react'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, PieChart, Pie, Cell, LineChart, Line, Legend } from 'recharts'
import {
  DollarSign, TrendingUp, Store, Users, Percent, RotateCcw, Check, X, FileText, Eye, AlertTriangle, Landmark, Pencil, Plus, Send, UserPlus, ShieldAlert, ClipboardList, Search, Ban, Truck, Bike,
} from 'lucide-react'
import { useApp, usePersistent, money, fmtDate } from '@/context/AppContext'
import { today } from '@/data/customOrders'
import { useVerification } from '@/context/VerificationContext'
import { VerificationBadge, VerificationChecks } from '@/components/verification'
import { useReviews } from '@/context/ReviewsContext'
import { categories, categoryById, sellers } from '@/data/catalog'
import {
  adminKpis, salesByMonth, salesByDistrict, salesByCategory, pendingSellers, pendingProducts, paymentVerifications, sellerOverrides, settlementRequests, PAYOUT_REJECT_REASONS, tickets as seedTickets, recentTransactions, auditLog,
} from '@/data/operations'
import { B2C } from '@/data/b2b'
import { StatCard, StatusChip, Modal, Thumb, Stars, Toggle } from '@/components/ui'
import { ShippingBadge } from '@/components/delivery'
import { courierPartners, platformShipments, zoneLabel } from '@/data/delivery'

const PIE = ['#168c47', '#fdc520', '#46c878', '#f5a70a', '#7fdfa2', '#ffe885', '#cbd5e1']
const Panel = ({ title, action, children, className = '' }) => (
  <div className={`card ${className}`}>
    <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4"><h3 className="font-bold text-slate-800">{title}</h3>{action}</div>
    {children}
  </div>
)
const short = (v) => (v >= 1e6 ? `${(v / 1e6).toFixed(1)}M` : `${Math.round(v / 1000)}k`)

export function AdminDashboard() {
  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={DollarSign} label="Marketplace sales (Dec)" value={money(adminKpis.gmv)} delta="+17%" />
        <StatCard icon={TrendingUp} label="Platform revenue" value={money(adminKpis.revenue)} delta="+18%" tone="sun" hint="Commission + delivery fees" />
        <StatCard icon={Store} label="Active entrepreneurs" value={adminKpis.sellers.toLocaleString()} delta="+64" tone="sky" />
        <StatCard icon={Users} label="Active customers" value={adminKpis.customers.toLocaleString()} delta="+1.2k" tone="brand" />
      </div>
      <div className="grid gap-6 xl:grid-cols-3">
        <Panel title="Sales & commission revenue" className="xl:col-span-2">
          <div className="h-80 p-4">
            <ResponsiveContainer>
              <LineChart data={salesByMonth} margin={{ top: 10, right: 10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                <XAxis dataKey="month" axisLine={false} tickLine={false} fontSize={12} />
                <YAxis yAxisId="l" axisLine={false} tickLine={false} fontSize={12} tickFormatter={short} />
                <YAxis yAxisId="r" orientation="right" axisLine={false} tickLine={false} fontSize={12} tickFormatter={short} />
                <Tooltip formatter={(v) => money(v)} />
                <Legend />
                <Line yAxisId="l" type="monotone" dataKey="gmv" name="Marketplace sales" stroke="#168c47" strokeWidth={3} dot={{ r: 4 }} />
                <Line yAxisId="r" type="monotone" dataKey="commission" name="Commission" stroke="#f5a70a" strokeWidth={3} dot={{ r: 4 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Panel>
        <Panel title="Sales by category">
          <div className="h-56 p-2">
            <ResponsiveContainer>
              <PieChart><Pie data={salesByCategory} dataKey="value" innerRadius={55} outerRadius={85} paddingAngle={2}>{salesByCategory.map((_, i) => <Cell key={i} fill={PIE[i]} />)}</Pie><Tooltip formatter={(v) => `${v}%`} /></PieChart>
            </ResponsiveContainer>
          </div>
          <div className="grid grid-cols-2 gap-2 px-5 pb-5 text-xs">{salesByCategory.map((c, i) => <div key={c.name} className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full" style={{ background: PIE[i] }} />{c.name} <b className="ml-auto">{c.value}%</b></div>)}</div>
        </Panel>
      </div>
      <div className="grid gap-6 xl:grid-cols-3">
        <Panel title="Sales by district" className="xl:col-span-2">
          <div className="h-72 p-4">
            <ResponsiveContainer>
              <BarChart data={salesByDistrict} margin={{ top: 10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                <XAxis dataKey="name" axisLine={false} tickLine={false} fontSize={12} />
                <YAxis axisLine={false} tickLine={false} fontSize={12} tickFormatter={short} />
                <Tooltip formatter={(v) => money(v)} cursor={{ fill: '#effcf3' }} />
                <Bar dataKey="value" radius={[8, 8, 0, 0]}>{salesByDistrict.map((_, i) => <Cell key={i} fill={i === 0 ? '#fdc520' : '#22ad5a'} />)}</Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Panel>
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <StatCard icon={RotateCcw} label="Refund rate" value={`${adminKpis.refundRate}%`} tone="rose" />
            <StatCard icon={X} label="Cancellation rate" value={`${adminKpis.cancelRate}%`} tone="sun" />
          </div>
          <Panel title="Needs attention">
            <div className="space-y-2 p-4 text-sm">
              {[[`${pendingSellers.length} seller registrations`, 'to verify', 'bg-sun-50'], [`${pendingProducts.length} product listings`, 'awaiting approval', 'bg-sky-50'], [`${paymentVerifications.length} bank slips`, 'to verify', 'bg-brand-50'], ['1 escalated dispute', 'high priority', 'bg-rose-50']].map(([a, b, c]) => <div key={a} className={`flex items-center justify-between rounded-xl px-3 py-2.5 ${c}`}><b>{a}</b><span className="text-xs text-slate-500">{b}</span></div>)}
            </div>
          </Panel>
        </div>
      </div>
      <Panel title="Live transactions">
        <div className="overflow-x-auto">
          <table className="w-full"><thead className="bg-slate-50"><tr><th className="table-th">Transaction</th><th className="table-th">Order</th><th className="table-th">Method</th><th className="table-th">Amount</th><th className="table-th">Status</th><th className="table-th">Time</th></tr></thead>
            <tbody className="divide-y divide-slate-100">{recentTransactions.map((t) => <tr key={t.id}><td className="table-td font-semibold">{t.id}</td><td className="table-td">{t.order}</td><td className="table-td">{t.method}</td><td className="table-td font-semibold">{money(t.amount)}</td><td className="table-td"><StatusChip status={t.status} /></td><td className="table-td text-slate-400">{t.time}</td></tr>)}</tbody>
          </table>
        </div>
      </Panel>
    </div>
  )
}

export function AdminSellers() {
  const { statsOfStore } = useReviews()
  const { recordOf } = useVerification()
  const [checking, setChecking] = useState(null)
  const toCheck = (id) => Object.values(recordOf(id)).filter((c) => c.status === 'pending').length
  const needed = (s) => (s.type === 'Registered business' ? ['identity', 'business'] : ['identity'])
  const ready = (s) => needed(s).every((k) => recordOf(s.id)[k]?.status === 'approved')
  const waiting = sellers.filter((s) => toCheck(s.id)).length
  const active = [...sellers].sort((a, b) => toCheck(b.id) - toCheck(a.id))
  const { toast } = useApp()
  const [list, setList] = useState(pendingSellers)
  const [view, setView] = useState(null)
  const [tab, setTab] = useState('pending')
  const decide = (id, status) => { setList((l) => l.map((s) => (s.id === id ? { ...s, status } : s))); setView(null); toast(`Registration ${status.toLowerCase()} · SMS sent to entrepreneur`) }
  return (
    <div className="space-y-5">
      <div className="flex gap-2">
        {[['pending', `Pending verification (${list.filter((s) => s.status === 'Under review').length})`], ['active', `Active sellers (${sellers.length})${waiting ? ` · ${waiting} to check` : ''}`]].map(([k, l]) => <button key={k} onClick={() => setTab(k)} className={`rounded-full px-4 py-2 text-sm font-semibold ${tab === k ? 'bg-brand-600 text-white' : 'bg-white text-slate-600 ring-1 ring-slate-200'}`}>{l}</button>)}
      </div>
      {tab === 'pending' ? (
        <div className="grid gap-4 lg:grid-cols-2">
          {list.map((s) => (
            <div key={s.id} className="card p-5">
              <div className="flex items-start justify-between">
                <div>
                  <div className="flex items-center gap-2 font-bold">{s.name} {s.assisted && <span className="chip bg-sun-100 text-sun-600"><UserPlus size={11} /> Assisted</span>}</div>
                  <div className="text-xs text-slate-500">{s.owner} · {s.type} · {s.town}, {s.district}</div>
                </div>
                <StatusChip status={s.status} />
              </div>
              <div className="mt-3 flex flex-wrap gap-1.5">{s.categories.map((c) => <span key={c} className="chip bg-slate-100 text-slate-600">{categoryById(c).emoji} {categoryById(c).name}</span>)}</div>
              <div className="mt-3 flex flex-wrap gap-1.5">{s.docs.map((d) => <span key={d} className="chip bg-brand-50 text-brand-700"><FileText size={11} /> {d}</span>)}</div>
              <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                <span className="text-xs text-slate-400">Submitted {fmtDate(s.submitted)}</span>
                {s.status === 'Under review' ? (
                  <div className="flex gap-2">
                    <button className="btn-primary px-3 py-1.5 text-xs" onClick={() => setView(s)}><Eye size={14} /> Check documents</button>
                  </div>
                ) : s.status === 'Approved' ? <VerificationBadge id={s.id} /> : <span className="text-xs font-semibold text-slate-500">Decision recorded</span>}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full"><thead className="bg-slate-50"><tr><th className="table-th">Store</th><th className="table-th">Location</th><th className="table-th">Rating</th><th className="table-th">Orders</th><th className="table-th">Verified</th><th className="table-th"></th></tr></thead>
            <tbody className="divide-y divide-slate-100">{active.map((s) => (
              <tr key={s.id}><td className="table-td"><div className="flex items-center gap-2"><span className="text-xl">{s.emoji}</span><div><div className="font-semibold">{s.name}</div><div className="text-xs text-slate-400">{s.owner}</div></div></div></td><td className="table-td">{s.town}, {s.district}</td><td className="table-td"><Stars value={statsOfStore(s.id).avg} size={11} showValue /></td><td className="table-td">{s.sales.toLocaleString()}</td><td className="table-td"><div className="flex flex-wrap items-center gap-2"><VerificationBadge id={s.id} /><button className={`${toCheck(s.id) ? 'btn-primary' : 'btn-outline'} px-2.5 py-1 text-xs`} onClick={() => setChecking(s)}>{toCheck(s.id) ? 'Check document' : 'Manage'}</button></div></td><td className="table-td text-right"><button className="btn-ghost px-2 py-1 text-xs hover:text-rose-600" onClick={() => toast(`${s.name} suspended (demo)`)}><Ban size={13} /> Suspend</button></td></tr>
            ))}</tbody>
          </table>
        </div>
      )}
      <Modal open={!!view} onClose={() => setView(null)} title={`Verify · ${view?.name}`} wide>
        {view && (
          <div className="space-y-4">
            <div className="grid gap-3 text-sm sm:grid-cols-2">
              {[['Owner', view.owner], ['Phone', view.phone], ['Type', view.type], ['Location', `${view.town}, ${view.district}`]].map(([k, v]) => <div key={k} className="rounded-xl bg-slate-50 p-3"><div className="text-xs text-slate-500">{k}</div><div className="font-semibold">{v}</div></div>)}
            </div>
            <div className="text-sm text-slate-500">Documents sent: {view.docs.join(', ')}</div>
            <VerificationChecks id={view.id} name={view.name} checks={needed(view)} />
            <div className="space-y-2 text-sm">{['Bank account name matches', 'Location within pilot service area', 'Products are not restricted'].map((c) => <label key={c} className="flex items-center gap-2"><input type="checkbox" className="accent-brand-600" /> {c}</label>)}</div>
            <textarea className="input" rows={2} aria-label="Notes" placeholder="Notes / reason (sent to entrepreneur if rejected)" />
            {!ready(view) && <p className="text-xs text-slate-500">Approve {needed(view).length > 1 ? 'both documents' : 'the identity document'} before you activate the storefront.</p>}
            <div className="flex justify-end gap-2"><button className="btn-danger" onClick={() => decide(view.id, 'Rejected')}>Reject application</button><button className="btn-primary" disabled={!ready(view)} onClick={() => decide(view.id, 'Approved')}>Approve & activate storefront</button></div>
          </div>
        )}
      </Modal>
      <Modal open={!!checking} onClose={() => setChecking(null)} title={`Verification · ${checking?.name}`} wide>
        {checking && (
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-sm text-slate-600">Badge customers see now: <VerificationBadge id={checking.id} /></div>
            <VerificationChecks id={checking.id} name={checking.name} />
            <p className="text-xs text-slate-500">The badge changes by itself when you approve or take back a document. Every decision is saved in the audit log.</p>
          </div>
        )}
      </Modal>
    </div>
  )
}

export function AdminProducts() {
  const { toast } = useApp()
  const [list, setList] = useState(pendingProducts.map((p) => ({ ...p, status: 'Under review' })))
  const decide = (id, status) => { setList((l) => l.map((p) => (p.id === id ? { ...p, status } : p))); toast(`Listing ${status.toLowerCase()}`) }
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {list.map((p) => (
        <div key={p.id} className="card overflow-hidden">
          <Thumb emoji={p.emoji} bg="from-brand-50 to-sun-50" className="h-36" size="text-6xl" />
          <div className="p-5">
            <div className="flex items-start justify-between gap-2"><div><div className="font-bold">{p.name}</div><div className="text-xs text-slate-500">{p.seller} · {categoryById(p.category).name}</div></div><StatusChip status={p.status} /></div>
            <div className="mt-2 font-extrabold text-brand-800">{money(p.price)} <span className="text-xs font-normal text-slate-400">/ {p.unit}</span></div>
            {p.change && <div className="mt-2 rounded-lg bg-sky-50 px-2.5 py-1.5 text-xs text-sky-700"><b>Change to a live product.</b> {p.change.field}: <s>{p.change.from}</s> → {p.change.to}. The old version stays live until you approve.</div>}
            {p.flags.map((f) => <div key={f} className="mt-2 flex items-center gap-1.5 rounded-lg bg-sun-50 px-2.5 py-1.5 text-xs text-sun-600"><AlertTriangle size={13} /> {f}</div>)}
            {p.status === 'Under review' && (
              <div className="mt-4 flex gap-2"><button className="btn-danger flex-1 py-2 text-xs" onClick={() => decide(p.id, 'Rejected')}>Reject</button><button className="btn-primary flex-1 py-2 text-xs" onClick={() => decide(p.id, 'Approved')}>Approve</button></div>
            )}
          </div>
        </div>
      ))}
    </div>
  )
}

export function AdminPayments() {
  const { toast } = useApp()
  const [slips, setSlips] = useState(paymentVerifications)
  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard icon={Landmark} label="Bank slips awaiting" value={slips.filter((s) => s.status === 'Awaiting verification').length} tone="sun" />
        <StatCard icon={DollarSign} label="Online payments today" value={money(186400)} />
        <StatCard icon={RotateCcw} label="Refunds this week" value={money(9850)} tone="rose" />
      </div>
      <Panel title="Bank transfer verification">
        <div className="divide-y divide-slate-100">
          {slips.map((s) => (
            <div key={s.id} className="flex flex-wrap items-center gap-4 px-5 py-4">
              <div className="grid h-14 w-12 place-items-center rounded-lg bg-slate-100 text-slate-400 ring-1 ring-slate-200"><FileText size={18} /></div>
              <div className="flex-1"><div className="font-semibold">{s.order} · {s.customer}</div><div className="text-xs text-slate-500">{s.bank} · Ref {s.ref} · uploaded {fmtDate(s.uploaded, true)}</div></div>
              <div className="font-extrabold">{money(s.amount)}</div>
              <StatusChip status={s.status} />
              {s.status === 'Awaiting verification' && <div className="flex gap-2"><button className="btn-danger px-3 py-1.5 text-xs" onClick={() => { setSlips((l) => l.map((x) => (x.id === s.id ? { ...x, status: 'Rejected' } : x))); toast('Slip rejected — customer notified') }}>Reject</button><button className="btn-primary px-3 py-1.5 text-xs" onClick={() => { setSlips((l) => l.map((x) => (x.id === s.id ? { ...x, status: 'Verified' } : x))); toast('Payment verified — sellers notified to proceed') }}><Check size={14} /> Verify</button></div>}
            </div>
          ))}
        </div>
      </Panel>
    </div>
  )
}

export function AdminCommissions() {
  const { toast } = useApp()
  const [b2c, setB2c] = useState(B2C)
  const field = (key, label) => <div><label className="label" htmlFor={`b2c-${key}`}>{label}</label><input id={`b2c-${key}`} type="number" min="0" className="input" value={b2c[key]} onChange={(e) => setB2c({ ...b2c, [key]: +e.target.value })} /></div>
  return (
    <div className="grid gap-6 xl:grid-cols-2">
      <Panel title="Commission rates" action={<button className="btn-primary px-3 py-1.5 text-xs" onClick={() => toast('Commission rates saved · logged in audit trail')}>Save</button>}>
        <div className="space-y-4 p-5">
          <p className="text-sm text-slate-500">Retail (B2C) orders pay the same commission on the Standard and Business plans.</p>
          {field('limit', 'Order value limit (Rs.)')}
          <div className="grid gap-4 sm:grid-cols-2">
            {field('rate', 'Up to the limit (%)')}
            {field('highRate', 'Above the limit (%)')}
          </div>
          <div className="flex items-center justify-between rounded-xl bg-brand-50 p-4 text-sm"><span className="text-brand-800">Wholesale (B2B) orders · Business plan</span><b className="text-brand-800">0%</b></div>
        </div>
      </Panel>
      <div className="space-y-6">
        <Panel title="Seller-specific overrides" action={<button className="btn-outline px-3 py-1.5 text-xs"><Plus size={14} /> Add</button>}>
          <div className="divide-y divide-slate-100">{sellerOverrides.map((o) => <div key={o.seller} className="flex items-center gap-4 px-5 py-3"><div className="flex-1"><div className="font-semibold">{o.seller}</div><div className="text-xs text-slate-500">{o.reason} · until {fmtDate(o.until)}</div></div><span className="chip bg-sun-100 text-sun-600">{o.rate}%</span><button className="btn-ghost p-1.5"><Pencil size={14} /></button></div>)}</div>
        </Panel>
        <Panel title="Commission calculator">
          <Calculator b2c={b2c} />
        </Panel>
      </div>
    </div>
  )
}

function Calculator({ b2c }) {
  const [amount, setAmount] = useState(5000)
  const rate = amount > b2c.limit ? b2c.highRate : b2c.rate
  const commission = (amount * rate) / 100
  return (
    <div className="space-y-4 p-5">
      <div><label className="label" htmlFor="calc-value">Order value (Rs.)</label><input id="calc-value" type="number" min="0" className="input" value={amount} onChange={(e) => setAmount(+e.target.value)} /></div>
      <div className="flex h-4 overflow-hidden rounded-full"><div className="bg-sun-400" style={{ width: `${rate}%` }} /><div className="flex-1 bg-brand-500" /></div>
      <div className="grid grid-cols-2 gap-3 text-sm">
        <div className="rounded-xl bg-sun-50 p-3"><div className="text-xs text-sun-600">● Platform commission ({rate}%)</div><div className="text-xl font-extrabold">{money(commission)}</div></div>
        <div className="rounded-xl bg-brand-50 p-3"><div className="text-xs text-brand-700">● Seller earnings</div><div className="text-xl font-extrabold">{money(amount - commission)}</div></div>
      </div>
    </div>
  )
}

export function AdminSettlements() {
  const { toast } = useApp()
  const [list, setList] = usePersistent('gh.settlements', settlementRequests)
  const [paying, setPaying] = useState(null)
  const [rejecting, setRejecting] = useState(null)
  const patch = (id, change) => setList((l) => l.map((s) => (s.id === id ? { ...s, ...change } : s)))
  const recordTransfer = (e) => {
    e.preventDefault()
    const bankRef = paying.bankRef.trim()
    if (!bankRef) return toast('Enter the bank reference', 'error')
    const used = list.find((s) => s.bankRef?.toLowerCase() === bankRef.toLowerCase())
    if (used) return toast(`This bank reference is already used for ${used.id}`, 'error')
    patch(paying.id, { status: 'Paid', bankRef, paidOn: today() })
    setPaying(null)
    toast('Bank transfer recorded')
  }
  const reject = (e) => {
    e.preventDefault()
    const note = rejecting.note.trim()
    if (rejecting.reason === 'Other' && !note) return toast('Write the reason', 'error')
    patch(rejecting.id, { status: 'Rejected', reason: rejecting.reason === 'Other' ? note : [rejecting.reason, note].filter(Boolean).join('. ') })
    setRejecting(null)
    toast('Payout rejected. The money is back in the seller’s available balance')
  }
  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard icon={Send} label="Requested payouts" value={money(list.filter((s) => s.status === 'Requested').reduce((a, s) => a + s.amount, 0))} tone="sun" />
        <StatCard icon={ClipboardList} label="Processing" value={money(list.filter((s) => s.status === 'Processing').reduce((a, s) => a + s.amount, 0))} tone="sky" />
        <StatCard icon={Check} label="Paid this week" value={money(list.filter((s) => s.status === 'Paid').reduce((a, s) => a + s.amount, 0))} />
      </div>
      <div className="card overflow-x-auto">
        <table className="w-full"><thead className="bg-slate-50"><tr><th className="table-th">Settlement</th><th className="table-th">Seller</th><th className="table-th">Bank account</th><th className="table-th">Requested</th><th className="table-th text-right">Amount</th><th className="table-th">Status</th><th className="table-th"></th></tr></thead>
          <tbody className="divide-y divide-slate-100">{list.map((s) => (
            <tr key={s.id}><td className="table-td font-semibold">{s.id}</td><td className="table-td">{s.seller}</td><td className="table-td text-xs">{s.bank}</td><td className="table-td">{fmtDate(s.requested)}</td><td className="table-td text-right font-bold">{money(s.amount)}</td><td className="table-td"><StatusChip status={s.status} />{s.bankRef && <div className="mt-1 text-xs text-slate-500">Bank ref: {s.bankRef}</div>}{s.reason && <div className="mt-1 max-w-56 text-xs text-rose-600">{s.reason}</div>}</td>
              <td className="table-td text-right">{['Requested', 'Processing'].includes(s.status) && (
                <div className="flex justify-end gap-2">
                  <button className="btn-danger px-3 py-1 text-xs" onClick={() => setRejecting({ ...s, reason: PAYOUT_REJECT_REASONS[0], note: '' })}>Reject</button>
                  {s.status === 'Requested'
                    ? <button className="btn-outline px-3 py-1 text-xs" onClick={() => { patch(s.id, { status: 'Processing' }); toast('Payout approved. Now make the bank transfer') }}>Approve</button>
                    : <button className="btn-primary px-3 py-1 text-xs" onClick={() => setPaying({ ...s, bankRef: '' })}>Record transfer</button>}
                </div>
              )}</td></tr>
          ))}</tbody>
        </table>
      </div>
      <Modal open={!!paying} onClose={() => setPaying(null)} title={`Record transfer · ${paying?.id}`}>
        {paying && (
          <form onSubmit={recordTransfer} className="space-y-4">
            <p className="text-sm text-slate-600">Send <b>{money(paying.amount)}</b> to <b>{paying.seller}</b> ({paying.bank}) from the bank first. Then enter the reference the bank gave you.</p>
            <div><label className="label" htmlFor="bank-ref">Bank reference</label><input id="bank-ref" className="input" maxLength={40} placeholder="BOC-778812" value={paying.bankRef} onChange={(e) => setPaying({ ...paying, bankRef: e.target.value })} /></div>
            <div className="flex justify-end gap-2"><button type="button" className="btn-ghost" onClick={() => setPaying(null)}>Cancel</button><button className="btn-primary">Mark as paid</button></div>
          </form>
        )}
      </Modal>
      <Modal open={!!rejecting} onClose={() => setRejecting(null)} title={`Reject payout · ${rejecting?.id}`}>
        {rejecting && (
          <form onSubmit={reject} className="space-y-4">
            <p className="text-sm text-slate-600"><b>{rejecting.seller}</b> will see this reason. The {money(rejecting.amount)} goes back to their available balance.</p>
            <div><label className="label" htmlFor="reject-reason">Reason</label><select id="reject-reason" className="input" value={rejecting.reason} onChange={(e) => setRejecting({ ...rejecting, reason: e.target.value })}>{PAYOUT_REJECT_REASONS.map((r) => <option key={r}>{r}</option>)}</select></div>
            <div><label className="label" htmlFor="reject-note">{rejecting.reason === 'Other' ? 'Write the reason' : 'More details (optional)'}</label><textarea id="reject-note" className="input" rows={3} maxLength={300} value={rejecting.note} onChange={(e) => setRejecting({ ...rejecting, note: e.target.value })} /></div>
            <div className="flex justify-end gap-2"><button type="button" className="btn-ghost" onClick={() => setRejecting(null)}>Cancel</button><button className="btn-danger">Reject payout</button></div>
          </form>
        )}
      </Modal>
    </div>
  )
}

export function AdminSupport() {
  const { toast } = useApp()
  const [list, setList] = useState(seedTickets)
  const [active, setActive] = useState(seedTickets[0].id)
  const [reply, setReply] = useState('')
  const t = list.find((x) => x.id === active)
  const patch = (p) => setList((l) => l.map((x) => (x.id === active ? { ...x, ...p } : x)))
  return (
    <div className="grid gap-6 xl:grid-cols-[380px_1fr]">
      <div className="card overflow-hidden">
        <div className="border-b border-slate-100 p-4"><div className="relative"><Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" /><input className="input pl-9" placeholder="Search tickets" /></div></div>
        <div className="divide-y divide-slate-100">
          {list.map((x) => (
            <button key={x.id} onClick={() => setActive(x.id)} className={`block w-full px-4 py-3 text-left transition ${active === x.id ? 'bg-brand-50' : 'hover:bg-slate-50'}`}>
              <div className="flex items-center justify-between"><span className="text-xs font-semibold text-slate-400">{x.id}</span><StatusChip status={x.status} /></div>
              <div className="mt-1 font-semibold text-slate-800">{x.subject}</div>
              <div className="text-xs text-slate-500">{x.from} · {x.type}</div>
              {x.priority === 'High' && <span className="chip mt-1 bg-rose-50 text-rose-600"><ShieldAlert size={11} /> High priority</span>}
            </button>
          ))}
        </div>
      </div>
      <div className="card flex flex-col">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-5">
          <div><div className="text-lg font-bold">{t.subject}</div><div className="text-xs text-slate-500">{t.id} · {t.order} · {t.type} · {t.from}</div></div>
          <div className="flex flex-wrap gap-2">
            <select className="input w-auto py-1.5 text-xs" value={t.assignee ?? ''} onChange={(e) => { patch({ assignee: e.target.value, status: 'In progress' }); toast(`Assigned to ${e.target.value}`) }}>
              <option value="">Unassigned</option><option>Nadeeka (Support)</option><option>Kasun (Ops lead)</option><option>Ruwan (Finance)</option>
            </select>
            <button className="btn-outline px-3 py-1.5 text-xs" onClick={() => { patch({ status: 'Escalated' }); toast('Escalated to operations lead') }}>Escalate</button>
            <button className="btn-primary px-3 py-1.5 text-xs" onClick={() => { patch({ status: 'Resolved' }); toast('Ticket resolved') }}><Check size={14} /> Resolve</button>
          </div>
        </div>
        <div className="flex-1 space-y-4 p-5">
          {t.messages.map((m, i) => {
            const staff = m.by.includes('(')
            return (
              <div key={i} className={`flex ${staff ? 'justify-end' : ''}`}>
                <div className={`max-w-md rounded-2xl px-4 py-3 text-sm ${staff ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-700'}`}>
                  <div className={`mb-1 text-xs font-semibold ${staff ? 'text-brand-100' : 'text-slate-500'}`}>{m.by} · {fmtDate(m.at, true)}</div>{m.text}
                </div>
              </div>
            )
          })}
          {t.type === 'Return / damage' && <div className="rounded-xl bg-sun-50 p-3 text-sm text-sun-600 ring-1 ring-sun-200">Suggested resolution: refund Rs. 1,350 to customer and deduct from seller balance (commission reversed).</div>}
        </div>
        <form className="flex gap-2 border-t border-slate-100 p-4" onSubmit={(e) => { e.preventDefault(); if (!reply) return; patch({ messages: [...t.messages, { by: 'Nadeeka (Support)', at: new Date().toISOString(), text: reply }], status: t.status === 'Open' ? 'In progress' : t.status }); setReply('') }}>
          <input className="input" placeholder="Write a reply…" value={reply} onChange={(e) => setReply(e.target.value)} />
          <button className="btn-primary"><Send size={16} /></button>
        </form>
      </div>
    </div>
  )
}

export function AdminSettings() {
  const { log } = useReviews()
  const { toast } = useApp()
  const [restricted, setRestricted] = useState({ alcohol: true, tobacco: true, medicine: true, wildlife: true, meat: false })
  return (
    <div className="grid gap-6 xl:grid-cols-2">
      <Panel title="Product categories" action={<button className="btn-outline px-3 py-1.5 text-xs"><Plus size={14} /> New</button>}>
        <div className="divide-y divide-slate-100">{categories.map((c) => <div key={c.id} className="flex items-center gap-3 px-5 py-3"><span className="text-xl">{c.emoji}</span><div className="flex-1"><div className="font-semibold">{c.name}</div><div className="text-xs text-slate-500">{c.subs.join(' · ')}</div></div><button className="btn-ghost p-1.5"><Pencil size={14} /></button></div>)}</div>
      </Panel>
      <div className="space-y-6">
        <Panel title="Restricted product categories">
          <div className="space-y-3 p-5">{Object.entries(restricted).map(([k, v]) => <div key={k} className="flex items-center justify-between"><span className="capitalize">{k === 'meat' ? 'Raw meat & fish' : k}</span><Toggle checked={v} onChange={(x) => setRestricted({ ...restricted, [k]: x })} /></div>)}</div>
        </Panel>
        <Panel title="Roles & permissions">
          <div className="overflow-x-auto">
            <table className="w-full text-sm"><thead className="bg-slate-50"><tr><th className="table-th">Role</th>{['Sellers', 'Products', 'Payments', 'Tickets', 'Settings'].map((h) => <th key={h} className="table-th text-center">{h}</th>)}</tr></thead>
              <tbody className="divide-y divide-slate-100">{[['Administrator', [1, 1, 1, 1, 1]], ['Finance officer', [0, 0, 1, 0, 0]], ['Support officer', [0, 0, 0, 1, 0]], ['Field agent', [1, 1, 0, 0, 0]]].map(([r, p]) => <tr key={r}><td className="table-td font-semibold">{r}</td>{p.map((x, i) => <td key={i} className="table-td text-center">{x ? <Check size={16} className="mx-auto text-brand-600" /> : <X size={14} className="mx-auto text-slate-300" />}</td>)}</tr>)}</tbody>
            </table>
          </div>
        </Panel>
        <Panel title="Audit log">
          <div className="divide-y divide-slate-100">{[...log, ...auditLog].map((a, i) => <div key={i} className="px-5 py-3 text-sm"><div className="text-slate-700">{a.action}</div><div className="text-xs text-slate-400">{a.who} · {fmtDate(a.at, true)}</div></div>)}</div>
        </Panel>
        <button className="btn-primary" onClick={() => toast('Settings saved')}>Save settings</button>
      </div>
    </div>
  )
}

export function AdminDelivery() {
  const { toast, deliveryConfigs } = useApp()
  const [method, setMethod] = useState('all')
  const [couriers, setCouriers] = useState(courierPartners)
  const [rules, setRules] = useState({ maxSellerFee: 1000, sellerFeeShare: 100, failedAttempts: 2, pickupHoldDays: 5 })
  const list = platformShipments.filter((s) => method === 'all' || s.method === method)
  const count = (m) => platformShipments.filter((s) => s.method === m).length
  const failed = platformShipments.filter((s) => s.status === 'Failed delivery')
  const configs = Object.entries(deliveryConfigs)

  return (
    <div className="space-y-6">
      <div className="rounded-2xl bg-brand-50 p-4 text-sm text-brand-800 ring-1 ring-brand-100">
        <b>MVP delivery model:</b> ApePola does not run its own delivery fleet. Each entrepreneur delivers themselves, uses a third-party courier, or lets customers pick up. The platform records charges and tracks every suborder's delivery status.
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={Truck} label="Courier shipments" value={count('courier')} tone="sky" hint="3 courier partners" />
        <StatCard icon={Bike} label="Seller-managed deliveries" value={count('seller')} />
        <StatCard icon={Store} label="Self-pickups" value={count('pickup')} tone="sun" />
        <StatCard icon={AlertTriangle} label="Failed deliveries" value={failed.length} tone="rose" hint="Needs follow-up" />
      </div>

      <Panel title="Delivery status — all suborders" action={
        <div className="flex gap-1">{[['all', 'All'], ['seller', '🛵 Seller'], ['courier', '🚚 Courier'], ['pickup', '🏪 Pickup']].map(([k, l]) => <button key={k} onClick={() => setMethod(k)} className={`rounded-full px-3 py-1 text-xs font-semibold ${method === k ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-600'}`}>{l}</button>)}</div>
      }>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-slate-50"><tr><th className="table-th">Suborder</th><th className="table-th">Seller</th><th className="table-th">Customer / destination</th><th className="table-th">Method</th><th className="table-th text-right">Charge</th><th className="table-th">Status</th><th className="table-th">Updated</th></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {list.map((s) => (
                <tr key={s.suborder}>
                  <td className="table-td font-semibold">{s.suborder}</td>
                  <td className="table-td">{s.seller}</td>
                  <td className="table-td">{s.customer}<div className="text-xs text-slate-400">{s.to}</div></td>
                  <td className="table-td"><ShippingBadge shipping={s} /></td>
                  <td className="table-td text-right">{s.fee ? money(s.fee) : 'Free'}</td>
                  <td className="table-td"><StatusChip status={s.status} />{s.note && <div className="mt-1 text-xs text-rose-600">{s.note}</div>}</td>
                  <td className="table-td text-xs text-slate-400">{fmtDate(s.updated, true)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>

      <div className="grid gap-6 xl:grid-cols-2">
        <Panel title="Third-party courier partners" action={<button className="btn-outline px-3 py-1.5 text-xs" onClick={() => toast('Courier onboarding form (Phase 2)')}><Plus size={14} /> Add courier</button>}>
          <div className="divide-y divide-slate-100">
            {couriers.map((c) => (
              <div key={c.id} className="px-5 py-4">
                <div className="flex items-center gap-3">
                  <span className="text-2xl">{c.logo}</span>
                  <div className="flex-1"><div className="font-semibold">{c.name}</div><div className="text-xs text-slate-500">{c.coverage} · used by {configs.filter(([, v]) => v.courier.enabled && v.courier.partners.includes(c.id)).length} sellers</div></div>
                  <Toggle checked={c.active} onChange={(v) => { setCouriers((l) => l.map((x) => (x.id === c.id ? { ...x, active: v } : x))); toast(`${c.short} ${v ? 'enabled' : 'disabled'}`) }} />
                </div>
                <div className="mt-3 grid grid-cols-3 gap-2 text-center text-xs">
                  {Object.entries(c.rates).map(([z, r]) => <div key={z} className="rounded-lg bg-slate-50 p-2"><div className="text-slate-400">{zoneLabel[z]}</div><div className="font-bold">{r == null ? 'n/a' : money(r)}</div><div className="text-slate-400">{c.eta[z] ?? ''}</div></div>)}
                </div>
              </div>
            ))}
          </div>
        </Panel>
        <div className="space-y-6">
          <Panel title="Delivery charge rules" action={<button className="btn-primary px-3 py-1.5 text-xs" onClick={() => toast('Delivery rules saved · logged in audit trail')}>Save</button>}>
            <div className="grid gap-4 p-5 sm:grid-cols-2">
              <div><label className="label">Max seller delivery charge (Rs.)</label><input type="number" className="input" value={rules.maxSellerFee} onChange={(e) => setRules({ ...rules, maxSellerFee: +e.target.value })} /></div>
              <div><label className="label">Seller keeps of own delivery charge (%)</label><input type="number" className="input" value={rules.sellerFeeShare} onChange={(e) => setRules({ ...rules, sellerFeeShare: +e.target.value })} /></div>
              <div><label className="label">Failed attempts before return</label><input type="number" className="input" value={rules.failedAttempts} onChange={(e) => setRules({ ...rules, failedAttempts: +e.target.value })} /></div>
              <div><label className="label">Hold uncollected pickups (days)</label><input type="number" className="input" value={rules.pickupHoldDays} onChange={(e) => setRules({ ...rules, pickupHoldDays: +e.target.value })} /></div>
              <p className="text-xs text-slate-500 sm:col-span-2">Courier charges are passed to the courier in settlements; seller delivery charges are added to the seller's earnings. Commission is calculated on product value only.</p>
            </div>
          </Panel>
          <Panel title="Seller delivery coverage">
            <div className="divide-y divide-slate-100">
              {configs.map(([sid, v]) => {
                const s = sellers.find((x) => x.id === sid)
                return (
                  <div key={sid} className="flex flex-wrap items-center gap-2 px-5 py-3 text-sm">
                    <span className="text-lg">{s.emoji}</span><span className="flex-1 font-semibold">{s.name}</span>
                    {v.sellerDelivery.enabled && <span className="chip bg-brand-50 text-brand-700">🛵 {v.sellerDelivery.areas.map((a) => a.district).join(', ')}</span>}
                    {v.courier.enabled && <span className="chip bg-sky-50 text-sky-700">🚚 {v.courier.partners.map((id) => courierPartners.find((c) => c.id === id).short).join(', ')}</span>}
                    {v.selfPickup && <span className="chip bg-sun-100 text-sun-600">🏪 {v.pickupLocations.length} pickup point{v.pickupLocations.length > 1 ? 's' : ''}</span>}
                  </div>
                )
              })}
            </div>
          </Panel>
        </div>
      </div>
    </div>
  )
}

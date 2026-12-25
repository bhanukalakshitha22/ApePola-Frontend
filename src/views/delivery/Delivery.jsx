'use client'
import { useState } from 'react'
import { Phone, Package, Check, X, Camera, KeyRound, Truck, Clock, Store, Home, Search, Weight, ScanLine } from 'lucide-react'
import { useApp } from '@/context/AppContext'
import { deliveryJobs } from '@/data/operations'
import { StatCard, StatusChip, Modal } from '@/components/ui'

// Third-party courier partner portal (e.g. Island Express Couriers).
// Sellers book parcels; the courier updates pickup → transit → delivery status,
// which syncs back to the seller and customer order tracking.
const NEXT = { 'Awaiting pickup': 'Picked up', 'Picked up': 'In transit' }

export function DeliveryJobs() {
  const { toast } = useApp()
  const [jobs, setJobs] = useState(deliveryJobs)
  const [tab, setTab] = useState('active')
  const [q, setQ] = useState('')
  const [proof, setProof] = useState(null)
  const [fail, setFail] = useState(null)
  const set = (id, status) => setJobs((l) => l.map((j) => (j.id === id ? { ...j, status } : j)))
  const isDone = (j) => ['Delivered', 'Failed delivery'].includes(j.status)
  const active = jobs.filter((j) => !isDone(j))
  const list = (tab === 'active' ? active : jobs.filter(isDone)).filter((j) => !q || `${j.id} ${j.suborder} ${j.customer} ${j.seller}`.toLowerCase().includes(q.toLowerCase()))

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-4 rounded-2xl bg-gradient-to-r from-sky-600 to-brand-600 p-5 text-white">
        <span className="grid h-14 w-14 place-items-center rounded-2xl bg-white/15 text-3xl">🚚</span>
        <div className="flex-1">
          <div className="text-xs uppercase tracking-widest text-sky-100">Third-party courier partner</div>
          <div className="text-xl font-extrabold">Island Express Couriers</div>
          <div className="text-sm text-sky-50">Parcels booked by ApePola entrepreneurs · status updates sync to seller & customer tracking</div>
        </div>
        <div className="rounded-xl bg-white/15 px-4 py-2 text-sm">API / webhook integration: <b>Phase 2</b></div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard icon={Package} label="Awaiting pickup from sellers" value={jobs.filter((j) => j.status === 'Awaiting pickup').length} tone="sky" />
        <StatCard icon={Truck} label="In transit" value={jobs.filter((j) => ['Picked up', 'In transit'].includes(j.status)).length} />
        <StatCard icon={Check} label="Delivered this week" value="128" hint="97% first-attempt success" />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2">
          {[['active', `Active (${active.length})`], ['done', 'Completed / failed']].map(([k, l]) => <button key={k} onClick={() => setTab(k)} className={`rounded-full px-4 py-2 text-sm font-semibold ${tab === k ? 'bg-brand-600 text-white' : 'bg-white text-slate-600 ring-1 ring-slate-200'}`}>{l}</button>)}
        </div>
        <div className="relative w-full max-w-xs"><Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" /><input className="input pl-9" placeholder="Tracking no, order, customer…" value={q} onChange={(e) => setQ(e.target.value)} /></div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        {list.map((j) => (
          <div key={j.id} className="card overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3">
              <div><span className="font-mono font-bold">{j.id}</span> <span className="text-xs text-slate-400">· ApePola {j.suborder}</span></div>
              <StatusChip status={j.status} />
            </div>
            <div className="space-y-4 p-5">
              <div className="flex gap-3">
                <div className="flex flex-col items-center"><span className="grid h-8 w-8 place-items-center rounded-full bg-sun-100 text-sun-600"><Store size={15} /></span><span className="my-1 w-0.5 flex-1 bg-slate-200" /><span className="grid h-8 w-8 place-items-center rounded-full bg-brand-100 text-brand-700"><Home size={15} /></span></div>
                <div className="flex-1 space-y-4 text-sm">
                  <div><div className="text-xs text-slate-400">Collect from seller</div><div className="font-semibold">{j.seller}</div><div className="text-slate-500">{j.pickup}</div></div>
                  <div><div className="text-xs text-slate-400">Deliver to</div><div className="font-semibold">{j.customer}</div><div className="text-slate-500">{j.drop}</div></div>
                </div>
              </div>
              <div className="flex flex-wrap gap-2 text-xs">
                <span className="chip bg-slate-100 text-slate-600"><Package size={12} /> {j.items} items</span>
                <span className="chip bg-slate-100 text-slate-600"><Weight size={12} /> {j.weight}</span>
                <span className="chip bg-slate-100 text-slate-600"><Clock size={12} /> {j.window}</span>
              </div>
            </div>
            {tab === 'active' && (
              <div className="flex flex-wrap justify-end gap-2 border-t border-slate-100 bg-slate-50/60 px-5 py-3">
                <button className="btn-ghost px-3 py-1.5 text-xs" onClick={() => toast(`Calling ${j.status === 'Awaiting pickup' ? j.seller : j.customer} (demo)`)}><Phone size={14} /> Call</button>
                {NEXT[j.status] && <button className="btn-primary px-3 py-1.5 text-xs" onClick={() => { set(j.id, NEXT[j.status]); toast(`${j.id} → ${NEXT[j.status]} · seller & customer notified`) }}>{j.status === 'Awaiting pickup' ? <><ScanLine size={14} /> Scan & collect</> : <><Truck size={14} /> Mark in transit</>}</button>}
                {j.status === 'In transit' && <>
                  <button className="btn-danger px-3 py-1.5 text-xs" onClick={() => setFail(j)}><X size={14} /> Failed</button>
                  <button className="btn-sun px-3 py-1.5 text-xs" onClick={() => setProof(j)}><Check size={14} /> Confirm delivery</button>
                </>}
              </div>
            )}
          </div>
        ))}
      </div>

      <Modal open={!!proof} onClose={() => setProof(null)} title={`Proof of delivery · ${proof?.id}`}>
        {proof && (
          <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); set(proof.id, 'Delivered'); setProof(null); toast('Delivery confirmed · ApePola order updated') }}>
            <div><label className="label flex items-center gap-1.5"><KeyRound size={14} /> Customer OTP</label><input required maxLength={4} className="input text-center text-lg tracking-[0.6em]" placeholder="0000" /></div>
            <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-dashed border-slate-300 p-5 text-sm text-slate-500 hover:border-brand-300"><Camera size={18} /> Photo of parcel at door<input type="file" accept="image/*" capture="environment" className="hidden" /></label>
            <button className="btn-primary w-full">Confirm delivered</button>
          </form>
        )}
      </Modal>
      <Modal open={!!fail} onClose={() => setFail(null)} title={`Failed delivery · ${fail?.id}`}>
        {fail && (
          <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); set(fail.id, 'Failed delivery'); setFail(null); toast('Failed delivery recorded · seller notified', 'error') }}>
            <select className="input"><option>Customer not available</option><option>Wrong / incomplete address</option><option>Customer refused parcel</option><option>Unable to reach location</option></select>
            <textarea className="input" rows={2} placeholder="Notes" />
            <select className="input"><option>Reattempt tomorrow</option><option>Return to seller</option><option>Hold at branch for customer collection</option></select>
            <button className="btn-danger w-full">Record failed delivery</button>
          </form>
        )}
      </Modal>
    </div>
  )
}

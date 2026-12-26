'use client'
import { useState } from 'react'
import { MapPin, Pencil, Plus, Trash2 } from 'lucide-react'
import { AddressModal, useAddressText } from '@/components/address'
import { EmptyState } from '@/components/ui'
import { useApp } from '@/context/AppContext'
import { problemText, useAddressesQuery, useRemoveAddressMutation, useSaveAddressMutation } from '@/store/api'

export default function Addresses() {
  const { toast } = useApp()
  const where = useAddressText()
  const { data: list, error, refetch } = useAddressesQuery()
  const [save, saving] = useSaveAddressMutation()
  const [remove, removing] = useRemoveAddressMutation()
  const [open, setOpen] = useState(null) // an address, or "new"
  const busy = saving.isLoading || removing.isLoading
  const run = async (request, done) => { const r = await request; toast(r.error ? problemText(r.error) : done, r.error ? 'error' : 'success') }
  const makeDefault = ({ id, label, receiverName, phone, line, town, districtId }) => run(save({ id, label, receiverName, phone, line, town, districtId, isDefault: true }), 'This is now your default address')

  if (!list) return error ? <EmptyState emoji="🌧️" title="We can’t show your addresses now" text={problemText(error)} action={<button className="btn-primary" onClick={refetch}>Try again</button>} /> : <div className="card h-64 animate-pulse bg-slate-50" aria-busy="true" />
  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3"><h1 className="text-2xl font-extrabold">Delivery addresses</h1><button className="btn-primary" onClick={() => setOpen('new')}><Plus size={16} /> Add address</button></div>
      {!list.length && <EmptyState emoji="🏠" title="No addresses yet" text="Save your home or office here, and checkout is faster." />}
      <div className="grid gap-4 md:grid-cols-2">
        {list.map((a) => (
          <div key={a.id} className={`card p-5 ${a.isDefault ? 'ring-2 ring-brand-400' : ''}`} data-address>
            <div className="flex items-center justify-between gap-2">
              <span className="chip min-w-0 break-words bg-brand-50 text-brand-700"><MapPin size={12} /> {a.label}</span>
              {a.isDefault && <span className="chip bg-sun-100 text-sun-600">Default</span>}
            </div>
            <div className="mt-3 break-words font-semibold">{a.receiverName}</div>
            <div className="break-words text-sm text-slate-500">{where(a)}<br />+{a.phone}</div>
            <div className="mt-4 flex flex-wrap gap-2 border-t border-slate-100 pt-3">
              {!a.isDefault && <button disabled={busy} className="btn-ghost px-2 py-1 text-xs" onClick={() => makeDefault(a)}>Make default</button>}
              <button className="btn-ghost px-2 py-1 text-xs" onClick={() => setOpen(a)}><Pencil size={13} /> Change</button>
              <button disabled={busy} className="btn-ghost px-2 py-1 text-xs hover:text-rose-600" onClick={() => { if (window.confirm(`Delete the address “${a.label}”?`)) run(remove(a.id), 'Address deleted') }}><Trash2 size={13} /> Delete</button>
            </div>
          </div>
        ))}
      </div>
      {open && <AddressModal value={open === 'new' ? null : open} onClose={() => setOpen(null)} onSaved={() => { setOpen(null); toast('Address saved') }} />}
    </div>
  )
}

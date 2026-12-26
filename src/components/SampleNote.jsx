import { Info } from 'lucide-react'

/** Shown on every screen that is not connected to the backend yet, so nobody takes its numbers for real ones. */
export default function SampleNote({ className = '' }) {
  return <p className={`flex items-start gap-2 rounded-xl bg-sun-50 px-4 py-3 text-sm text-slate-700 ring-1 ring-sun-200 ${className}`}><Info size={16} className="mt-0.5 shrink-0 text-sun-600" /> This page still shows sample data. It is not connected to the backend yet, and nothing here is saved for real.</p>
}

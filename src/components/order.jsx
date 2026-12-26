'use client'
// Small parts that the customer's and the seller's order pages share.
import { useApp } from '@/context/AppContext'
import { problemText } from '@/store/api'

/** Order pages ask again when they open, when the window comes back, and after some time. */
export const NEWS = { refetchOnMountOrArgChange: true, refetchOnFocus: true, skipPollingIfUnfocused: true }
export const Chip = ({ look }) => <span className={`chip ${look.tone}`}>{look.label}</span>
export const Wait = () => <div className="card h-64 animate-pulse bg-slate-50" aria-busy="true" />

/** Opens something private in a new tab. `ask` gives { data, error }, and data is a whole page as text, or { url }. */
export function useNewTab() {
  const { toast } = useApp()
  return async (ask) => {
    const tab = window.open('', '_blank') // now, because browsers block a page that opens later
    const { data, error } = await ask()
    if (error || !tab) { tab?.close(); return toast(error ? problemText(error) : 'Please allow this website to open a new page.', 'error') }
    if (data.url) return tab.location.replace(data.url)
    const url = URL.createObjectURL(new Blob([data], { type: 'text/html;charset=utf-8' }))
    tab.location.replace(url)
    setTimeout(() => URL.revokeObjectURL(url), 60_000)
  }
}

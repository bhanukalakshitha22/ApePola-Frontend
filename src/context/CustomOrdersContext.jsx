'use client'
import { createContext, useCallback, useContext, useMemo } from 'react'
import { money, usePersistent, useApp } from './AppContext'
import { STATUS, blankCustom, seedCustomSettings, seedRequests, statusOf } from '@/data/customOrders'

const CustomOrdersContext = createContext(null)
const now = () => new Date().toISOString()

export function CustomOrdersProvider({ children }) {
  const { toast } = useApp()
  const [settings, setSettings] = usePersistent('gh.custom.settings', seedCustomSettings)
  const [stored, setStored] = usePersistent('gh.custom.requests', seedRequests)
  const requests = useMemo(() => stored.map((r) => ({ ...r, status: statusOf(r) })), [stored])

  /** What the seller allows for a product (switched off when never set). */
  const settingsOf = useCallback((productId) => settings[productId] ?? blankCustom, [settings])
  const saveSettings = useCallback((productId, value) => setSettings((s) => ({ ...s, [productId]: value })), [setSettings])

  /** Every step is allowed only from certain statuses, and is written to the history both sides see. */
  const step = useCallback((id, from, by, text, patch) => {
    const r = requests.find((x) => x.id === id)
    if (!r || !from.includes(r.status)) { toast(`This is not possible now. Status: ${STATUS[r?.status] ?? 'not found'}`, 'error'); return false }
    setStored((l) => l.map((x) => (x.id === id ? { ...x, ...patch, history: [...x.history, { at: now(), by, text }] } : x)))
    return true
  }, [requests, setStored, toast])

  const actions = useMemo(() => ({
    // ---- customer ----
    submitRequest(form) {
      const id = `CO-${String(Math.max(0, ...requests.map((r) => +r.id.slice(3))) + 1).padStart(3, '0')}`
      setStored((l) => [{ ...form, id, mine: true, status: 'new', offer: null, created: now(), history: [{ at: now(), by: 'customer', text: `Request sent for ${form.qty} units` }] }, ...l])
      toast(`Request ${id} sent to the seller`)
      return id
    },
    reviseRequest: (id, form) => step(id, ['offer', 'expired'], 'customer', `Request changed: ${form.qty} units, needed by ${form.needBy}`, { ...form, status: 'new', offer: null }) && (toast('Changed request sent to the seller'), true),
    answerQuestion: (id, answer) => step(id, ['question'], 'customer', `Answer: ${answer}`, { status: 'new' }) && toast('Answer sent to the seller'),
    cancelRequest: (id) => step(id, ['new', 'question'], 'customer', 'Request cancelled', { status: 'cancelled' }) && toast('Request cancelled'),
    declineOffer: (id) => step(id, ['offer'], 'customer', 'Offer rejected', { status: 'declined' }) && toast('Offer rejected. The seller has been told.'),
    acceptOffer: (id) => step(id, ['offer'], 'customer', 'Offer accepted', { status: 'accepted' }),
    completeRequest: (id, orderId) => step(id, ['accepted'], 'customer', `Order ${orderId} created`, { status: 'ordered', orderId }),
    // ---- seller ----
    askQuestion: (id, question) => step(id, ['new'], 'seller', `Question: ${question}`, { status: 'question' }) && toast('Question sent to the customer'),
    rejectRequest: (id, reason) => step(id, ['new', 'question', 'expired'], 'seller', `Request rejected: ${reason}`, { status: 'rejected' }) && toast('Request rejected. The customer has been told.'),
    sendOffer: (id, offer) => step(id, ['new', 'expired'], 'seller', `Offer sent: ${offer.qty} units at ${money(offer.unitPrice)} each`, { status: 'offer', offer }) && toast('Offer sent to the customer'),
  }), [requests, setStored, step, toast])

  return <CustomOrdersContext.Provider value={{ requests, settingsOf, saveSettings, ...actions }}>{children}</CustomOrdersContext.Provider>
}

export const useCustomOrders = () => useContext(CustomOrdersContext)

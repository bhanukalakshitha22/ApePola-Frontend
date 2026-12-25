'use client'
// FR-17 B2B state: conversations, quotations, wholesale orders, blocks, reports and the
// logged-in business's subscription. Persisted in the browser for the demo.
import { createContext, useCallback, useContext, useEffect, useMemo, useRef } from 'react'
import { usePersistent, useApp } from './AppContext'
import { ME, subscriptions, wholesaleOffers, offerName, seedConversations, seedWholesaleOrders, sampleReports, businesses, businessById, seedReviews, ratingSummary } from '@/data/b2b'
import { isOpen, matchSupplier, seedRequirements } from '@/data/requirements'

const B2BContext = createContext(null)
const seedOffers = wholesaleOffers[ME].map((o, i) => ({ ...o, id: `wf${i + 1}`, visible: true }))
const now = () => new Date().toISOString()
const uid = (p) => `${p}${Math.random().toString(36).slice(2, 8)}`

export const quoteTotal = (q) => q.items.reduce((a, i) => a + i.qty * i.unitPrice, 0) + (Number(q.deliveryFee) || 0)

// Demo only: the other business "replies" a few seconds after you write.
const autoReplies = {
  text: ['Thanks, noted 👍', 'Sounds good — let me check with my team.', 'Understood. I will get back to you today.'],
  inquiry: ['Thanks for the inquiry! We will send a quotation shortly.'],
  quote: ['Thank you for the quotation — reviewing it now.'],
  product: ['Nice — can you share the wholesale price for this?'],
  file: ['Got the file, thanks.'],
}

export function B2BProvider({ children }) {
  const { toast, deliveryConfigs } = useApp()
  const [mySub, setMySub] = usePersistent('gh.b2b.sub.v3', subscriptions[ME])
  const [conversations, setConversations] = usePersistent('gh.b2b.conversations', seedConversations)
  const [orders, setOrders] = usePersistent('gh.b2b.orders', seedWholesaleOrders)
  const [blocked, setBlocked] = usePersistent('gh.b2b.blocked', [])
  const [reports, setReports] = usePersistent('gh.b2b.reports', sampleReports)
  const [reviews, setReviews] = usePersistent('gh.b2b.reviews', seedReviews)
  const [myOffers, setMyOffers] = usePersistent('gh.b2b.offers', seedOffers)
  const [requirements, setRequirements] = usePersistent('gh.b2b.requirements', seedRequirements)
  const [dismissed, setDismissed] = usePersistent('gh.b2b.dismissed', [])
  const activeConversation = useRef(null)
  const timers = useRef([])
  useEffect(() => () => timers.current.forEach(clearTimeout), [])

  const subOf = useCallback((id) => (id === ME ? mySub : subscriptions[id]), [mySub])
  const isEligible = useCallback((id) => subOf(id)?.plan === 'business' && subOf(id)?.status === 'active', [subOf])
  const meEligible = isEligible(ME)

  /** Can I send a NEW message in this conversation? History is always readable. */
  const canMessage = useCallback((conv) => {
    if (!meEligible) return { ok: false, reason: 'Your Business subscription is not active. Renew it to send new B2B messages — your history stays available.' }
    if (blocked.includes(conv.with)) return { ok: false, reason: 'You blocked this business. Unblock to continue the conversation.' }
    if (!isEligible(conv.with)) return { ok: false, reason: `${businessById(conv.with)?.name} no longer has an active Business subscription, so new messages are paused. Existing orders are not affected.` }
    return { ok: true }
  }, [meEligible, blocked, isEligible])

  // ---- wholesale offers ----
  /** Offers other businesses can see (hidden ones are left out). */
  const offersOf = useCallback((id) => (id === ME ? myOffers.filter((o) => o.visible) : wholesaleOffers[id] ?? []), [myOffers])
  /** Adds an offer, or updates the one with the same id. */
  const saveOffer = useCallback((offer) => {
    setMyOffers((l) => (offer.id ? l.map((o) => (o.id === offer.id ? offer : o)) : [...l, { ...offer, id: uid('wf') }]))
    toast(!offer.id ? `${offerName(offer)} added to your wholesale offers` : offer.visible ? 'Wholesale offer updated' : `${offerName(offer)} is hidden from other businesses`)
  }, [setMyOffers, toast])
  const removeOffer = useCallback((id) => { setMyOffers((l) => l.filter((o) => o.id !== id)); toast('Wholesale offer removed') }, [setMyOffers, toast])

  const patchConv = useCallback((id, fn) => setConversations((cs) => cs.map((c) => (c.id === id ? fn(c) : c))), [setConversations])

  const scheduleReply = useCallback((conv, type) => {
    const list = autoReplies[type] ?? autoReplies.text
    const t = setTimeout(() => {
      const text = list[Math.floor(Math.random() * list.length)]
      setConversations((cs) => cs.map((c) => (c.id === conv.id
        ? { ...c, messages: [...c.messages, { id: uid('m'), from: conv.with, at: now(), type: 'text', text }], unread: activeConversation.current === c.id ? 0 : c.unread + 1 }
        : c)))
      if (activeConversation.current !== conv.id) toast(`💬 New message from ${businessById(conv.with)?.name}`)
    }, 2500)
    timers.current.push(t)
  }, [setConversations, toast])

  const send = useCallback((convId, type, body) => {
    const conv = conversations.find((c) => c.id === convId)
    const check = canMessage(conv)
    if (!check.ok) { toast(check.reason, 'error'); return false }
    let status = conv.status
    if (type === 'inquiry') status = conv.role === 'buyer' ? 'Negotiating' : conv.status
    if (type === 'quote') status = 'Quotation sent'
    if (type === 'text' && ['New inquiry', 'Closed'].includes(conv.status)) status = 'Negotiating'
    patchConv(convId, (c) => ({ ...c, status, messages: [...c.messages, { id: uid('m'), from: ME, at: now(), type, ...body }] }))
    scheduleReply(conv, type)
    return true
  }, [conversations, canMessage, patchConv, scheduleReply, toast])

  /** Opens (or reuses) a conversation with another eligible business. */
  const startConversation = useCallback((partnerId, subject, role = 'buyer') => {
    if (!meEligible) { toast('B2B chat needs an active Business subscription', 'error'); return null }
    if (!isEligible(partnerId)) { toast('This business does not have an active Business subscription', 'error'); return null }
    if (blocked.includes(partnerId)) { toast('You blocked this business', 'error'); return null }
    const existing = conversations.find((c) => c.with === partnerId && c.status !== 'Closed')
    if (existing) return existing.id
    const id = uid('c')
    setConversations((cs) => [{ id, with: partnerId, role, subject: subject || 'New conversation', status: 'Negotiating', unread: 0, pinned: false, messages: [] }, ...cs])
    return id
  }, [meEligible, isEligible, blocked, conversations, setConversations, toast])

  const markRead = useCallback((convId) => {
    activeConversation.current = convId
    setConversations((cs) => (cs.some((c) => c.id === convId && c.unread) ? cs.map((c) => (c.id === convId ? { ...c, unread: 0 } : c)) : cs))
  }, [setConversations])
  const leave = useCallback(() => { activeConversation.current = null }, [])

  // ---- buying requirements ----
  const matchFor = useCallback((r, id) => matchSupplier(r, businessById(id), { offers: offersOf(id), config: deliveryConfigs[id] }), [offersOf, deliveryConfigs])
  /** Business subscribers who sell the product and can supply the district. These are notified. */
  const suppliersFor = useCallback((r) => businesses.filter((b) => b.id !== ME && isEligible(b.id) && !blocked.includes(b.id) && matchFor({ ...r, buyer: ME }, b.id)?.strong), [isEligible, blocked, matchFor])
  const myRequirements = useMemo(() => requirements.filter((r) => r.buyer === ME), [requirements])
  /** Open requirements of other businesses that I could supply, best matches first. */
  const opportunities = useMemo(() => (!meEligible ? [] : requirements
    .filter((r) => r.buyer !== ME && isOpen(r) && isEligible(r.buyer) && !blocked.includes(r.buyer) && !dismissed.includes(r.id))
    .map((r) => ({ r, match: matchFor(r, ME), conversation: conversations.find((c) => c.requirementId === r.id) }))
    .filter((o) => o.match)
    .sort((a, b) => b.match.strong - a.match.strong || b.r.created.localeCompare(a.r.created))), [meEligible, requirements, isEligible, blocked, dismissed, matchFor, conversations])

  /** The conversation starts with the requirement, so both sides see what it is about. */
  const requirementChat = (r, partner, role, productId, messages = []) => ({
    id: uid('c'), with: partner, role, requirementId: r.id, subject: `${r.product} (${r.id})`, status: 'New inquiry', unread: messages.length, pinned: false,
    messages: [{ id: uid('m'), from: r.buyer, at: r.created, type: 'inquiry', inquiry: { requirementId: r.id, items: [{ name: r.product, productId, qty: r.qty, unit: r.unit }], frequency: r.frequency, targetPrice: r.targetPrice, deliveryTo: r.district, notes: r.details } }, ...messages],
  })
  /** Supplier side: opens the chat about a requirement, or starts it. */
  const openOpportunity = useCallback((id) => {
    const found = opportunities.find((o) => o.r.id === id)
    if (!found) { toast('This requirement is no longer open', 'error'); return null }
    if (found.conversation) return found.conversation.id
    const conv = requirementChat(found.r, found.r.buyer, 'supplier', found.match.productId)
    setConversations((cs) => [conv, ...cs])
    return conv.id
  }, [opportunities, setConversations, toast])
  const dismissOpportunity = useCallback((id) => { setDismissed((d) => [...d, id]); toast('Removed from your opportunities') }, [setDismissed, toast])

  /** Buyer side: publishes a requirement and notifies the suppliers who match. */
  const publishRequirement = useCallback((form) => {
    if (!meEligible) { toast('Publishing needs an active Business subscription', 'error'); return false }
    const suppliers = suppliersFor(form)
    const r = { ...form, id: `BR-${Math.floor(1100 + Math.random() * 8900)}`, buyer: ME, status: 'open', created: now(), notified: suppliers.map((b) => b.id) }
    setRequirements((rs) => [r, ...rs])
    toast(suppliers.length ? `Published. ${suppliers.length} supplier${suppliers.length === 1 ? '' : 's'} notified.` : 'Published. No supplier matched yet.')
    // Demo only: the first supplier starts a chat a few seconds later.
    if (suppliers.length) timers.current.push(setTimeout(() => {
      const hello = { id: uid('m'), from: suppliers[0].id, at: now(), type: 'text', text: `Hello! We saw that you need ${r.product}. We can supply ${r.district}. Can we talk about price and delivery?` }
      setConversations((cs) => [requirementChat(r, suppliers[0].id, 'buyer', null, [hello]), ...cs])
      toast(`💬 ${suppliers[0].name} replied to your requirement`)
    }, 4000))
    return true
  }, [meEligible, suppliersFor, setRequirements, setConversations, toast])
  const closeRequirement = useCallback((id) => { setRequirements((rs) => rs.map((r) => (r.id === id ? { ...r, status: 'closed' } : r))); toast('Requirement closed. Your chats stay open.') }, [setRequirements, toast])

  const setQuoteStatus = (conv, quoteId, status) => ({
    ...conv,
    messages: conv.messages.map((m) => (m.type === 'quote' && m.quote.id === quoteId ? { ...m, quote: { ...m.quote, status } } : m)),
  })

  /** Buyer accepts a supplier's quotation → wholesale order (0% commission). */
  const acceptQuote = useCallback((convId, quoteId, { address }) => {
    const conv = conversations.find((c) => c.id === convId)
    if (!meEligible) { toast('Renew your Business subscription to accept quotations', 'error'); return null }
    const quote = conv.messages.find((m) => m.type === 'quote' && m.quote.id === quoteId)?.quote
    const orderId = `WO-${Math.floor(2100 + Math.random() * 800)}`
    const due = new Date(Date.now() + quote.leadTimeDays * 86400000).toISOString().slice(0, 10)
    setOrders((os) => [{
      id: orderId, quoteId, conversationId: convId, buyer: ME, supplier: conv.with, created: now(), items: quote.items, deliveryFee: Number(quote.deliveryFee) || 0,
      paymentTerms: quote.paymentTerms, deliveryTerms: quote.deliveryTerms, deliverySchedule: quote.deliverySchedule, due, status: 'Confirmed', address,
    }, ...os])
    patchConv(convId, (c) => ({
      ...setQuoteStatus(c, quoteId, 'accepted'),
      status: 'Order created',
      messages: [...setQuoteStatus(c, quoteId, 'accepted').messages, { id: uid('m'), from: 'system', at: now(), type: 'system', text: `You accepted quotation ${quoteId}. Wholesale order ${orderId} was created.` }],
    }))
    toast(`Wholesale order ${orderId} created — 0% platform commission`)
    return orderId
  }, [conversations, meEligible, setOrders, patchConv, toast])

  const declineQuote = useCallback((convId, quoteId, revise = false) => {
    patchConv(convId, (c) => ({
      ...setQuoteStatus(c, quoteId, revise ? 'revision requested' : 'declined'),
      status: 'Negotiating',
      messages: [...setQuoteStatus(c, quoteId, revise ? 'revision requested' : 'declined').messages, { id: uid('m'), from: 'system', at: now(), type: 'system', text: revise ? `You asked for a revised quotation (${quoteId}).` : `You declined quotation ${quoteId}.` }],
    }))
  }, [patchConv])

  const closeConversation = useCallback((convId, open = false) => patchConv(convId, (c) => ({ ...c, status: open ? 'Negotiating' : 'Closed' })), [patchConv])
  const togglePin = useCallback((convId) => patchConv(convId, (c) => ({ ...c, pinned: !c.pinned })), [patchConv])

  const advanceOrder = useCallback((orderId, status) => setOrders((os) => os.map((o) => (o.id === orderId ? { ...o, status } : o))), [setOrders])

  const block = useCallback((id) => { setBlocked((b) => [...new Set([...b, id])]); toast(`${businessById(id)?.name} blocked`) }, [setBlocked, toast])
  const unblock = useCallback((id) => { setBlocked((b) => b.filter((x) => x !== id)); toast(`${businessById(id)?.name} unblocked`) }, [setBlocked, toast])
  const report = useCallback((id, reason, details) => {
    setReports((r) => [{ id: `R-${Math.floor(40 + Math.random() * 900)}`, at: now(), reporter: ME, reported: id, reason, details, status: 'Open' }, ...r])
    toast('Report sent to the ApePola trust & safety team')
  }, [setReports, toast])
  const resolveReport = useCallback((id, status) => setReports((r) => r.map((x) => (x.id === id ? { ...x, status } : x))), [setReports])

  // ---- reviews & ratings (verified by a delivered wholesale order) ----
  const reviewsOf = useCallback((id, role) => reviews.filter((r) => r.about === id && !r.hidden && (!role || r.role === role)), [reviews])
  const ratingOf = useCallback((id, role) => ratingSummary(reviewsOf(id, role)), [reviewsOf])
  const myReviewFor = useCallback((orderId) => reviews.find((r) => r.orderId === orderId && r.by === ME), [reviews])
  const canReview = useCallback((order) => {
    if (order.status !== 'Delivered') return { ok: false, reason: 'You can review once the order is delivered.' }
    if (![order.buyer, order.supplier].includes(ME)) return { ok: false, reason: 'Only businesses in this order can review it.' }
    if (reviews.some((r) => r.orderId === order.id && r.by === ME)) return { ok: false, reason: 'You already reviewed this order.' }
    return { ok: true }
  }, [reviews])
  const addReview = useCallback((order, { rating, scores, text }) => {
    if (!canReview(order).ok) return false
    const iSupply = order.supplier === ME
    const review = { id: uid('rv'), about: iSupply ? order.buyer : order.supplier, by: ME, role: iSupply ? 'buyer' : 'supplier', orderId: order.id, at: now(), rating, scores, items: order.items.map((i) => `${i.qty.toLocaleString()} × ${i.name}`).join(', '), text, reply: null, hidden: false }
    setReviews((rs) => [review, ...rs])
    toast('Thanks — your review is published')
    return true
  }, [canReview, setReviews, toast])
  const replyReview = useCallback((id, text) => { setReviews((rs) => rs.map((r) => (r.id === id && r.about === ME ? { ...r, reply: { text, at: now() } } : r))); toast('Reply posted') }, [setReviews, toast])
  const reportReview = useCallback((id, reason, details) => {
    const r = reviews.find((x) => x.id === id)
    if (!r) return
    setReports((rs) => [{ id: `R-${Math.floor(40 + Math.random() * 900)}`, at: now(), reporter: ME, reported: r.by, reviewId: id, reason: `Review: ${reason}`, details, status: 'Open' }, ...rs])
    toast('Review reported to the ApePola trust & safety team')
  }, [reviews, setReports, toast])
  /** Closes the open reports about one review. */
  const resolveReviewReports = useCallback((id, status) => setReports((l) => l.map((r) => (r.reviewId === id && r.status === 'Open' ? { ...r, status } : r))), [setReports])
  /** `hidden` is { reason, note, by, at }, or null to show the review again. */
  const setReviewHidden = useCallback((id, hidden) => setReviews((rs) => rs.map((r) => (r.id === id ? { ...r, hidden } : r))), [setReviews])

  const unreadTotal = useMemo(() => conversations.reduce((a, c) => a + (blocked.includes(c.with) ? 0 : c.unread), 0), [conversations, blocked])

  const value = {
    me: ME, mySub, setMySub, subOf, isEligible, meEligible, canMessage,
    conversations, startConversation, send, markRead, leave, acceptQuote, declineQuote, closeConversation, togglePin, unreadTotal,
    myRequirements, opportunities, suppliersFor, publishRequirement, closeRequirement, openOpportunity, dismissOpportunity,
    orders, advanceOrder, myOffers, offersOf, saveOffer, removeOffer,
    blocked, block, unblock, reports, report, resolveReport,
    reviews, reviewsOf, ratingOf, myReviewFor, canReview, addReview, replyReview, reportReview, setReviewHidden, resolveReviewReports,
  }
  return <B2BContext.Provider value={value}>{children}</B2BContext.Provider>
}

export const useB2B = () => useContext(B2BContext)

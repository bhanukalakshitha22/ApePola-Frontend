// Words for wholesale, as the backend sends them.
import { look } from './order'

export const BUSINESS_TYPES = { shop: 'Shop', maker: 'Maker', farm: 'Farm', hotel: 'Hotel', restaurant: 'Restaurant', retailer: 'Retailer', exporter: 'Exporter', other: 'Business' }
export const typeName = (type) => BUSINESS_TYPES[type] ?? 'Business'
export const UNITS = ['piece', 'set', 'kg', 'g', 'litre', 'metre', 'pack', 'box', 'dozen', 'bundle']
export const FREQUENCY = { once: 'One time', daily: 'Every day', weekly: 'Every week', monthly: 'Every month' }
const EACH = { once: '', daily: ' a day', weekly: ' a week', monthly: ' a month' }
const SHORT = ['kg', 'g', 'dozen']
/** "1 piece", "100 pieces", "50 kg" */
export const amount = (n, unit) => `${Number(n).toLocaleString('en-LK', { maximumFractionDigits: 3 })} ${unit}${Number(n) === 1 || SHORT.includes(unit) || !UNITS.includes(unit) ? '' : unit === 'box' ? 'es' : 's'}`
export const wanted = (r) => amount(r.quantity, r.unit) + EACH[r.frequency]
export const headline = (r) => `${typeName(r.buyer?.type)} needs ${wanted(r)} of ${r.item}`

export const chatLook = look({ new_inquiry: ['New inquiry', 'wait'], negotiating: ['Talking', 'new'], quoted: ['Quotation sent', 'go'], ordered: ['Ordered', 'good'], closed: ['Closed', 'bad'] })
export const CHAT_FILTERS = [['', 'All'], ['unread', 'Unread'], ['new_inquiry', 'New inquiries'], ['negotiating', 'Talking'], ['quoted', 'Quotations'], ['ordered', 'Orders'], ['closed', 'Closed']]
/** Why no message can be sent, for the place where the text box was. */
export const STOP = { YOUR_PLAN: 'You can read everything here. To write, you need an active Business plan.', YOU_BLOCKED: 'You blocked this business. Unblock it to write again.', NOT_AVAILABLE: 'This business cannot get new messages now.' }
/** One line about a message for the list of chats. */
export const lastWords = (m) => (!m ? '' : `${m.fromMe ? 'You: ' : ''}${m.kind === 'text' ? m.text || 'Sent a file or a product' : { requirement: 'A buying request', inquiry: 'An inquiry', quotation: 'A quotation', answer: 'An answer to a quotation', order: `Order ${m.text}` }[m.kind]}`)

export const quotationLook = (q) => look({ open: ['Waiting for an answer', 'wait'], replaced: ['Replaced by a newer one', 'bad'], changes_asked: ['Changes asked', 'new'], declined: ['Declined', 'bad'], accepted: ['Accepted', 'good'], expired: ['Too old', 'bad'] })(q.isExpired ? 'expired' : q.status)

const STEPS = { confirmed: ['Confirmed', 'new'], in_production: ['In production', 'new'], ready: ['Ready', 'go'], dispatched: ['Dispatched', 'go'], delivered: ['Delivered', 'good'] }
export const orderLook = look(STEPS)
export const ORDER_STEPS = Object.entries(STEPS).map(([key, [name]]) => [key, name])
export const stepButton = { in_production: 'Start production', ready: 'It is ready', dispatched: 'I sent it', delivered: 'I got everything' }

export const requestLook = look({ open: ['Open', 'good'], closed: ['Closed', 'bad'], expired: ['Ended', 'bad'] })
export const reportLook = look({ open: ['New', 'wait'], handling: ['Being handled', 'new'], closed: ['Closed', 'good'] })
export const REPORT_REASONS = ['Fraud or a scam.', 'Spam or advertising.', 'Rude or offensive messages.', 'The information is false.', 'Asked for a payment in a strange way.']

export const PAYMENT_TERMS = ['100% before you start', '50% first, 50% on delivery', 'All on delivery', '30 days after delivery']
export const DELIVERY_TERMS = ['The supplier delivers', 'By courier', 'The buyer collects']

/** The price of an offer for this quantity, or null below the smallest order. */
export const offerPrice = (offer, qty) => offer?.tiers.findLast((t) => Number(qty) >= t.minQty)?.unitPrice ?? null
/** In cents and rounded for each line, like the backend. */
export const quoteTotal = (items, delivery) => (items.reduce((n, i) => n + Math.round(Math.round(Number(i.unitPrice || 0) * 100) * Number(i.quantity || 0)), 0) + Math.round(Number(delivery || 0) * 100)) / 100
/** An empty box is not zero: the backend gets nothing. */
export const orNothing = (x) => (String(x ?? '').trim() === '' ? undefined : typeof x === 'string' ? x.trim() : x)
export const numberOrNothing = (x) => (String(x ?? '').trim() === '' ? undefined : Number(x))

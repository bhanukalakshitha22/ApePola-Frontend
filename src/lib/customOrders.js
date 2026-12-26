// Words for custom orders, as the backend sends them.
import { look } from './order'

const same = {
  waiting_payment: ['Waiting for payment', 'wait'], order_created: ['Ordered and paid', 'good'], offer_expired: ['Offer has ended', 'bad'], rejected: ['Not possible', 'bad'], offer_rejected: ['Offer not accepted', 'bad'], cancelled: ['Cancelled', 'bad'],
}
const LOOKS = {
  customer: look({ ...same, waiting_seller: ['The shop checks it', 'new'], question: ['The shop has a question', 'wait'], awaiting_customer: ['You have an offer', 'wait'] }),
  seller: look({ ...same, waiting_seller: ['Please answer', 'wait'], question: ['You asked a question', 'new'], awaiting_customer: ['Customer looks at your offer', 'new'] }),
}
export const requestLook = (r, who) => LOOKS[who](r.status)

const STEPS = {
  sent: 'sent the request', question: 'asked a question', answer: 'answered', changed: 'changed the request', offer: 'sent an offer', accepted: 'accepted the offer', ordered: 'placed the order',
  rejected: 'can’t do this', offer_rejected: 'did not accept the offer', cancelled: 'cancelled the request',
}
const BY = { customer: { customer: 'You', seller: 'The shop' }, seller: { customer: 'The customer', seller: 'You' } }
export const stepWords = (h, who) => `${BY[who][h.by]} ${STEPS[h.step] ?? h.step}`
/** The last words for a step, for example the question that waits for an answer. */
export const lastWords = (r, step) => r.history.findLast((h) => h.step === step)?.text

export const SHOP_REASONS = ['Not enough time', 'The quantity is too large', 'We can’t make this change', 'Materials are not available']
export const CUSTOMER_REASONS = ['It is too expensive', 'It takes too long', 'It is not what I need', 'I don’t need it any more']

/** A day in Sri Lanka, `n` days from now: "2026-12-28". */
export const dayIn = (n = 0) => new Date(Date.now() + n * 86_400_000).toLocaleDateString('en-CA', { timeZone: 'Asia/Colombo' })
export const deliveryWords = (d) => (d.method === 'pickup' ? `Pickup at ${d.pickup?.name ?? 'the shop'}` : d.method === 'own' ? 'The shop delivers it' : `Courier: ${d.courier}`)

// What can be changed on a product. In the form, the list is one line of text.
export const customForm = (s) => ({ isEnabled: s?.isEnabled ?? false, minQty: s?.minQty ?? 10, usualDays: s?.usualDays ?? 7, options: (s?.options ?? []).join(', ') })
export const customBody = (f) => ({ isEnabled: f.isEnabled, minQty: Number(f.minQty) || 1, usualDays: Number(f.usualDays) || 0, options: [...new Set(f.options.split(',').map((x) => x.trim()).filter(Boolean))] })
export function customProblem(f) {
  const { isEnabled, options } = customBody(f)
  if (!isEnabled) return null
  if (options.length > 12) return 'Custom orders: write up to 12 things that can be changed.'
  const long = options.find((o) => o.length > 60)
  return long ? `Custom orders: “${long.slice(0, 30)}…” is too long. Use up to 60 letters, and put a comma after each one.` : null
}

// Custom order requests: an individual customer (B2C) asks for a special product or quantity with a form, not a chat,
// and the seller answers with an offer. An accepted offer goes through the normal checkout.
import { productById } from './catalog'
import { availabilityOf } from './availability'

/** Seller's settings per product. `days` is the usual preparation time. */
export const seedCustomSettings = {
  p31: { on: true, minQty: 20, options: ['Printed name or logo', 'Wedding tags', 'Choose colour', 'Special size'], days: 10 },
  p1: { on: true, minQty: 10, options: ['Choose colour', 'Special size', 'Brand tag'], days: 14 },
}
export const blankCustom = { on: false, minQty: 10, options: [], days: 7 }

export const STATUS = {
  new: 'Waiting for seller',
  question: 'Question from seller',
  offer: 'Awaiting customer acceptance',
  expired: 'Offer expired',
  accepted: 'Waiting for payment',
  ordered: 'Order created',
  rejected: 'Rejected by seller',
  declined: 'Offer rejected',
  cancelled: 'Cancelled',
}
export const REJECT_REASONS = ['Not enough time', 'Quantity is too large', 'Quantity is too small', 'We can’t make this customization', 'Materials are not available', 'Other']
export const today = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Colombo' })
export const inDays = (n) => availabilityOf({ type: 'made-to-order', prepDays: n }, new Date()).ready ?? today()
/** An offer that nobody accepted in time counts as expired. */
export const statusOf = (r) => (r.status === 'offer' && r.offer.validUntil < today() ? 'expired' : r.status)

/** My request is waiting for something I must do. */
export const needsCustomer = (r) => r.mine && ['question', 'offer', 'accepted'].includes(r.status)

export const offerSubtotal = (o) => o.qty * o.unitPrice
export const offerTotal = (o) => offerSubtotal(o) + o.delivery.fee

/** The accepted offer in the same shape as a cart, so checkout and order creation need no special case. */
export function offerSummary(r) {
  const { offer: o } = r
  const subtotal = offerSubtotal(o)
  const item = { key: r.id, productId: r.productId, product: productById(r.productId), qty: o.qty, unitPrice: o.unitPrice, line: subtotal, saved: 0, variant: null }
  return {
    groups: [{ sellerId: r.sellerId, items: [item], subtotal, options: [o.delivery], chosen: o.delivery, delivery: o.delivery.fee, readyBy: inDays(o.days) }],
    subtotal, tierSavings: 0, delivery: o.delivery.fee, discount: 0, total: offerTotal(o), count: o.qty, blocked: [], unavailable: [],
  }
}

export const seedRequests = [
  {
    id: 'CO-002', productId: 'p1', sellerId: 's1', mine: false, customer: 'Ruwani F.', town: 'Kegalle', district: 'Kegalle', qty: 40, options: ['Choose colour'], needBy: '2027-01-25', files: ['sample-colour.jpg'],
    requirements: 'Medium baskets in dark brown for return gifts at an alms-giving.', status: 'new', offer: null, created: '2026-12-23T16:20:00',
    history: [{ at: '2026-12-23T16:20:00', by: 'customer', text: 'Request sent for 40 units' }],
  },
  {
    id: 'CO-001', productId: 'p31', sellerId: 's1', mine: true, customer: 'Ishara Dissanayake', town: 'Colombo 07', district: 'Colombo', addressId: 'a1', qty: 100, options: ['Wedding tags'], needBy: '2027-01-15', files: [],
    requirements: 'Handmade bags with customized wedding tags.', status: 'offer', created: '2026-12-22T10:05:00',
    offer: { title: 'Customized wedding bags', qty: 100, unitPrice: 750, customization: 'Personalized wedding tags', days: 10, delivery: { key: 'courier:c1', method: 'courier', partnerId: 'c1', label: 'Island Express Couriers', fee: 1000, eta: '2–3 days' }, validUntil: '2026-12-31', note: 'Please send the names for the tags within 2 days of ordering.' },
    history: [{ at: '2026-12-22T10:05:00', by: 'customer', text: 'Request sent for 100 units' }, { at: '2026-12-22T15:40:00', by: 'seller', text: 'Offer sent: 100 units at Rs. 750 each' }],
  },
]

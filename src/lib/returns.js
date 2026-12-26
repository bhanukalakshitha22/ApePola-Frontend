// Words for returns, as the backend sends them.
import { look, REFUND, refundWorkLook } from './order'

export const REASONS = { damaged: 'It is damaged', wrong: 'It is the wrong product', missing: 'It is missing from the parcel', quality: 'The quality is bad' }
/** The backend has the same rule, and its answer counts. */
export const needsPhoto = (reason, isFresh) => isFresh || reason === 'damaged' || reason === 'quality'

const closed = { refund: ['Money back', 'good'], replace: ['Replaced', 'good'], refused: ['Not accepted', 'bad'], withdrawn: ['Cancelled', 'new'] }
/** What happens now, in words for the customer, the seller or staff. */
export function returnLook(r, who) {
  const mine = (me, text, other) => (who === me ? [text, 'wait'] : [other, 'new'])
  const now = r.closedAt ? closed[r.outcome]
    : r.waitingFor === 'support' ? (who === 'staff' ? ['Needs a decision', 'wait'] : ['ApePola decides', 'go'])
      : r.needsAgreement ? mine('customer', 'Please answer the offer', 'Customer looks at the offer')
        : r.replacementSentAt ? mine('customer', 'New product sent', 'New product sent')
          : r.waitingFor === 'customer' ? mine('customer', 'Give it back to the shop', 'Product comes back')
            : r.status === 'requested' ? mine('seller', 'Please answer', 'Waiting for the shop')
              : mine('seller', 'Send a new product', 'New product is coming')
  return look({ now })('now')
}
/** Finance tries again when a payment back fails, so for the customer and the shop it is still on its way. */
export function moneyLook(status, who) {
  const now = status === 'failed' && who !== 'staff' ? 'processing' : status
  return who === 'customer' ? look(REFUND)(now) : refundWorkLook(now)
}

const BY = { customer: 'The customer', seller: 'The shop', staff: 'ApePola', system: 'ApePola' }
export const byName = (h, who) => (h.by === who && who !== 'staff' ? 'You' : BY[h.by]) // a colleague may have done it
const STEPS = {
  asked: 'asked for a return', refund_offered: 'offered a part of the money', refund_approved: 'agreed to give money back', replace: 'agreed to a new product', agreed: 'accepted the offer', offer_refused: 'did not accept the offer',
  support_asked: 'asked ApePola for help', refused: 'did not accept the return', refused_courier: 'said that the courier caused it', refused_customer: 'said that the customer caused it', received: 'got the product back', received_sellable: 'got the product back',
  replacement_sent: 'sent the new product', replacement_received: 'got the new product', withdrawn: 'cancelled the return', refunded: 'started the refund',
}
export function stepText(h, who) {
  if (h.step === 'no_answer') return 'The shop did not answer in 2 days, so ApePola decides.'
  if (h.step === 'quiet') return 'Nothing happened for 14 days, so ApePola looks at it.'
  if (h.by === 'system' && h.step === 'replacement_received') return 'Closed, because the customer reported no problem with the new product.'
  return `${byName(h, who)} ${STEPS[h.step] ?? h.step}.`
}
export const FAULTS = { seller: 'The shop', courier: 'The courier', customer: 'The customer' }

const CLAIM = { open: ['To claim', 'wait'], received: ['Money received', 'good'], given_up: ['Given up', 'bad'] }
export const claimLook = look(CLAIM)
export const CLAIM_TABS = Object.entries(CLAIM).map(([key, [label]]) => [key, label])

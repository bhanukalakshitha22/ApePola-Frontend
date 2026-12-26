// Words and steps for orders, as the backend sends them.
const TONES = { wait: 'bg-sun-100 text-sun-600', new: 'bg-sky-50 text-sky-700', go: 'bg-violet-50 text-violet-700', good: 'bg-brand-50 text-brand-700', bad: 'bg-rose-50 text-rose-600' }
const STATUS = {
  awaiting_payment: ['Waiting for payment', 'wait'], placed: ['Waiting for the shop', 'new'], preparing: ['Preparing', 'new'], ready_for_pickup: ['Ready to pick up', 'go'], out_for_delivery: ['On the way', 'go'],
  delivery_failed: ['Delivery failed', 'bad'], delivered: ['Delivered', 'good'], completed: ['Completed', 'good'], cancelled: ['Cancelled', 'bad'],
}
const PAYMENT = { waiting: ['Not paid yet', 'wait'], checking: ['Checking your slip', 'new'], paid: ['Paid', 'good'], cancelled: ['Cancelled', 'bad'] }
export const REFUND = { account_needed: ['Needs your bank account', 'wait'], requested: ['Waiting for our finance team', 'new'], processing: ['On its way', 'new'], paid: ['Paid back', 'good'] }
export const look = (list) => (status) => { const [label, tone] = list[status] ?? [status, 'new']; return { label, tone: TONES[tone] } }
export const paymentLook = look(PAYMENT)
export const refundLook = look(REFUND)
// The same refunds, in words for finance.
const REFUND_WORK = { requested: ['To do', 'wait'], processing: ['Started', 'new'], failed: ['Problem', 'bad'], account_needed: ['Waiting for the customer', 'wait'], paid: ['Paid back', 'good'] }
export const refundWorkLook = look(REFUND_WORK)
export const REFUND_TABS = Object.entries(REFUND_WORK).map(([key, [label]]) => [key, label])
const REFUND_REASONS = { NO_ANSWER: 'The shop did not answer within 24 hours', BY_CUSTOMER: 'The customer cancelled', LATE: 'The money came after the order was cancelled', TWICE: 'The customer paid twice' }
export const refundReason = (reason) => REFUND_REASONS[reason] ?? reason
const SLIP = { waiting: ['To check', 'wait'], approved: ['Approved', 'good'], rejected: ['Rejected', 'bad'] }
export const slipLook = look(SLIP)
export const SLIP_TABS = Object.entries(SLIP).map(([key, [label]]) => [key, label])
const picksUp = (p) => p.delivery.method === 'pickup'
export const parcelLook = (p) => ({ ...look(STATUS)(p.status), ...(p.status === 'delivered' && picksUp(p) && { label: 'Picked up' }) })

export const METHODS = { card: 'Card', lankaqr: 'LankaQR', bank: 'Bank transfer' }
const REASONS = { NOT_PAID: 'The payment did not arrive in time.', NO_ANSWER: 'The shop did not answer within 24 hours.', BY_CUSTOMER: 'You cancelled it.' }
export const reasonText = (reason) => REASONS[reason] ?? reason

// ---- the same parcels, in words for the shop ----
export const SALE_TABS = [['placed', 'New'], ['preparing', 'Preparing'], ['ready_for_pickup', 'Ready to pick up'], ['out_for_delivery', 'On the way'], ['delivery_failed', 'Delivery failed'], ['delivered', 'Delivered'], ['completed', 'Completed'], ['cancelled', 'Cancelled']]
export const saleLook = (p) => ({ ...parcelLook(p), ...(p.status === 'placed' && { label: 'New order' }) })
export const saleDelivery = (d) => (d.method === 'pickup' ? 'The customer picks it up' : d.method === 'own' ? 'You deliver it' : `Courier: ${d.courier ?? ''}`)
const SALE_REASONS = { NO_ANSWER: 'You did not answer within 24 hours.', BY_CUSTOMER: 'The customer cancelled it.' }
export const saleReason = (reason) => SALE_REASONS[reason] ?? reasonText(reason)
const FIVE_DAYS = 5 * 24 * 3_600_000
/** After accepting (DEL-08). The backend has the same rule, and its answer counts. */
export function canSellerCancel(p) {
  if (p.status === 'preparing') return true
  if (p.status === 'ready_for_pickup') return !!p.cancelRequest || Date.now() - new Date(p.history.findLast((h) => h.status === 'ready_for_pickup').at) >= FIVE_DAYS
  return p.status === 'delivery_failed' && (!!p.cancelRequest || p.delivery.failedAttempts >= 2)
}

/** The way of a parcel to the customer, and how far it is. */
export function stepsOf(p) {
  const steps = picksUp(p) ? [['placed', 'Paid'], ['preparing', 'Preparing'], ['ready_for_pickup', 'Ready to pick up'], ['delivered', 'Picked up']] : [['placed', 'Paid'], ['preparing', 'Preparing'], ['out_for_delivery', 'On the way'], ['delivered', 'Delivered']]
  const now = { completed: 'delivered', delivery_failed: 'out_for_delivery' }[p.status] ?? p.status
  return { labels: steps.map((s) => s[1]), at: steps.findIndex((s) => s[0] === now) }
}
export const isDone = (p) => ['delivered', 'completed'].includes(p.status)
export const deliveryName = (d) => (picksUp({ delivery: d }) ? `Pick up yourself${d.pickup ? ` · ${d.pickup.name}` : ''}` : d.method === 'own' ? 'Delivered by the shop' : d.courier ?? 'Courier')

// Words for the money of the shops, as the backend sends it.
import { look } from './order'

export const payoutLook = look({ requested: ['We got your request', 'wait'], processing: ['On its way', 'new'], paid: ['Paid', 'good'], rejected: ['Not paid', 'bad'] })
export const accountLook = look({ pending: ['We are checking it', 'wait'], approved: ['In use', 'good'], rejected: ['Not accepted', 'bad'] })
const LINES = {
  sale: 'Products sold', delivery: 'Delivery money', commission: 'ApePola commission', fee: 'Payment company fee', payout: 'Payout to your bank', payout_returned: 'Payout came back',
  refund: 'Money back to the customer', refund_delivery: 'Delivery money back to the customer', refund_commission: 'Commission back to you', correction: 'Correction',
}
export const lineName = (type) => LINES[type] ?? type

// The same payouts, in words for finance.
const WORK = { requested: ['To do', 'wait'], processing: ['Started', 'new'], paid: ['Paid', 'good'], rejected: ['Rejected', 'bad'] }
export const payoutWorkLook = look(WORK)
export const PAYOUT_TABS = [...Object.entries(WORK).map(([key, [label]]) => [key, label]), ['accounts', 'Bank accounts to check']]

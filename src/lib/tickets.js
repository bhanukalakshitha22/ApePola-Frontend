// Words for support tickets, as the backend sends them.
import { look } from './order'

export const TYPES = { payment: 'Payment', delivery: 'Delivery', return: 'Return or refund', product: 'A product', account: 'My account', other: 'Something else' }
/** While one of these is open about a parcel, the seller's money waits (SUP-03). */
export const holdsMoney = (t) => ['payment', 'delivery', 'return'].includes(t.type) && !!t.parcel && t.from?.as === 'customer' && t.status !== 'resolved'

export const ticketLook = (t) => look({ resolved: ['Solved', 'good'], support: ['ApePola answered', 'wait'], me: ['Waiting for ApePola', 'new'] })(t.status === 'resolved' ? 'resolved' : t.lastFrom)
export const staffLook = (t) => look({ open: ['New', 'wait'], in_progress: ['In progress', 'new'], escalated: ['Escalated', 'bad'], resolved: ['Solved', 'good'] })(t.status)
export const PRIORITIES = { high: 'High', normal: 'Normal', low: 'Low' }
export const TICKET_TABS = [['answer', 'To answer'], ['waiting', 'Waiting for them'], ['escalated', 'Escalated'], ['resolved', 'Solved']]

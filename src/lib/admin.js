// Words for the administration pages.
import { rs } from '@/lib/product'

export const ROLES = {
  admin: ['Administrator', 'Shops, products, reviews, people, rates and the website. Not payments, refunds and payouts.'],
  finance: ['Finance', 'Bank slips, refunds, payouts, and the bank accounts of shops.'],
  support: ['Support', 'Tickets, and returns that need a decision.'],
}

/** What was done, by the names that the backend saves (ADM-03). */
const ACTIONS = {
  'user.suspend': 'Suspended a person', 'user.reactivate': 'Let a person log in again',
  'application.under_review': 'Started to check a shop', 'application.more_info': 'Asked a shop for more', 'application.approved': 'Approved a shop', 'application.rejected': 'Rejected a shop',
  'application.help': 'Filled in an application for someone', 'application.ask_owner': 'Asked an owner to confirm',
  'document.open.nic': 'Opened an NIC', 'document.open.br': 'Opened a BR certificate', 'document.open.bank_proof': 'Opened a bank proof',
  'document.approve.nic': 'Accepted an NIC', 'document.approve.br': 'Accepted a BR certificate', 'document.approve.bank_proof': 'Accepted a bank proof',
  'document.reject.nic': 'Refused an NIC', 'document.reject.br': 'Refused a BR certificate', 'document.reject.bank_proof': 'Refused a bank proof',
  'seller.identity.change': 'Changed the owner, NIC or BR', 'bank_account.change': 'Sent a new bank account', 'bank_account.approve': 'Accepted a bank account', 'bank_account.reject': 'Refused a bank account',
  'product.new.approved': 'Approved a new product', 'product.new.rejected': 'Rejected a new product', 'product.edit.approved': 'Approved a product change', 'product.edit.rejected': 'Rejected a product change', 'product.take_down': 'Took a product down',
  'commission.change': 'Changed the commission', 'commission.special': 'Gave a shop its own commission', 'commission.special_end': 'Ended a shop’s own commission', 'plan.price': 'Changed the Business plan price',
  'category.add': 'Added a category', 'category.change': 'Changed a category', 'town.add': 'Added a town', 'town.change': 'Renamed a town', 'courier.add': 'Added a courier', 'courier.change': 'Changed a courier',
  'promo_code.add': 'Added a promo code', 'promo_code.change': 'Changed a promo code', 'banner.add': 'Added a banner', 'banner.change': 'Changed a banner', 'banner.remove': 'Removed a banner', 'featured.change': 'Changed the featured products', 'page.publish': 'Published a policy text',
  'slip.approve': 'Approved a bank slip', 'slip.reject': 'Rejected a bank slip', 'payment.fee': 'Saved the fee of a payment', 'report.commissions': 'Downloaded the commission list',
  'review.keep': 'Kept a review', 'review.hide': 'Hid a review', 'review.show': 'Showed a review again', 'ticket.handle': 'Handled a ticket',
  'conversation.read': 'Read a reported B2B chat', 'conversation.file': 'Opened a file of a B2B chat',
}
const PARTS = { refund: 'Refund', payout: 'Payout', return: 'Return', courier_claim: 'Courier claim', business_report: 'Business report', application: 'Shop application', product: 'Product' }
export function actionText(action) {
  const [part, step, role] = action.split('.')
  if (part === 'role') return `${step === 'give' ? 'Gave' : 'Took away'} the ${ROLES[role]?.[0].toLowerCase() ?? role} role`
  return ACTIONS[action] ?? `${PARTS[part] ?? part.replaceAll('_', ' ')}: ${action.split('.').slice(1).join(' ').replace(/[_-]/g, ' ')}`
}
const FIELDS = { nameEn: 'English name', nameSi: 'Sinhala name', nameTa: 'Tamil name', isRestricted: 'Not allowed', needsFoodDetails: 'Food details', isFresh: 'Fresh food', position: 'Place' }
/** The note of one line. Some notes are written for computers, so they get words here. */
export function noteText({ action, reason }) {
  if (reason && action === 'plan.price') return `${rs(reason)} a month`
  if (reason && action === 'payment.fee') return rs(reason)
  if (reason && action === 'category.change') {
    try { return Object.entries(JSON.parse(reason)).map(([k, v]) => `${FIELDS[k] ?? k}: ${v === true ? 'yes' : v === false ? 'no' : v}`).join(' · ') } catch { /* show it as it is */ }
  }
  if (reason && action === 'ticket.handle') return reason.replace(/[0-9a-f-]{36}/, '· given to a colleague').replaceAll('_', ' ')
  return reason
}
export const AUDIT_TYPES = [['', 'Everything'], ['user', 'People and roles'], ['business', 'Shops and documents'], ['product', 'Products'], ['payment', 'Payments and bank slips'], ['refund', 'Refunds'], ['payout', 'Payouts'], ['return', 'Returns'], ['courier_claim', 'Courier claims'], ['ticket', 'Tickets'], ['customer_review', 'Customer reviews'], ['business_review', 'Business reviews'], ['commission_rate', 'Commission'], ['plan', 'Subscription price'], ['category', 'Categories'], ['town', 'Towns'], ['courier', 'Couriers'], ['promo_code', 'Promo codes'], ['banner', 'Banners'], ['home_page', 'Featured products'], ['policy_page', 'Terms and policies'], ['report', 'Downloads']]

// ---- days. The backend wants a moment, and a person means the whole day in Sri Lanka ----
export const startOf = (day) => (day ? `${day}T00:00:00+05:30` : null)
export const endOf = (day) => (day ? `${day}T23:59:59+05:30` : null)
export const dayOf = (moment) => (moment ? new Date(moment).toLocaleDateString('en-CA', { timeZone: 'Asia/Colombo' }) : '')

// ---- things with a first and a last day ----
const LOOKS = { on: ['On', 'bg-brand-50 text-brand-700'], off: ['Off', 'bg-slate-100 text-slate-600'], later: ['Starts later', 'bg-sky-50 text-sky-700'], ended: ['Ended', 'bg-slate-100 text-slate-600'], used: ['Used up', 'bg-sun-100 text-sun-600'] }
export function timeLook({ isActive, startsAt, endsAt, used, usageLimit }, now = Date.now()) {
  const state = endsAt && new Date(endsAt) <= now ? 'ended' : !isActive ? 'off' : new Date(startsAt) > now ? 'later' : usageLimit != null && used >= usageLimit ? 'used' : 'on'
  return { state, label: LOOKS[state][0], tone: LOOKS[state][1] }
}

export const PROMO_TYPES = [['percent', 'A percentage off'], ['fixed', 'An amount off'], ['free_delivery', 'Free delivery']]
export const promoText = (p) => (p.type === 'percent' ? `${Number(p.value)}% off the products` : p.type === 'fixed' ? `${rs(p.value)} off the products` : 'Free delivery')

/** "Wooden Toys & Games" → "wooden-toys-games" */
export const slugOf = (name) => name.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60).replace(/-+$/, '')

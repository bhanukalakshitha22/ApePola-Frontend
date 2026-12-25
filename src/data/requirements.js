// Buying requirements: a business says what it needs, and suppliers who can supply it are notified.
import { locations, productsBySeller } from './catalog'
import { deliveryOptions } from './delivery'
import { businessById, offerName, offerUnit } from './b2b'

export const UNITS = ['piece', 'set', 'kg', 'g', 'litre', 'metre', 'pack', 'box', 'dozen', 'bundle']
export const DISTRICTS = Object.values(locations).flatMap((d) => Object.keys(d)).sort()
/** How often it is needed → [words after the quantity, deliveries in a month]. */
export const FREQUENCY = { 'One time': ['', 1], Daily: ['per day', 30], Weekly: ['per week', 4], Monthly: ['per month', 1] }

const PLURAL = { box: 'boxes', kg: 'kg', g: 'g', dozen: 'dozen' }
const amount = (n, unit) => `${n.toLocaleString()} ${n === 1 ? unit : PLURAL[unit] ?? `${unit}s`}`
export const quantityText = (r) => `${amount(r.qty, r.unit)} ${FREQUENCY[r.frequency][0]}`.trim()
export const monthlyNeed = (r) => r.qty * FREQUENCY[r.frequency][1]
export const headline = (r) => `${businessById(r.buyer)?.type ?? 'Business'} looking for a supplier: ${r.product}`
export const isOpen = (r) => r.status === 'open' && r.closes >= new Date().toISOString().slice(0, 10)

export const seedRequirements = [
  { id: 'BR-1007', buyer: 'b3', product: 'Reed baskets', category: 'handicrafts', qty: 60, unit: 'piece', frequency: 'Monthly', district: 'Ratnapura', details: 'Small baskets for fruit and towels in guest rooms. Natural colour.', closes: '2027-01-20', status: 'open', created: '2026-12-23T04:30:00' },
  { id: 'BR-1006', buyer: 'b1', product: 'Carved wooden masks', category: 'handicrafts', qty: 150, unit: 'piece', frequency: 'One time', district: 'Colombo', details: 'For a gift shop order in the Maldives.', closes: '2027-01-15', status: 'open', created: '2026-12-22T09:00:00' },
  { id: 'BR-1005', buyer: 'b3', product: 'Fresh carrots', category: 'vegetables', qty: 80, unit: 'kg', frequency: 'Weekly', district: 'Ratnapura', details: '', closes: '2027-01-10', status: 'open', created: '2026-12-21T09:00:00' },
]

// ---------- Matching ----------
const IGNORE = new Set(['fresh', 'organic', 'quality', 'grade', 'large', 'small', 'local'])
const singular = (w) => w.replace(/ies$/, 'y').replace(/(o|x|ch|sh|ss)es$/, '$1').replace(/([^s])s$/, '$1')
const words = (text) => text.toLowerCase().split(/[^\p{L}\p{M}]+/u).filter((w) => w.length > 2 && !IGNORE.has(w)).map(singular)

/** "Fresh tomatoes for salad" is about "tomato": the last word before a comma, bracket, "for" or "with". */
const sameProduct = (wanted, name) => {
  const main = words(wanted.split(/[,(]|\s(?:for|with)\s/i)[0]).at(-1)
  return !!main && words(name).includes(main)
}

/**
 * Can this supplier meet the requirement? Returns null when the category or the location doesn't fit.
 * strong = also sells the product and has enough capacity (when known). Only strong matches are notified.
 */
export function matchSupplier(r, biz, { offers, config }) {
  if (biz.id === r.buyer || !biz.categories.includes(r.category)) return null
  const delivery = deliveryOptions(config, biz.district, r.district).find((o) => o.method !== 'pickup')
  if (!delivery && (!config || biz.district !== r.district)) return null

  const offer = offers.find((o) => sameProduct(r.product, offerName(o) ?? ''))
  const product = productsBySeller(biz.id).find((p) => p.category === r.category && sameProduct(r.product, `${p.name} ${p.i18n?.si?.name ?? ''} ${p.i18n?.ta?.name ?? ''}`))
  const capacity = offer && offerUnit(offer) === r.unit ? offer.capacity : null
  const enough = capacity == null || capacity >= monthlyNeed(r)
  return {
    strong: !!(offer || product) && enough,
    productId: offer?.productId ?? product?.id ?? null,
    checks: [
      [true, 'Matches your product category'],
      [!!(offer || product), offer || product ? `You sell ${offer ? offerName(offer) : product.name}` : 'We did not find this product in your shop'],
      [true, !delivery ? `You are in ${r.district}` : delivery.method === 'seller' ? `You deliver to ${r.district}` : `Your courier delivers to ${r.district}`],
      ...(capacity == null ? [] : [[enough, `Your monthly capacity is ${amount(capacity, r.unit)}. They need ${monthlyNeed(r).toLocaleString()}.`]]),
    ],
  }
}

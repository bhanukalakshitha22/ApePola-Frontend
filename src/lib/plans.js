// The two plans, for the public "sell" page and the seller's own page. The price comes from the backend when it is known.
import { rs } from './product'

export const RATES = { limit: 5000, rate: 8, highRate: 5 }
const PLANS = [
  { id: 'standard', name: 'Standard', listings: 10, b2b: false, note: 'No subscription fee',
    features: ['Unlimited selling period', 'Digital storefront', 'Product management', 'Inventory management', 'Retail selling', 'Bulk selling', 'Quantity-based pricing', 'Online and manual payments', 'Order management', 'Delivery management', 'Sales reporting'],
    excluded: ['Direct B2B chat', 'Business networking', 'New business opportunity alerts'] },
  { id: 'business', name: 'Business', listings: 15, b2b: true, b2bRate: 0, note: 'per month',
    features: ['Everything in Standard', 'Business discovery', 'Direct B2B chat', 'Wholesale business inquiries', 'Business networking', 'New business opportunity alerts', 'Price and quantity negotiations', 'Product specification sharing', 'Quotation sharing', 'Supplier relationships', 'Commission-free B2B transactions'],
    excluded: [] },
]
/** `known` is the answer of the backend: [{ name, monthlyPrice, productLimit }]. Without it, the prices of the requirements (D16). */
export const plansWith = (known) => PLANS.map((p) => {
  const now = known?.find((x) => x.name === p.id)
  const price = Number(now?.monthlyPrice ?? (p.b2b ? 2000 : 0))
  return { ...p, listings: now?.productLimit ?? p.listings, headline: price ? rs(price) : 'Free', fee: price ? `${rs(price)} per month` : 'Free' }
})
/** Rows of the comparison table: [label, value for a plan]. true = included, false = not included. */
export const planComparison = [
  ['Registration fee', () => 'Free'],
  ['Subscription fee', (p) => p.fee],
  ['Active product listings', (p) => p.listings],
  [`B2C commission — up to ${rs(RATES.limit)} per order`, () => `${RATES.rate}%`],
  [`B2C commission — exceeding ${rs(RATES.limit)} per order`, () => `${RATES.highRate}%`],
  ['Payment company fee — card and LankaQR orders', () => 'Paid by seller'],
  ['B2B sales commission', (p) => (p.b2b ? `${p.b2bRate}%` : 'N/A')],
  ...['Digital storefront', 'Product management', 'Inventory management', 'Retail selling', 'B2C bulk selling', 'Quantity-based pricing', 'Online and manual payments', 'Order management', 'Sales reporting'].map((label) => [label, () => true]),
  ...['Business networking', 'Direct B2B chat', 'B2B wholesale inquiries', 'Quotation sharing', 'Direct supplier relationships', 'New business opportunity alerts'].map((label) => [label, (p) => p.b2b]),
]

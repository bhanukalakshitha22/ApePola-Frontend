// ------------------------------------------------------------------
// FR-17 — Business-to-Business communication & wholesale (dummy data)
// Only businesses with an ACTIVE Business subscription can use B2B chat.
// Business names below that are not marketplace sellers are fictional.
// ------------------------------------------------------------------
import { sellers, sellerById, productById } from './catalog'

export const ME = 's1' // the logged-in entrepreneur (Village Craft House)

/** Sellers pay the payment company's fee (D9). The real rate is not known yet, so no amount is shown. */
export const PAYMENT_FEE_NOTE = 'Before the payment company’s fee, which you pay on card and LankaQR orders.'

/** Retail (B2C) commission, the same on every plan. The rate depends on the product value of the order. */
export const B2C = { limit: 5000, rate: 8, highRate: 5 }
export const b2cRate = (value) => (Math.abs(value) > B2C.limit ? B2C.highRate : B2C.rate)
export const b2cCommission = (value) => (value * b2cRate(value)) / 100

/** Business plan price in rupees (D16). */
export const BUSINESS_PRICE = 2000
const businessPrice = `Rs. ${BUSINESS_PRICE.toLocaleString('en-US')}`

export const plans = [
  {
    id: 'standard', name: 'Standard', headline: 'Free', note: 'No subscription fee', fee: 'Free', listings: 10, b2b: false,
    features: ['Unlimited selling period', 'Digital storefront', 'Product management', 'Inventory management', 'Retail selling', 'Bulk selling', 'Quantity-based pricing', 'Online and manual payments', 'Order management', 'Delivery management', 'Sales reporting'],
    excluded: ['Direct B2B chat', 'Business networking', 'New business opportunity alerts'],
  },
  {
    id: 'business', name: 'Business', headline: businessPrice, note: 'per month', fee: `${businessPrice} per month`, listings: 15, b2b: true, b2bRate: 0,
    features: ['Everything in Standard', 'Business discovery', 'Direct B2B chat', 'Wholesale business inquiries', 'Business networking', 'New business opportunity alerts', 'Price and quantity negotiations', 'Product specification sharing', 'Quotation sharing', 'Supplier relationships', 'Commission-free B2B transactions'],
    excluded: [],
  },
]
export const planById = (id) => plans.find((p) => p.id === id)

/** Rows of the comparison table: [label, value for a plan]. true = included, false = not included. */
export const planComparison = [
  ['Registration fee', () => 'Free'],
  ['Subscription fee', (p) => p.fee],
  ['Active product listings', (p) => p.listings],
  ['B2C commission — up to Rs. 5,000 per order', () => `${B2C.rate}%`],
  ['B2C commission — exceeding Rs. 5,000 per order', () => `${B2C.highRate}%`],
  ['Payment company fee — card and LankaQR orders', () => 'Paid by seller'],
  ['B2B sales commission', (p) => (p.b2b ? `${p.b2bRate}%` : 'N/A')],
  ...['Digital storefront', 'Product management', 'Inventory management', 'Retail selling', 'B2C bulk selling', 'Quantity-based pricing', 'Online and manual payments', 'Order management', 'Sales reporting'].map((label) => [label, () => true]),
  ...['Business networking', 'Direct B2B chat', 'B2B wholesale inquiries', 'Quotation sharing', 'Direct supplier relationships', 'New business opportunity alerts'].map((label) => [label, (p) => p.b2b]),
]

// Buyer-side businesses that are Business subscribers but don't sell to the public (fictional)
const extraBusinesses = [
  { id: 'b1', name: 'Lanka Souvenir Exports', slug: 'lanka-souvenir-exports', emoji: '🎁', type: 'Exporter', district: 'Colombo', town: 'Wattala', categories: ['handicrafts', 'home'], description: 'Exports Sri Lankan handmade gifts and homeware to retailers in the Maldives, UAE and Europe.', rating: 4.7, responseTime: '~3 hrs' },
  { id: 'b2', name: 'Green Basket Supermarkets', slug: 'green-basket-supermarkets', emoji: '🛒', type: 'Retail chain', district: 'Gampaha', town: 'Negombo', categories: ['vegetables', 'food', 'home'], description: 'A chain of 14 neighbourhood supermarkets with a "Local makers" aisle in every store.', rating: 4.5, responseTime: '~1 day' },
  { id: 'b3', name: 'Gem City Hotel', slug: 'gem-city-hotel', emoji: '🏨', type: 'Hotel', district: 'Ratnapura', town: 'Ratnapura', categories: ['vegetables', 'home', 'dairy'], description: 'A 60-room city hotel buying local produce, curd and handmade decor for rooms and restaurant.', rating: 4.6, responseTime: '~2 hrs' },
  { id: 'b4', name: 'Serendib Spa Resorts', slug: 'serendib-spa-resorts', emoji: '🌴', type: 'Resort group', district: 'Galle', town: 'Unawatuna', categories: ['wellness'], description: 'Boutique resorts on the south coast.', rating: 4.4, responseTime: '~1 day' },
]

// Subscription per business (s* = marketplace sellers, b* = buyer businesses)
export const subscriptions = {
  s1: { plan: 'business', status: 'active', since: '2026-06-28', expires: '2026-12-28' },
  s2: { plan: 'business', status: 'active', since: '2026-04-10', expires: '2027-01-10' },
  s3: { plan: 'standard', status: 'active', since: '2026-05-01', expires: null },
  s4: { plan: 'business', status: 'active', since: '2026-02-15', expires: '2027-01-15' },
  s5: { plan: 'business', status: 'active', since: '2026-08-01', expires: '2027-01-01' },
  s6: { plan: 'standard', status: 'active', since: '2026-12-20', expires: null },
  s7: { plan: 'business', status: 'active', since: '2026-03-20', expires: '2027-01-20' },
  s8: { plan: 'standard', status: 'active', since: '2026-07-01', expires: null },
  s9: { plan: 'business', status: 'expired', since: '2025-12-10', expires: '2026-12-10' },
  s10: { plan: 'business', status: 'active', since: '2026-09-01', expires: '2027-01-01' },
  b1: { plan: 'business', status: 'active', since: '2026-01-05', expires: '2027-01-05' },
  b2: { plan: 'business', status: 'active', since: '2026-05-18', expires: '2027-01-18' },
  b3: { plan: 'business', status: 'active', since: '2026-10-01', expires: '2027-01-01' },
  b4: { plan: 'standard', status: 'active', since: '2026-06-01', expires: null },
}

// Wholesale offerings: minimum order quantity, price tiers, lead time, monthly capacity
const offer = (productId, moq, tiers, leadDays, capacity, customisation, name, unit) => ({ productId, moq, tiers, leadDays, capacity, customisation, ...(name && { name, unit }) })
export const wholesaleOffers = {
  s1: [
    offer('p1', 50, [[50, 1150], [200, 1050], [500, 950]], 14, 800, 'Custom sizes, brand tags, dyed patterns'),
    offer('p2', 20, [[20, 1900], [100, 1750]], 21, 150, 'Colour and set size'),
    offer('p3', 50, [[50, 780], [300, 690]], 10, 600, 'Logo branding'),
  ],
  s2: [offer('p4', 25, [[25, 330], [100, 290]], 2, 2000, 'Graded / ungraded'), offer('p5', 20, [[20, 300], [80, 270]], 2, 400, 'Custom box mix'), offer(null, 25, [[25, 260], [100, 230]], 2, 1500, 'Graded by size', 'Fresh Tomatoes', 'kg')],
  s4: [offer('p10', 20, [[20, 3900], [100, 3500]], 21, 200, 'Custom colours and prints')],
  s5: [offer('p13', 50, [[50, 720], [250, 640]], 5, 1500, 'Private-label packs'), offer('p14', 50, [[50, 560], [250, 500]], 5, 1200, 'Bulk sacks or retail packs')],
  s7: [offer('p17', 30, [[30, 650], [150, 580]], 10, 500, 'Sizes'), offer(null, 500, [[500, 85], [2000, 70]], 7, 10000, '6 / 8 / 10 mm, any length', 'Coir rope (per metre)', 'metre')],
  s10: [offer('p25', 50, [[50, 95], [200, 85]], 1, 3000, 'Daily standing orders'), offer('p29', 10, [[10, 1100], [40, 1000]], 1, 200, 'Custom vegetable mix')],
}

export const offerName = (o) => (o.productId ? productById(o.productId)?.name : o.name)
export const offerUnit = (o) => (o.productId ? productById(o.productId)?.unit : o.unit)
export const tierPrice = (o, qty) => [...o.tiers].reverse().find(([min]) => qty >= min)?.[1] ?? o.tiers[0][1]

/** All businesses on the platform (sellers + buyer businesses), with subscription. */
export const businesses = [
  ...sellers.map((s) => ({ id: s.id, name: s.name, slug: s.slug, emoji: s.emoji, type: s.type, district: s.district, town: s.town, categories: s.categories, description: s.story, rating: s.rating, responseTime: s.responseTime, seller: true })),
  ...extraBusinesses,
]
export const businessById = (id) => businesses.find((b) => b.id === id)
export const businessBySlug = (slug) => businesses.find((b) => b.slug === slug)

// ---------- Sample conversations (from Village Craft House's point of view) ----------
const at = (d) => `2026-12-${d}`
const msg = (id, from, time, type, body) => ({ id, from, at: at(time), type, ...body })

export const seedConversations = [
  {
    id: 'c1', with: 'b1', role: 'supplier', subject: '300 reed baskets with custom tags (export)', status: 'Quotation sent', unread: 0, pinned: false,
    messages: [
      msg('m1', 'b1', '15T09:12:00', 'text', { text: 'Hello! We export handmade homeware to the Maldives and UAE. Your reed baskets would suit a new resort order.' }),
      msg('m2', 'b1', '15T09:14:00', 'inquiry', { inquiry: { items: [{ name: 'Handwoven Reed Basket', productId: 'p1', qty: 300, unit: 'piece' }], targetPrice: 1000, customisation: 'Natural colour, small leather tag with resort logo', requiredBy: '2027-01-25', deliveryTo: 'Colombo', notes: 'Export-grade packing, 20 per carton.' } }),
      msg('m3', 's1', '15T11:40:00', 'text', { text: 'Thank you! We can do 300 by late January. Leather tags add a little — sending a quotation now.' }),
      msg('m4', 's1', '15T11:52:00', 'quote', { quote: { id: 'Q-1042', items: [{ name: 'Handwoven Reed Basket (natural)', qty: 300, unitPrice: 1050 }, { name: 'Leather logo tag', qty: 300, unitPrice: 60 }], deliveryFee: 3500, leadTimeDays: 21, deliverySchedule: 'Single delivery to Wattala warehouse', paymentTerms: '50% advance, 50% on delivery', deliveryTerms: 'Supplier delivers', validUntil: '2026-12-29', notes: 'Packed 20 per carton with paper wrapping.', status: 'pending' } }),
      msg('m5', 'b1', '16T08:05:00', 'text', { text: 'Received, sharing with our buyer. Will confirm this week.' }),
    ],
  },
  {
    id: 'c2', with: 'b2', role: 'supplier', subject: 'Rattan storage sets for 14 stores', status: 'Negotiating', unread: 2, pinned: true,
    messages: [
      msg('m1', 'b2', '17T10:00:00', 'product', { productId: 'p2', text: 'Is this set available in bulk?' }),
      msg('m2', 'b2', '17T10:02:00', 'inquiry', { inquiry: { items: [{ name: 'Rattan Storage Basket Set', productId: 'p2', qty: 120, unit: 'set' }], targetPrice: 1600, customisation: 'Two colours: natural and dark brown', requiredBy: '2027-02-10', deliveryTo: 'Gampaha', notes: 'Delivered in two batches if possible.' } }),
      msg('m3', 's1', '17T14:30:00', 'text', { text: 'Yes — 120 sets is fine. Our 100+ price is Rs. 1,750 per set. Two batches works for us.' }),
      msg('m4', 'b2', '19T16:10:00', 'file', { file: { name: 'Local-makers-aisle-planogram.pdf', size: 482000, kind: 'doc' } }),
      msg('m5', 'b2', '19T16:12:00', 'text', { text: 'Could you do Rs. 1,650 if we sign a 6-month supply agreement? Shelf plan attached.' }),
    ],
  },
  {
    id: 'c3', with: 'b3', role: 'supplier', subject: 'Palm leaf trays for restaurant', status: 'Order created', unread: 0, pinned: false,
    messages: [
      msg('m1', 'b3', '08T09:00:00', 'inquiry', { inquiry: { items: [{ name: 'Palm Leaf Serving Tray', productId: 'p3', qty: 80, unit: 'piece' }], targetPrice: 750, customisation: 'Hotel logo burned on the rim', requiredBy: '2026-12-28', deliveryTo: 'Ratnapura', notes: '' } }),
      msg('m2', 's1', '08T13:20:00', 'quote', { quote: { id: 'Q-1031', items: [{ name: 'Palm Leaf Serving Tray with logo', qty: 80, unitPrice: 780 }], deliveryFee: 0, leadTimeDays: 10, deliverySchedule: 'Deliver to hotel kitchen', paymentTerms: '30-day credit', deliveryTerms: 'Supplier delivers', validUntil: '2026-12-15', notes: 'Free delivery within Ratnapura.', status: 'accepted' } }),
      msg('m3', 'b3', '09T08:45:00', 'system', { text: 'Gem City Hotel accepted quotation Q-1031. Wholesale order WO-2007 was created.' }),
      msg('m4', 's1', '18T10:00:00', 'text', { text: 'Trays are finished — we will deliver on 22 Dec morning.' }),
    ],
  },
  {
    id: 'c4', with: 's5', role: 'supplier', subject: 'Small trays for spice hampers', status: 'New inquiry', unread: 1, pinned: false,
    messages: [
      msg('m1', 's5', '20T07:50:00', 'inquiry', { inquiry: { items: [{ name: 'Palm Leaf Serving Tray', productId: 'p3', qty: 200, unit: 'piece' }], targetPrice: 650, customisation: 'Smaller size (20 cm) for gift hampers', requiredBy: '2027-01-15', deliveryTo: 'Matale', notes: 'For our Avurudu spice hamper.' } }),
    ],
  },
  {
    id: 'c5', with: 's7', role: 'buyer', subject: 'Coir rope for basket handles', status: 'Quotation received', unread: 1, pinned: false,
    messages: [
      msg('m1', 's1', '18T09:30:00', 'inquiry', { inquiry: { items: [{ name: 'Coir rope (per metre)', productId: null, qty: 1500, unit: 'metre' }], targetPrice: 75, customisation: '8 mm, tightly twisted', requiredBy: '2027-01-05', deliveryTo: 'Ratnapura', notes: 'Monthly need, ~1,500 m.' } }),
      msg('m2', 's7', '19T15:05:00', 'quote', { quote: { id: 'Q-2088', items: [{ name: 'Coir rope 8 mm', qty: 1500, unitPrice: 78 }], deliveryFee: 1200, leadTimeDays: 7, deliverySchedule: 'By courier to Kuruwita', paymentTerms: '100% advance', deliveryTerms: 'Courier', validUntil: '2026-12-31', notes: 'Can repeat monthly at the same price.', status: 'pending' } }),
    ],
  },
  {
    id: 'c6', with: 's9', role: 'supplier', subject: 'Gift baskets for soap sets', status: 'Closed', unread: 0, pinned: false,
    messages: [
      msg('m1', 's9', '02T10:00:00', 'text', { text: 'Do you make mini baskets (10 cm) for our soap gift sets?' }),
      msg('m2', 's1', '02T12:15:00', 'text', { text: 'We can — minimum 100 pieces at Rs. 420 each.' }),
      msg('m3', 's9', '03T09:00:00', 'text', { text: 'Thanks, we will come back after the season.' }),
    ],
  },
]

export const seedWholesaleOrders = [
  {
    id: 'WO-2007', quoteId: 'Q-1031', conversationId: 'c3', buyer: 'b3', supplier: 's1', created: '2026-12-09T08:45:00',
    items: [{ name: 'Palm Leaf Serving Tray with logo', qty: 80, unitPrice: 780 }], deliveryFee: 0, paymentTerms: '30-day credit', deliveryTerms: 'Supplier delivers',
    deliverySchedule: 'Deliver to hotel kitchen', due: '2026-12-22', status: 'Ready',
  },
  {
    id: 'WO-1988', quoteId: 'Q-0990', conversationId: null, buyer: 'b1', supplier: 's1', created: '2026-11-20T10:00:00',
    items: [{ name: 'Handwoven Reed Basket', qty: 150, unitPrice: 1050 }], deliveryFee: 2500, paymentTerms: '50% advance, 50% on delivery', deliveryTerms: 'Supplier delivers',
    deliverySchedule: 'Wattala warehouse', due: '2026-12-05', status: 'Delivered',
  },
]

export const WO_STEPS = ['Confirmed', 'In production', 'Ready', 'Dispatched', 'Delivered']
export const CONVERSATION_STATUSES = ['New inquiry', 'Negotiating', 'Quotation sent', 'Quotation received', 'Order created', 'Closed']
export const reportReasons = ['Spam or unsolicited promotion', 'Fraud or scam attempt', 'Abusive or offensive language', 'Fake business / impersonation', 'Did not pay or deliver as agreed', 'Other']
export const paymentTermOptions = ['100% advance', '50% advance, 50% on delivery', '30-day credit', 'Pay per batch']
export const deliveryTermOptions = ['Supplier delivers', 'Courier', 'Buyer collects']

export const sampleReports = [
  { id: 'R-31', at: '2026-12-18T12:00:00', reporter: 's4', reported: 'b4', reason: 'Fraud or scam attempt', details: 'Asked us to send goods first and pay by cash later via a third person.', status: 'Open' },
]

export const isEligible = (id, subs = subscriptions) => subs[id]?.plan === 'business' && subs[id]?.status === 'active'
export const sellerOf = (id) => sellerById(id)

// ---------- B2B reviews & ratings ----------
// Only a business that completed (Delivered) a wholesale order with the other can review it — one review per order per side.
// Suppliers are rated by their buyers; buyers can be rated by their suppliers on different criteria.
export const reviewCriteria = {
  supplier: [['quality', 'Product quality'], ['delivery', 'On-time delivery'], ['communication', 'Communication'], ['accuracy', 'Matches the quotation']],
  buyer: [['payment', 'Pays on time'], ['communication', 'Communication'], ['clarity', 'Clear requirements']],
}
const rv = (id, about, by, role, orderId, at, rating, scores, items, text, reply) => ({ id, about, by, role, orderId, at: `2026-${at}`, rating, scores, items, text, reply: reply ?? null, hidden: false })
export const seedReviews = [
  rv('rv1', 's1', 'b1', 'supplier', 'WO-1988', '12-07T10:00:00', 5, { quality: 5, delivery: 5, communication: 5, accuracy: 5 }, '150 × Handwoven Reed Basket', 'Every basket matched the sample and the custom tags were neatly attached. Delivered two days early to our Wattala warehouse. Will order again for the next tourist season.', { text: 'Thank you! It was a pleasure working with your team.', at: '2026-12-07T16:20:00' }),
  rv('rv2', 's1', 'b2', 'supplier', 'WO-1721', '10-14T09:00:00', 4, { quality: 5, delivery: 3, communication: 4, accuracy: 5 }, '60 × Rattan Storage Basket Set', 'Lovely quality and our customers loved them. The second batch came 4 days late, but they kept us updated.'),
  rv('rv3', 's1', 'b3', 'supplier', 'WO-1650', '09-02T11:00:00', 5, { quality: 5, delivery: 5, communication: 5, accuracy: 5 }, '40 × Palm Leaf Serving Tray', 'Beautiful trays for our breakfast buffet. Very responsive to our size changes.'),
  rv('rv4', 's2', 'b2', 'supplier', 'WO-1802', '12-11T08:00:00', 5, { quality: 5, delivery: 5, communication: 4, accuracy: 5 }, '400 kg Fresh Up-country Carrots', 'Fresh, well graded and always on the morning truck. Our most reliable vegetable supplier.'),
  rv('rv5', 's2', 'b3', 'supplier', 'WO-1777', '11-28T08:00:00', 4, { quality: 4, delivery: 5, communication: 4, accuracy: 4 }, '120 kg Organic Leeks', 'Good leeks, a few bunches were smaller than agreed but they gave a credit on the next order.'),
  rv('rv6', 's2', 's10', 'supplier', 'WO-1690', '10-19T08:00:00', 5, { quality: 5, delivery: 5, communication: 5, accuracy: 5 }, '200 kg Fresh Up-country Carrots', 'Helped us fill our veg packs during the rainy season shortage. Fair prices.'),
  rv('rv7', 's4', 'b1', 'supplier', 'WO-1810', '12-01T10:00:00', 5, { quality: 5, delivery: 4, communication: 5, accuracy: 5 }, '80 × Batik sarong', 'Stunning hand-drawn work. Colours stayed bright after washing tests.'),
  rv('rv8', 's5', 'b3', 'supplier', 'WO-1795', '11-20T10:00:00', 4, { quality: 5, delivery: 4, communication: 3, accuracy: 4 }, '25 kg Black pepper', 'Excellent aroma. Replies were slow on weekends.', { text: 'Thanks — we now have someone answering messages on Saturdays.', at: '2026-11-21T09:00:00' }),
  rv('rv9', 's5', 'b2', 'supplier', 'WO-1702', '10-08T10:00:00', 5, { quality: 5, delivery: 5, communication: 5, accuracy: 5 }, '300 × Curry powder 250 g', 'Private-label packs came exactly as designed.'),
  rv('rv10', 's7', 'b1', 'supplier', 'WO-1760', '11-12T10:00:00', 3, { quality: 4, delivery: 2, communication: 3, accuracy: 4 }, '200 × Coir door mat', 'Good mats but the delivery was a week late and we had to chase for updates.'),
  rv('rv11', 's7', 's2', 'supplier', 'WO-1633', '08-30T10:00:00', 5, { quality: 5, delivery: 5, communication: 5, accuracy: 5 }, '500 m Coir rope 8 mm', 'Strong rope, perfect for our trellises.'),
  rv('rv12', 's10', 'b2', 'supplier', 'WO-1815', '12-14T10:00:00', 5, { quality: 5, delivery: 5, communication: 5, accuracy: 5 }, '150 × Mixed veg pack', 'Packs arrive washed and labelled — saves our staff time.'),
  rv('rv13', 'b1', 's1', 'buyer', 'WO-1601', '08-10T10:00:00', 5, { payment: 5, communication: 5, clarity: 5 }, '100 × Handwoven Reed Basket', 'Clear specs, paid the balance the same day as delivery.'),
  rv('rv14', 'b2', 's2', 'buyer', 'WO-1802', '12-12T10:00:00', 5, { payment: 5, communication: 5, clarity: 4 }, '400 kg carrots', 'Pays on time, every time.'),
  rv('rv15', 'b3', 's5', 'buyer', 'WO-1795', '11-21T10:00:00', 4, { payment: 4, communication: 4, clarity: 5 }, '25 kg Black pepper', 'Good buyer, payment came 3 days after the credit period.'),
]
export const ratingSummary = (list) => {
  const count = list.length
  const avg = count ? list.reduce((a, r) => a + r.rating, 0) / count : 0
  const dist = [5, 4, 3, 2, 1].map((n) => [n, list.filter((r) => r.rating === n).length])
  const crit = {}
  list.forEach((r) => Object.entries(r.scores ?? {}).forEach(([k, v]) => { crit[k] = crit[k] ?? []; crit[k].push(v) }))
  const criteria = Object.fromEntries(Object.entries(crit).map(([k, xs]) => [k, xs.reduce((a, b) => a + b, 0) / xs.length]))
  return { count, avg, dist, criteria }
}

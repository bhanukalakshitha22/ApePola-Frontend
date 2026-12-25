// Dummy operational data: orders, settlements, approvals, tickets, deliveries.

export const statusStyle = {
  'Waiting for seller': 'bg-sky-50 text-sky-700',
  'Question from seller': 'bg-sun-100 text-sun-600',
  'Awaiting customer acceptance': 'bg-violet-50 text-violet-700',
  'Waiting for payment': 'bg-sun-100 text-sun-600',
  'Offer expired': 'bg-slate-100 text-slate-500',
  'Rejected by seller': 'bg-rose-50 text-rose-600',
  'Offer rejected': 'bg-rose-50 text-rose-600',
  'Review hidden': 'bg-slate-100 text-slate-500',
  'New inquiry': 'bg-sun-100 text-sun-600',
  'Negotiating': 'bg-sky-50 text-sky-700',
  'Quotation sent': 'bg-violet-50 text-violet-700',
  'Quotation received': 'bg-violet-100 text-violet-800',
  'Order created': 'bg-brand-100 text-brand-800',
  'Closed': 'bg-slate-100 text-slate-500',
  'Blocked': 'bg-rose-50 text-rose-600',
  'Confirmed': 'bg-sky-50 text-sky-700',
  'In production': 'bg-sun-100 text-sun-600',
  'Dispatched': 'bg-violet-50 text-violet-700',
  'Warned': 'bg-sun-100 text-sun-600',
  'Suspended': 'bg-rose-100 text-rose-700',
  'Dismissed': 'bg-slate-100 text-slate-500',
  'Active': 'bg-brand-50 text-brand-700',
  'Expired': 'bg-rose-50 text-rose-600',
  Placed: 'bg-sky-50 text-sky-700',
  Pending: 'bg-sun-100 text-sun-600',
  Accepted: 'bg-brand-50 text-brand-700',
  Preparing: 'bg-amber-50 text-amber-700',
  Ready: 'bg-teal-50 text-teal-700',
  'Ready for pickup': 'bg-teal-50 text-teal-700',
  'Handed to courier': 'bg-sky-50 text-sky-700',
  'In transit': 'bg-indigo-50 text-indigo-700',
  'Out for delivery': 'bg-indigo-50 text-indigo-700',
  Delivered: 'bg-brand-100 text-brand-800',
  Collected: 'bg-brand-100 text-brand-800',
  Completed: 'bg-brand-100 text-brand-800',
  Cancelled: 'bg-rose-50 text-rose-700',
  Rejected: 'bg-rose-50 text-rose-700',
  Approved: 'bg-brand-100 text-brand-800',
  'Under review': 'bg-sun-100 text-sun-600',
  Paid: 'bg-brand-100 text-brand-800',
  Verified: 'bg-brand-100 text-brand-800',
  'Awaiting verification': 'bg-sun-100 text-sun-600',
  Failed: 'bg-rose-50 text-rose-700',
  Open: 'bg-sky-50 text-sky-700',
  'In progress': 'bg-amber-50 text-amber-700',
  Escalated: 'bg-rose-50 text-rose-700',
  Resolved: 'bg-brand-100 text-brand-800',
  Requested: 'bg-sun-100 text-sun-600',
  Processing: 'bg-amber-50 text-amber-700',
  'Awaiting pickup': 'bg-sky-50 text-sky-700',
  'Picked up': 'bg-indigo-50 text-indigo-700',
  'Failed delivery': 'bg-rose-50 text-rose-700',
}

const addr = { name: 'Ishara Dissanayake', line: '42/3, Flower Road', town: 'Colombo 07', district: 'Colombo', phone: '077 123 4567' }

// Each suborder carries its own `shipping`: { method: 'seller'|'courier'|'pickup', partnerId?, tracking?, location?, pickupCode?, fee, eta }
export const sampleOrders = [
  {
    id: 'ORD-24117', date: '2026-12-18T10:24:00', payment: 'card', paymentStatus: 'Paid', address: addr,
    subtotal: 3850, delivery: 950, discount: 0, total: 4800,
    suborders: [
      { id: 'ORD-24117-A', sellerId: 's2', status: 'Delivered', items: [{ productId: 'p6', qty: 1, price: 1590 }, { productId: 'p4', qty: 2, price: 380 }], shipping: { method: 'seller', fee: 600, eta: 'Wed & Sat truck', proof: 'Received by Ishara · photo on file' } },
      { id: 'ORD-24117-B', sellerId: 's8', status: 'Out for delivery', items: [{ productId: 'p19', qty: 1, price: 850 }, { productId: 'p20', qty: 1, price: 720 }], shipping: { method: 'seller', fee: 350, eta: 'Next morning', contact: '077 445 1290' } },
    ],
  },
  {
    id: 'ORD-23980', date: '2026-12-09T16:02:00', payment: 'card', paymentStatus: 'Paid', address: addr,
    subtotal: 2300, delivery: 550, discount: 230, total: 2620,
    suborders: [
      { id: 'ORD-23980-A', sellerId: 's1', status: 'Delivered', items: [{ productId: 'p1', qty: 1, price: 1350 }, { productId: 'p3', qty: 1, price: 950 }], shipping: { method: 'courier', partnerId: 'c1', tracking: 'IEX46612083', fee: 550, eta: '2–3 days' } },
    ],
  },
  {
    id: 'ORD-23711', date: '2026-11-27T09:15:00', payment: 'bank', paymentStatus: 'Awaiting verification',
    address: null, subtotal: 1650, delivery: 0, discount: 0, total: 1650,
    suborders: [{ id: 'ORD-23711-A', sellerId: 's6', status: 'Preparing', items: [{ productId: 'p15', qty: 1, price: 1650 }], shipping: { method: 'pickup', fee: 0, pickupCode: '4821', location: { label: 'Kithul collection hut', address: 'Kelani Valley Road', town: 'Kitulgala', district: 'Kegalle', hours: 'Mon–Sat · 7 am – 5 pm' } } }],
  },
]

export const customerAddresses = [
  { id: 'a1', label: 'Home', name: 'Ishara Dissanayake', line: '42/3, Flower Road', town: 'Colombo 07', district: 'Colombo', province: 'Western', phone: '077 123 4567', default: true },
  { id: 'a2', label: 'Parents', name: 'S. Dissanayake', line: '18, Temple Lane', town: 'Peradeniya', district: 'Kandy', province: 'Central', phone: '071 987 6543', default: false },
]

// ---------- Seller portal (logged in as Village Craft House) ----------
export const sellerSalesSeries = [
  { month: 'Jul', sales: 48000, orders: 31 }, { month: 'Aug', sales: 62500, orders: 40 }, { month: 'Sep', sales: 58200, orders: 37 },
  { month: 'Oct', sales: 81400, orders: 52 }, { month: 'Nov', sales: 96800, orders: 64 }, { month: 'Dec', sales: 118300, orders: 79 },
]

export const sellerOrders = [
  { id: 'ORD-24131-A', customer: 'Ruwani F.', town: 'Nugegoda', district: 'Colombo', date: '2026-12-20T08:12:00', items: [{ productId: 'p1', qty: 2, variant: 'Medium' }], total: 2700, payment: 'card', status: 'Placed', shipping: { method: 'courier', partnerId: 'c1', fee: 550 } },
  { id: 'ORD-24128-B', customer: 'Ahamed N.', town: 'Kandy', district: 'Kandy', date: '2026-12-19T19:40:00', items: [{ productId: 'p2', qty: 1 }], total: 2200, payment: 'bank', status: 'Placed', readyBy: '2026-12-28', shipping: { method: 'courier', partnerId: 'c2', fee: 600 } },
  { id: 'ORD-24125-A', customer: 'Nirosha P.', town: 'Pelmadulla', district: 'Ratnapura', date: '2026-12-19T16:20:00', items: [{ productId: 'p1', qty: 1, variant: 'Small' }], total: 1350, payment: 'card', status: 'Preparing', shipping: { method: 'seller', fee: 200 } },
  { id: 'ORD-24120-A', customer: 'Sachini W.', town: 'Ratnapura', district: 'Ratnapura', date: '2026-12-19T11:05:00', items: [{ productId: 'p3', qty: 3 }], total: 2850, payment: 'qr', status: 'Ready for pickup', shipping: { method: 'pickup', fee: 0, pickupCode: '7314', location: { label: 'Weaving workshop', town: 'Kuruwita' } } },
  { id: 'ORD-24102-C', customer: 'Lahiru J.', town: 'Galle', district: 'Galle', date: '2026-12-18T15:22:00', items: [{ productId: 'p1', qty: 1, variant: 'Large' }, { productId: 'p3', qty: 1 }], total: 2300, payment: 'card', status: 'In transit', shipping: { method: 'courier', partnerId: 'c1', tracking: 'IEX47719021', fee: 550 } },
  { id: 'ORD-24088-A', customer: 'Fathima Z.', town: 'Colombo 06', district: 'Colombo', date: '2026-12-17T09:48:00', items: [{ productId: 'p2', qty: 1 }], total: 2200, payment: 'qr', status: 'Delivered', shipping: { method: 'courier', partnerId: 'c2', tracking: 'LLK90188120', fee: 600 } },
  { id: 'ORD-24041-B', customer: 'Kamal P.', town: 'Mawanella', district: 'Kegalle', date: '2026-12-15T13:30:00', items: [{ productId: 'p1', qty: 4, variant: 'Small' }], total: 5400, payment: 'card', status: 'Delivered', shipping: { method: 'seller', fee: 0 } },
  { id: 'ORD-23999-A', customer: 'Nadeesha R.', town: 'Matara', district: 'Matara', date: '2026-12-12T10:10:00', items: [{ productId: 'p3', qty: 2 }], total: 1900, payment: 'card', status: 'Cancelled', shipping: { method: 'courier', partnerId: 'c1', fee: 550 } },
]

export const inventoryMovements = [
  { id: 'm1', date: '2026-12-20T08:12:00', productId: 'p1', type: 'Reserved', qty: -2, note: 'Checkout ORD-24131-A' },
  { id: 'm2', date: '2026-12-19T17:00:00', productId: 'p3', type: 'Restock', qty: +15, note: 'New batch from weavers' },
  { id: 'm3', date: '2026-12-19T11:05:00', productId: 'p3', type: 'Sale', qty: -3, note: 'ORD-24120-A confirmed' },
  { id: 'm4', date: '2026-12-18T15:22:00', productId: 'p1', type: 'Sale', qty: -1, note: 'ORD-24102-C confirmed' },
  { id: 'm5', date: '2026-12-16T09:00:00', productId: 'p2', type: 'Adjustment', qty: -1, note: 'Damaged during storage' },
  { id: 'm6', date: '2026-12-12T10:30:00', productId: 'p3', type: 'Return', qty: +2, note: 'ORD-23999-A cancelled' },
]

// Sample only: the real fee comes from the payment company (SET-08). Bank transfers have none.
export const SAMPLE_FEE_RATE = 3
// Every part of a sale is its own line: sale, delivery charge, commission and payment fee.
const saleLines = ({ id, date, ref, gross, commission, delivery = 0, payment, status }) => [
  { type: 'Sale', amount: gross },
  { type: 'Delivery charge', amount: delivery },
  { type: 'Commission', amount: -commission },
  { type: 'Payment company fee', amount: payment === 'bank' ? 0 : -Math.round((gross + delivery) * SAMPLE_FEE_RATE / 100) },
].filter((x) => x.amount).map((x, i) => ({ id: `${id}-${i}`, date, ref, status, ...x }))

export const sellerStatement = [
  ...saleLines({ id: 't1', date: '2026-12-18', ref: 'ORD-24102-C', gross: 2300, commission: 184, delivery: 550, payment: 'card', status: 'Pending' }),
  ...saleLines({ id: 't2', date: '2026-12-17', ref: 'ORD-24088-A', gross: 2200, commission: 176, delivery: 600, payment: 'qr', status: 'Pending' }),
  ...saleLines({ id: 't3', date: '2026-12-15', ref: 'ORD-24041-B', gross: 5400, commission: 270, payment: 'card', status: 'Available' }),
  { id: 't4-0', date: '2026-12-12', ref: 'ORD-23999-A', type: 'Refund', amount: -1900, status: 'Available' },
  { id: 't4-1', date: '2026-12-12', ref: 'ORD-23999-A', type: 'Commission returned', amount: 152, status: 'Available' },
  { id: 't5', date: '2026-12-10', ref: 'SET-0091', type: 'Payout', amount: -28500, status: 'Paid' },
  ...saleLines({ id: 't6', date: '2026-12-08', ref: 'ORD-23940-A', gross: 6600, commission: 330, payment: 'bank', status: 'Available' }),
  { id: 't0', date: '2026-12-07', ref: '—', type: 'Balance before this list', amount: 61360, status: 'Available' },
]

// ---------- Admin portal ----------
export const adminKpis = { gmv: 4825000, revenue: 411250, commission: 337750, sellers: 1286, customers: 18420, orders: 9312, refundRate: 2.4, cancelRate: 3.1 }

export const salesByMonth = [
  { month: 'Jul', gmv: 2100000, commission: 147000 }, { month: 'Aug', gmv: 2640000, commission: 184800 }, { month: 'Sep', gmv: 2980000, commission: 208600 },
  { month: 'Oct', gmv: 3520000, commission: 246400 }, { month: 'Nov', gmv: 4110000, commission: 287700 }, { month: 'Dec', gmv: 4825000, commission: 337750 },
]

export const salesByDistrict = [
  { name: 'Colombo', value: 1420000 }, { name: 'Kandy', value: 890000 }, { name: 'Gampaha', value: 640000 }, { name: 'Ratnapura', value: 520000 },
  { name: 'Galle', value: 480000 }, { name: 'Badulla', value: 410000 }, { name: 'Matale', value: 280000 }, { name: 'Matara', value: 185000 },
]

export const salesByCategory = [
  { name: 'Vegetables', value: 31 }, { name: 'Homemade food', value: 22 }, { name: 'Handicrafts', value: 16 }, { name: 'Spices & tea', value: 13 },
  { name: 'Clothing', value: 9 }, { name: 'Dairy', value: 6 }, { name: 'Other', value: 3 },
]

export const pendingSellers = [
  { id: 'ps1', name: 'Hill Country Honey', owner: 'Pradeep Herath', type: 'Individual entrepreneur', district: 'Nuwara Eliya', town: 'Ragala', categories: ['food'], submitted: '2026-12-19', docs: ['NIC (front & back)', 'Bank passbook'], phone: '070 555 1023', status: 'Under review', assisted: false },
  { id: 'ps2', name: 'Weligama Lace Works', owner: 'Malini Jayawardena', type: 'Home-based business', district: 'Matara', town: 'Weligama', categories: ['handicrafts', 'clothing'], submitted: '2026-12-18', docs: ['NIC (front & back)', 'Bank passbook', 'GN certificate'], phone: '077 830 4410', status: 'Under review', assisted: true },
  { id: 'ps3', name: 'Dambulla Fresh Fruits Co.', owner: 'Ajith Kumara', type: 'Registered business', district: 'Matale', town: 'Dambulla', categories: ['vegetables'], submitted: '2026-12-17', docs: ['BR certificate', 'NIC', 'Bank statement'], phone: '072 341 9986', status: 'Under review', assisted: false },
  { id: 'ps4', name: 'Kegalle Clay Crafts', owner: 'Sumanawathi D.', type: 'Individual entrepreneur', district: 'Kegalle', town: 'Mawanella', categories: ['home'], submitted: '2026-12-16', docs: ['NIC (front & back)'], phone: '076 112 7788', status: 'Under review', assisted: true },
]

export const pendingProducts = [
  { id: 'pp1', name: 'Wild Bee Honey', seller: 'Hill Country Honey', category: 'food', price: 2400, unit: '500 ml', emoji: '🍯', submitted: '2026-12-19', flags: [] },
  { id: 'pp2', name: 'Kandyan Brass Lamp', seller: 'Village Craft House', category: 'home', price: 6800, unit: 'piece', emoji: '🪔', submitted: '2026-12-19', flags: [] },
  { id: 'pp3', name: 'Herbal Weight-loss Tea', seller: 'Herbal Roots Lanka', category: 'wellness', price: 1500, unit: '100 g', emoji: '🍵', submitted: '2026-12-18', flags: ['Health claim needs review'] },
  { id: 'pp4', name: 'Batik Kids Frock', seller: 'Ruhuna Batik Studio', category: 'clothing', price: 2900, unit: 'piece', emoji: '👗', submitted: '2026-12-18', flags: [] },
  { id: 'pp5', name: 'Rambutan (Seasonal)', seller: 'Green Valley Farm', category: 'vegetables', price: 600, unit: 'kg', emoji: '🔴', submitted: '2026-12-17', flags: ['Missing expiry / shelf-life info'] },
  { id: 'pp6', name: 'Handwoven Reed Basket', seller: 'Village Craft House', category: 'handicrafts', price: 1350, unit: 'piece', emoji: '🧺', submitted: '2026-12-20', flags: [], change: { field: 'Name', from: 'Handwoven Reed Basket', to: 'Handwoven Reed Basket with Lid' } },
]

export const paymentVerifications = [
  { id: 'pv1', order: 'ORD-24128', customer: 'Ahamed N.', method: 'Bank transfer', amount: 2550, bank: 'BOC · Kandy', ref: 'TRX88213', uploaded: '2026-12-19T19:52:00', status: 'Awaiting verification' },
  { id: 'pv2', order: 'ORD-23711', customer: 'Ishara D.', method: 'Bank transfer', amount: 1650, bank: 'Commercial Bank · Colombo 07', ref: 'CB-55190', uploaded: '2026-11-27T09:30:00', status: 'Awaiting verification' },
  { id: 'pv3', order: 'ORD-24095', customer: 'Sanjeewa K.', method: 'Bank transfer', amount: 6200, bank: 'Sampath · Galle', ref: 'SP-11029', uploaded: '2026-12-18T12:10:00', status: 'Awaiting verification' },
]

export const sellerOverrides = [
  { seller: 'Green Valley Farm', rate: 3, reason: 'Pilot farmer programme', until: '2027-03-31' },
  { seller: 'Kithul Treasures', rate: 4, reason: 'Rural producer incentive', until: '2027-06-30' },
]

export const MIN_PAYOUT = 1000
export const PAYOUT_REJECT_REASONS = ['The bank account name does not match the seller', 'The bank account number is wrong', 'An order in this amount has an open dispute', 'Other']
// Shared by the seller and finance pages through localStorage (gh.settlements) until the backend exists.
export const settlementRequests = [
  { id: 'SET-0103', seller: "Amma's Kitchen", amount: 68900, bank: 'HNB · 1180093321', requested: '2026-12-19', status: 'Requested' },
  { id: 'SET-0102', seller: 'Matale Spice Garden', amount: 51200, bank: 'Sampath · 0045566778', requested: '2026-12-18', status: 'Processing' },
  { id: 'SET-0101', seller: 'Green Valley Farm', amount: 88400, bank: 'Peoples · 2210045893', requested: '2026-12-16', status: 'Paid', bankRef: 'PB-441902', paidOn: '2026-12-18' },
]

export const tickets = [
  { id: 'TCK-1042', subject: 'Received damaged basket', from: 'Lahiru J. (customer)', type: 'Return / damage', order: 'ORD-24102-C', priority: 'High', status: 'Open', assignee: null, created: '2026-12-20T07:30:00', messages: [{ by: 'Lahiru J.', at: '2026-12-20T07:30:00', text: 'One side of the basket was crushed on arrival. Photo attached.' }] },
  { id: 'TCK-1041', subject: 'Payment not reflected for bank transfer', from: 'Ahamed N. (customer)', type: 'Payment dispute', order: 'ORD-24128', priority: 'Medium', status: 'In progress', assignee: 'Nadeeka (Support)', created: '2026-12-19T20:15:00', messages: [{ by: 'Ahamed N.', at: '2026-12-19T20:15:00', text: 'I uploaded my slip but the order still shows awaiting payment.' }, { by: 'Nadeeka (Support)', at: '2026-12-19T21:02:00', text: 'Thanks Ahamed — our finance team is verifying it now.' }] },
  { id: 'TCK-1039', subject: 'Rider did not arrive for pickup', from: "Amma's Kitchen (seller)", type: 'Delivery dispute', order: 'ORD-24090-B', priority: 'High', status: 'Escalated', assignee: 'Kasun (Ops lead)', created: '2026-12-18T14:40:00', messages: [{ by: "Amma's Kitchen", at: '2026-12-18T14:40:00', text: 'Order was ready at 11 am, no rider came until 5 pm.' }] },
  { id: 'TCK-1035', subject: 'Wrong size delivered', from: 'Chathuri M. (customer)', type: 'Return / damage', order: 'ORD-24011-A', priority: 'Low', status: 'Resolved', assignee: 'Nadeeka (Support)', created: '2026-12-14T10:00:00', messages: [{ by: 'Chathuri M.', at: '2026-12-14T10:00:00', text: 'Ordered M, received L.' }, { by: 'Nadeeka (Support)', at: '2026-12-14T15:00:00', text: 'Exchange arranged with the seller. Closing this ticket.' }] },
]

export const recentTransactions = [
  { id: 'TX-90812', order: 'ORD-24131', method: 'Card', amount: 2700, status: 'Paid', time: '08:12' },
  { id: 'TX-90811', order: 'ORD-24130', method: 'LankaQR', amount: 1890, status: 'Paid', time: '08:05' },
  { id: 'TX-90810', order: 'ORD-24129', method: 'LankaQR', amount: 4320, status: 'Paid', time: '07:58' },
  { id: 'TX-90809', order: 'ORD-24128', method: 'Bank transfer', amount: 2550, status: 'Awaiting verification', time: 'Yesterday' },
  { id: 'TX-90808', order: 'ORD-24127', method: 'Card', amount: 6150, status: 'Failed', time: 'Yesterday' },
]

export const auditLog = [
  { at: '2026-12-20T08:40:00', who: 'admin.dilani', action: 'Approved product "Kandyan Brass Lamp"' },
  { at: '2026-12-20T08:21:00', who: 'finance.ruwan', action: 'Verified bank slip · ORD-24112 · Rs. 18,400' },
  { at: '2026-12-19T18:02:00', who: 'admin.dilani', action: 'Changed commission for orders above Rs. 5,000 from 6% to 5%' },
  { at: '2026-12-19T16:45:00', who: 'support.nadeeka', action: 'Escalated ticket TCK-1039 to Ops lead' },
  { at: '2026-12-19T11:12:00', who: 'admin.kasun', action: 'Suspended seller "QuickDeals LK" — counterfeit listings' },
]

// ---------- Delivery partner ----------
// Courier partner view (third-party courier, e.g. Island Express) — parcels booked by sellers
export const deliveryJobs = [
  { id: 'IEX48120933', suborder: 'ORD-24131-A', seller: 'Village Craft House', pickup: '45/2, Temple Road, Kuruwita', customer: 'Ruwani F.', drop: '18 High Level Rd, Nugegoda', phone: '077 310 2201', items: 2, weight: '1.4 kg', window: 'Pickup today · 2–5 pm', status: 'Awaiting pickup' },
  { id: 'IEX47719021', suborder: 'ORD-24102-C', seller: 'Village Craft House', pickup: '45/2, Temple Road, Kuruwita', customer: 'Lahiru J.', drop: '12 Lighthouse St, Galle Fort', phone: '071 220 3344', items: 2, weight: '1.1 kg', window: 'Deliver today · 10 am–1 pm', status: 'In transit' },
  { id: 'IEX47730518', suborder: 'ORD-24109-A', seller: 'Ruhuna Batik Studio', pickup: '7, Galle Road, Hikkaduwa', customer: 'Dinithi A.', drop: '21 Park Ave, Colombo 05', phone: '075 909 1122', items: 1, weight: '0.4 kg', window: 'Pickup today · 9–11 am', status: 'Picked up' },
  { id: 'IEX47690112', suborder: 'ORD-24070-B', seller: 'Matale Spice Garden', pickup: 'Matale–Kandy Road, Ukuwela', customer: 'Thushara K.', drop: '55 Peradeniya Rd, Kandy', phone: '077 456 0099', items: 3, weight: '0.9 kg', window: 'Yesterday', status: 'Delivered' },
  { id: 'IEX47650087', suborder: 'ORD-24052-B', seller: 'Herbal Roots Lanka', pickup: '9, High Level Road, Homagama', customer: 'Gayan R.', drop: '3 Temple Rd, Katugastota', phone: '070 778 2233', items: 2, weight: '0.6 kg', window: 'Yesterday', status: 'Failed delivery' },
]

// ------------------------------------------------------------------
// Delivery model for the MVP: no platform-owned delivery fleet.
// Each entrepreneur registers pickup locations and chooses which of
// these they offer:
//   • seller-managed delivery (own coverage areas + charges)
//   • customer self-pickup
//   • third-party courier services
// Courier names are fictional placeholders.
// ------------------------------------------------------------------
import { locations } from './catalog'

export const provinceOf = (district) => Object.keys(locations).find((p) => locations[p][district])

export const courierPartners = [
  { id: 'c1', name: 'Island Express Couriers', short: 'Island Express', logo: '🚚', rates: { local: 350, regional: 450, islandwide: 550 }, eta: { local: '1 day', regional: '1–2 days', islandwide: '2–3 days' }, coverage: 'Islandwide', provinces: null, perishable: false, active: true, trackingPrefix: 'IEX' },
  { id: 'c2', name: 'LankaLink Logistics', short: 'LankaLink', logo: '📦', rates: { local: 300, regional: 420, islandwide: 600 }, eta: { local: '1–2 days', regional: '2 days', islandwide: '2–4 days' }, coverage: 'Islandwide', provinces: null, perishable: false, active: true, trackingPrefix: 'LLK' },
  { id: 'c3', name: 'Hill Country Parcel Service', short: 'Hill Country Parcel', logo: '⛰️', rates: { local: 280, regional: 380, islandwide: null }, eta: { local: 'Same day', regional: '1 day', islandwide: null }, coverage: 'Central, Uva & Sabaragamuwa', provinces: ['Central', 'Uva', 'Sabaragamuwa'], perishable: true, active: true, trackingPrefix: 'HCP' },
]
export const courierById = (id) => courierPartners.find((c) => c.id === id)

const pickup = (id, label, address, town, district, hours) => ({ id, label, address, town, district, hours })
const area = (district, fee, eta) => ({ district, fee, eta })

export const defaultDeliveryConfigs = {
  s1: {
    pickupLocations: [pickup('pl1', 'Weaving workshop', '45/2, Temple Road', 'Kuruwita', 'Ratnapura', 'Mon–Sat · 8 am – 6 pm'), pickup('pl2', 'Ratnapura town collection point', 'Shop 12, Main Street', 'Ratnapura', 'Ratnapura', 'Mon–Fri · 9 am – 5 pm')],
    selfPickup: true,
    sellerDelivery: { enabled: true, areas: [area('Ratnapura', 200, 'Same / next day'), area('Kegalle', 350, '1–2 days')], freeOver: 5000 },
    courier: { enabled: true, partners: ['c1', 'c2'] },
    handlingDays: 1,
  },
  s2: {
    pickupLocations: [pickup('pl1', 'Farm gate', 'Green Valley Estate, Ella Road', 'Bandarawela', 'Badulla', 'Daily · 6 am – 1 pm')],
    selfPickup: true,
    sellerDelivery: { enabled: true, areas: [area('Badulla', 150, 'Same day'), area('Nuwara Eliya', 300, 'Next day'), area('Colombo', 600, 'Wed & Sat truck'), area('Kandy', 450, 'Wed & Sat truck')], freeOver: 4000 },
    courier: { enabled: false, partners: [] },
    perishable: true,
    handlingDays: 0,
  },
  s3: {
    pickupLocations: [pickup('pl1', "Amma's home kitchen", '18, Station Road', 'Peradeniya', 'Kandy', 'Tue–Sun · 7 am – 7 pm')],
    selfPickup: true,
    sellerDelivery: { enabled: true, areas: [area('Kandy', 200, 'Same day'), area('Matale', 350, 'Next day')], freeOver: 3500 },
    courier: { enabled: true, partners: ['c1', 'c3'] },
    handlingDays: 1,
  },
  s4: {
    pickupLocations: [pickup('pl1', 'Batik studio', '7, Galle Road', 'Hikkaduwa', 'Galle', 'Mon–Sat · 9 am – 5 pm')],
    selfPickup: true,
    sellerDelivery: { enabled: true, areas: [area('Galle', 250, 'Next day')], freeOver: 6000 },
    courier: { enabled: true, partners: ['c1', 'c2'] },
    handlingDays: 2,
  },
  s5: {
    pickupLocations: [pickup('pl1', 'Spice garden shop', 'Matale–Kandy Road', 'Ukuwela', 'Matale', 'Daily · 8 am – 6 pm')],
    selfPickup: true,
    sellerDelivery: { enabled: true, areas: [area('Matale', 200, 'Same day'), area('Kandy', 300, 'Next day')], freeOver: 4000 },
    courier: { enabled: true, partners: ['c1', 'c2', 'c3'] },
    handlingDays: 1,
  },
  s6: {
    pickupLocations: [pickup('pl1', 'Kithul collection hut', 'Kelani Valley Road', 'Kitulgala', 'Kegalle', 'Mon–Sat · 7 am – 5 pm')],
    selfPickup: true,
    sellerDelivery: { enabled: false, areas: [], freeOver: null },
    courier: { enabled: true, partners: ['c2'] },
    handlingDays: 2,
  },
  s7: {
    pickupLocations: [pickup('pl1', 'Home workshop', '22, Church Road', 'Minuwangoda', 'Gampaha', 'Mon–Fri · 9 am – 5 pm')],
    selfPickup: true,
    sellerDelivery: { enabled: true, areas: [area('Gampaha', 200, 'Next day'), area('Colombo', 300, '1–2 days')], freeOver: 5000 },
    courier: { enabled: true, partners: ['c1'] },
    handlingDays: 2,
  },
  s8: {
    pickupLocations: [pickup('pl1', 'Dairy farm', 'Kotapola Road', 'Akuressa', 'Matara', 'Daily · 6 am – 12 pm')],
    selfPickup: true,
    sellerDelivery: { enabled: true, areas: [area('Matara', 150, 'Same morning'), area('Galle', 300, 'Next morning')], freeOver: 3000 },
    courier: { enabled: false, partners: [] },
    perishable: true,
    handlingDays: 0,
  },
  s9: {
    pickupLocations: [pickup('pl1', 'Home studio', '9, High Level Road', 'Homagama', 'Colombo', 'Mon–Sat · 9 am – 6 pm')],
    selfPickup: false,
    sellerDelivery: { enabled: true, areas: [area('Colombo', 250, 'Next day'), area('Gampaha', 350, '1–2 days')], freeOver: 4500 },
    courier: { enabled: true, partners: ['c1', 'c2'] },
    handlingDays: 1,
  },
  s10: {
    pickupLocations: [pickup('pl1', 'Collection shed', 'Rakwana Road', 'Pelmadulla', 'Ratnapura', 'Daily · 6 am – 2 pm'), pickup('pl2', 'Saturday pola stall', 'Ratnapura Public Market', 'Ratnapura', 'Ratnapura', 'Sat · 6 am – 12 pm')],
    selfPickup: true,
    sellerDelivery: { enabled: true, areas: [area('Ratnapura', 150, 'Same day'), area('Kegalle', 300, 'Next day')], freeOver: 3000 },
    courier: { enabled: true, partners: ['c3'] },
    perishable: true,
    handlingDays: 0,
  },
}

export const zoneBetween = (fromDistrict, toDistrict) => {
  if (fromDistrict === toDistrict) return 'local'
  return provinceOf(fromDistrict) === provinceOf(toDistrict) ? 'regional' : 'islandwide'
}
export const zoneLabel = { local: 'Same district', regional: 'Same province', islandwide: 'Islandwide' }

/**
 * Delivery options a seller offers to a customer district (FR-11, FR-12).
 * Each option: { key, method: 'seller'|'courier'|'pickup', label, fee, eta, partnerId?, location? }
 */
export function deliveryOptions(config, sellerDistrict, customerDistrict, subtotal = 0) {
  if (!config) return []
  const opts = []
  const sd = config.sellerDelivery
  if (sd?.enabled) {
    const a = sd.areas.find((x) => x.district === customerDistrict)
    if (a) {
      const free = sd.freeOver && subtotal >= sd.freeOver
      opts.push({ key: 'seller', method: 'seller', label: 'Seller delivery', fee: free ? 0 : a.fee, baseFee: a.fee, eta: a.eta, free })
    }
  }
  if (config.courier?.enabled) {
    const zone = zoneBetween(sellerDistrict, customerDistrict)
    for (const id of config.courier.partners) {
      const c = courierById(id)
      if (!c || !c.active) continue
      if (c.provinces && !(c.provinces.includes(provinceOf(sellerDistrict)) && c.provinces.includes(provinceOf(customerDistrict)))) continue
      const fee = c.rates[zone]
      if (fee == null) continue
      opts.push({ key: `courier:${id}`, method: 'courier', partnerId: id, label: c.name, fee, eta: c.eta[zone], zone })
    }
  }
  if (config.selfPickup) {
    for (const loc of config.pickupLocations) {
      opts.push({ key: `pickup:${loc.id}`, method: 'pickup', label: 'Self-pickup', fee: 0, eta: config.handlingDays ? `Ready in ${config.handlingDays} day(s)` : 'Ready today', location: loc })
    }
  }
  return opts
}

/** Cheapest home-delivery option, otherwise first pickup option. */
export const defaultOption = (opts) => {
  const delivery = opts.filter((o) => o.method !== 'pickup').sort((a, b) => a.fee - b.fee)
  return delivery[0] || opts[0] || null
}

export const methodMeta = {
  seller: { label: 'Seller delivery', icon: '🛵', tone: 'bg-brand-50 text-brand-700' },
  courier: { label: 'Courier', icon: '🚚', tone: 'bg-sky-50 text-sky-700' },
  pickup: { label: 'Self-pickup', icon: '🏪', tone: 'bg-sun-100 text-sun-600' },
}

// Status flow per delivery method
export const STEPS_BY_METHOD = {
  seller: ['Placed', 'Accepted', 'Preparing', 'Ready', 'Out for delivery', 'Delivered'],
  courier: ['Placed', 'Accepted', 'Preparing', 'Handed to courier', 'In transit', 'Delivered'],
  pickup: ['Placed', 'Accepted', 'Preparing', 'Ready for pickup', 'Collected'],
}

export const makeTracking = (partnerId) => `${courierById(partnerId)?.trackingPrefix ?? 'TRK'}${Math.floor(10000000 + Math.random() * 89999999)}`
export const makePickupCode = () => String(Math.floor(1000 + Math.random() * 9000))

// Platform-wide delivery monitoring (admin)
export const platformShipments = [
  { suborder: 'ORD-24131-A', seller: 'Village Craft House', customer: 'Ruwani F.', to: 'Nugegoda, Colombo', method: 'courier', partnerId: 'c1', tracking: 'IEX48120933', fee: 550, status: 'Accepted', updated: '2026-12-20T08:15:00' },
  { suborder: 'ORD-24130-A', seller: 'Green Valley Farm', customer: 'Hiruni S.', to: 'Nuwara Eliya', method: 'seller', fee: 300, status: 'Out for delivery', updated: '2026-12-20T07:40:00' },
  { suborder: 'ORD-24129-B', seller: "Amma's Kitchen", customer: 'Thushara K.', to: 'Kandy', method: 'seller', fee: 200, status: 'Delivered', updated: '2026-12-20T07:05:00' },
  { suborder: 'ORD-24128-B', seller: 'Village Craft House', customer: 'Ahamed N.', to: 'Kandy', method: 'courier', partnerId: 'c2', tracking: 'LLK90213377', fee: 600, status: 'Placed', updated: '2026-12-19T19:40:00' },
  { suborder: 'ORD-24120-A', seller: 'Village Craft House', customer: 'Sachini W.', to: 'Kuruwita (pickup)', method: 'pickup', fee: 0, status: 'Ready for pickup', updated: '2026-12-19T15:00:00' },
  { suborder: 'ORD-24117-B', seller: 'Ruhuna Dairy Farm', customer: 'Ishara D.', to: 'Colombo 07', method: 'seller', fee: 350, status: 'Out for delivery', updated: '2026-12-19T13:20:00' },
  { suborder: 'ORD-24102-C', seller: 'Village Craft House', customer: 'Lahiru J.', to: 'Galle', method: 'courier', partnerId: 'c1', tracking: 'IEX47719021', fee: 550, status: 'In transit', updated: '2026-12-19T10:30:00' },
  { suborder: 'ORD-24095-A', seller: 'Matale Spice Garden', customer: 'Sanjeewa K.', to: 'Katugastota, Kandy', method: 'courier', partnerId: 'c3', tracking: 'HCP22091874', fee: 380, status: 'Failed delivery', updated: '2026-12-19T09:12:00', note: 'Customer not available' },
  { suborder: 'ORD-24088-A', seller: 'Village Craft House', customer: 'Fathima Z.', to: 'Colombo 06', method: 'courier', partnerId: 'c2', tracking: 'LLK90188120', fee: 600, status: 'Delivered', updated: '2026-12-18T16:45:00' },
  { suborder: 'ORD-24060-A', seller: "Amma's Kitchen", customer: 'Kamal P.', to: 'Peradeniya (pickup)', method: 'pickup', fee: 0, status: 'Collected', updated: '2026-12-18T11:00:00' },
]

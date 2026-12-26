// Facts for the district pages, such as /ratnapura and /ratnapura/baskets.
import 'server-only'
import { getProducts, getSite, getStore, getStoreDelivery, getStores } from './api'

const FEW = 12 // shops whose delivery is described on a page
const unique = (xs) => [...new Set(xs.filter(Boolean))]

/** Null when the address is wrong or nothing is sold there, so Google never finds an empty page. */
export async function districtFacts(slug) {
  const site = await getSite()
  const district = site.districtBySlug(slug)
  if (!district || !site.productsIn({ districtId: district.id })) return null
  const [products, stores] = await Promise.all([getProducts({ districtId: district.id, sort: 'popular', size: 24 }), getStores({ districtId: district.id, size: FEW })])
  return { site, district, products, stores, towns: unique(stores.items.map((s) => s.townId)) }
}

export async function topicFacts(districtSlug, topicSlug) {
  const site = await getSite()
  const [district, topic] = [site.districtBySlug(districtSlug), site.category(topicSlug)]
  if (!district || !topic) return null
  const products = await getProducts({ districtId: district.id, category: topicSlug, sort: 'popular', size: 100 })
  const items = products.items
  if (!items.length) return null
  const slugs = unique(items.map((p) => p.store.slug)).slice(0, FEW)
  const sellers = (await Promise.all(slugs.map(async (s) => {
    const [store, delivery] = await Promise.all([getStore(s), getStoreDelivery(s)])
    return store && delivery && { ...store, delivery }
  }))).filter(Boolean)
  const localDelivery = sellers.flatMap((store) => store.delivery.own.areas.filter((a) => a.districtId === district.id).map((a) => ({ store, charge: a.charge, time: a.time })))
  const prices = items.map((p) => Number(p.fromPrice))
  const reviews = items.reduce((n, p) => n + p.rating.count, 0)
  return {
    site, district, topic, items, total: products.total, sellers, localDelivery,
    towns: unique(sellers.map((s) => s.townId)),
    pickups: sellers.flatMap((store) => (store.delivery.pickup ? store.pickupLocations.filter((p) => p.districtId === district.id).map((p) => ({ ...p, store })) : [])),
    couriers: [...new Map(sellers.flatMap((s) => s.delivery.couriers).map((c) => [c.name, c])).values()],
    minFee: localDelivery.length ? Math.min(...localDelivery.map((x) => Number(x.charge))) : null,
    minPrice: Math.min(...prices), maxPrice: Math.max(...prices), reviews,
    rating: reviews ? Math.round((items.reduce((n, p) => n + (p.rating.average ?? 0) * p.rating.count, 0) / reviews) * 10) / 10 : null,
  }
}

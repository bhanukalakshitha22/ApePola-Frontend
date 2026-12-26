// Reads public data from the backend on the server, so the first HTML has all the content for Google.
// Answers are kept for one minute: a new price or product shows after at most about a minute.
// If the backend is down for a moment, Next.js keeps showing the last good answer.
import 'server-only'
import { PUBLIC_API } from './config'
import { makeSite } from './site'

const API = process.env.API_URL || PUBLIC_API
export const FRESH = 60

export const query = (filter = {}) => new URLSearchParams(Object.entries(filter).filter(([, v]) => v != null && v !== '').map(([k, v]) => [k, String(v)])).toString()

/** The answer, or null when the thing does not exist. Anything else is an error, so a broken page is never saved. */
async function get(path, filter) {
  const qs = filter && query(filter)
  const res = await fetch(`${API}${path}${qs ? `?${qs}` : ''}`, { next: { revalidate: FRESH }, signal: AbortSignal.timeout(10_000) })
  if (res.status === 404 || res.status === 400) return null
  if (!res.ok) throw new Error(`The backend answered ${res.status} for ${path}`)
  return res.json()
}
const one = (slug) => encodeURIComponent(slug)

export const getHome = () => get('/home')
export const getProducts = async (filter) => (await get('/products', filter)) ?? { items: [], total: 0, page: 1, size: filter?.size ?? 20 }
export const getProduct = (slug) => get(`/products/${one(slug)}`)
export const getRelated = async (slug) => (await get(`/products/${one(slug)}/related`)) ?? []
export const getProductReviews = (slug) => get(`/products/${one(slug)}/reviews`, { size: 10 })
/** What can be changed, or null when the shop takes no custom orders for this product. */
export const getCustomOrder = async (slug) => { const s = await get(`/products/${one(slug)}/custom-order`); return s?.isEnabled ? s : null }
export const getStores = async (filter) => (await get('/stores', filter)) ?? { items: [], total: 0, page: 1, size: filter?.size ?? 20 }
export const getStore = (slug) => get(`/stores/${one(slug)}`)
export const getStoreDelivery = (slug) => get(`/stores/${one(slug)}/delivery`)
export const getStoreReviews = (slug) => get(`/stores/${one(slug)}/reviews`, { size: 10 })
/** A text such as "terms", or null while it is not written. */
export const getPolicy = (slug) => get(`/pages/${one(slug)}`)
/** Prices of the plans. Without the backend, the "sell" page still opens with the usual ones. */
export const getPlans = () => get('/plans').catch((e) => { console.error(e.message); return null })
export const getStoreByQr = (code) => get(`/stores/qr/${one(code)}`)

/** Places, categories, how many products each district has, and which policy pages are written. Nearly every page needs them. */
export async function getSiteData() {
  const [places, categories, areas, pages] = await Promise.all([get('/places'), get('/categories'), get('/products/areas'), get('/pages')])
  return { places, categories, areas, pages: pages ?? [] }
}
export const getSite = async () => makeSite(await getSiteData())

/** Every page of a list, for the sitemap. */
export async function getAll(list, filter) {
  const first = await list({ ...filter, size: 100, page: 1 })
  const pages = Math.ceil(first.total / 100)
  const rest = []
  for (let page = 2; page <= pages; page++) rest.push(...(await list({ ...filter, size: 100, page })).items)
  return [...first.items, ...rest]
}

/** For the frame around the pages. Without the backend, the menu is empty for a moment, but login, help and "sell" pages still open. */
export const getSiteDataOrEmpty = () => getSiteData().catch((e) => { console.error(e.message); return { places: [], categories: [], areas: [], pages: [] } })

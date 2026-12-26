// The seller's own products: words, and the form <-> what the backend needs.
import { availabilityProblem } from '@/data/availability'
import { look } from './order'
import { rs, ruleOf } from './product'

const STATUS = { live: ['In the shop', 'good'], waiting: ['We are checking it', 'new'], draft: ['Draft', 'wait'], hidden: ['Hidden', 'wait'], rejected: ['Not accepted', 'bad'] }
export const productLook = look(STATUS)
export const PRODUCT_TABS = [['all', 'All'], ...Object.entries(STATUS).map(([key, [label]]) => [key, label])]
/** Kinds where the stock is a real limit. The others are made after the order. */
export const countsStock = (type) => ['in-stock', 'weekly', 'season'].includes(type)

export const LANGS = [['en', 'English'], ['si', 'සිංහල'], ['ta', 'தமிழ்']]
export const MAX_TIERS = 5
export const MAX_PHOTOS = 8
let count = 0
/** Names a row on the screen, because a new option or photo has no ID yet. */
export const newKey = () => `n${++count}`
export const newOption = () => ({ key: newKey(), name: '', price: '', stock: '', low: '' })

const text = (v) => (v == null ? '' : String(v))
const amount = (v) => (v == null ? '' : String(Number(v)))
const byLang = (texts, field) => Object.fromEntries(LANGS.map(([l]) => [l, texts?.[l]?.[field] ?? '']))
export const optionRows = (p) => p.variants.map((v) => ({ key: v.id, id: v.id, name: v.name ?? '', price: amount(v.price), stock: v.stock, low: v.lowStockLevel || '' }))
/** The parts that we check. A change that waits comes first, so the seller continues with it. */
export const contentForm = (p) => {
  const c = p.waitingEdit ?? p
  return { names: byLang(c.texts, 'name'), descs: byLang(c.texts, 'description'), categoryId: c.categoryId, photos: c.images.map((i) => ({ key: i.id, id: i.id, url: i.url })) }
}
export const blankForm = () => ({
  names: byLang(), descs: byLang(), categoryId: '', photos: [], unit: '', price: '', discountPrice: '', minQty: 1, maxQty: 20, hasOptions: false, optionName: '', options: [newOption()],
  tiersOn: false, tiers: [], type: 'in-stock', prepDays: 0, noticeHours: 48, harvestDays: [], season: [5, 8], ingredients: '', shelfLife: '',
})
export function toForm(p) {
  const rule = ruleOf(p.availability)
  return {
    ...contentForm(p), unit: p.unit, price: amount(p.price), discountPrice: amount(p.discountPrice), minQty: p.minQty, maxQty: p.maxQty, hasOptions: p.variants.some((v) => v.name), optionName: text(p.optionName), options: optionRows(p),
    tiersOn: p.tiersEnabled, tiers: p.tiers.map((t) => ({ min: t.minQty, price: amount(t.unitPrice) })), type: rule.type, prepDays: rule.prepDays ?? 0, noticeHours: rule.noticeHours ?? 48, harvestDays: rule.harvestDays, season: rule.season[0] ? rule.season : [5, 8],
    ingredients: text(p.ingredients), shelfLife: text(p.shelfLife),
  }
}

/** First mistake in the quantity prices, or null. `row` is the price it belongs to. */
export function tierProblem({ tiersOn, tiers, price, discountPrice, minQty, maxQty }) {
  if (!tiersOn) return null
  let qty = +minQty || 1
  let last = +(discountPrice || price)
  for (const [row, x] of tiers.entries()) {
    const at = `Quantity price ${row + 1}: `
    if (!Number.isInteger(+x.min) || +x.min <= qty) return { row, text: `${at}the quantity must be a whole number above ${qty}` }
    if (+x.min > +maxQty) return { row, text: `${at}raise “Most in one order” to at least ${x.min}, so customers can order it` }
    if (!(+x.price > 0) || +x.price >= last) return { row, text: `${at}the price must be lower than ${rs(last)}` }
    qty = +x.min
    last = +x.price
  }
  return null
}
/** First mistake that the browser itself does not find, or null. */
export function formProblem(f) {
  if (!LANGS.some(([l]) => f.names[l].trim())) return 'Write the product name in at least one language.'
  const noName = LANGS.find(([l]) => f.descs[l].trim() && !f.names[l].trim())
  if (noName) return `Write the name in ${noName[1]} too, or remove the ${noName[1]} description.`
  if (f.discountPrice && +f.discountPrice >= +f.price) return 'The lower price must be below the normal price.'
  if (+f.maxQty < +f.minQty) return '“Most in one order” must not be lower than “Fewest in one order”.'
  if (f.hasOptions && new Set(f.options.map((o) => o.name.trim().toLowerCase())).size < f.options.length) return 'Two options have the same name.'
  if (f.tiersOn && f.hasOptions && f.options.some((o) => o.price !== '')) return 'Quantity prices do not work when an option has its own price. Remove one of them.'
  return tierProblem(f)?.text ?? availabilityProblem(f)
}

/** Everything that changes at once. */
export function detailsOf(f) {
  const own = (v) => (v === '' ? null : Number(v))
  const rows = f.hasOptions ? f.options : f.options.slice(0, 1)
  return {
    unit: f.unit.trim(), price: Number(f.price), discountPrice: own(f.discountPrice), minQty: Number(f.minQty), maxQty: Number(f.maxQty), optionName: f.hasOptions ? f.optionName.trim() : null,
    // The stock of an option that exists changes only on the stock page.
    variants: rows.map((o) => ({ ...(o.id ? { id: o.id } : { stock: Number(o.stock) || 0 }), ...(f.hasOptions && { name: o.name.trim() }), price: f.hasOptions ? own(o.price) : null, lowStockLevel: Number(o.low) || 0 })),
    tiersEnabled: f.tiersOn, tiers: f.tiers.filter((x) => x.min !== '' && x.price !== '').map((x) => ({ minQty: Number(x.min), unitPrice: Number(x.price) })),
    availability: {
      type: f.type, days: ['in-stock', 'made-to-order', 'pre-order'].includes(f.type) ? Number(f.prepDays) || 0 : null, noticeHours: f.type === 'notice' ? Number(f.noticeHours) : null, harvestWeekdays: f.type === 'weekly' ? f.harvestDays : null,
      seasonFromMonth: f.type === 'season' ? f.season[0] : null, seasonToMonth: f.type === 'season' ? f.season[1] : null,
    },
    ingredients: f.ingredients.trim() || null, shelfLife: f.shelfLife.trim() || null,
  }
}
/** Only the checked parts that are different from `start`, so that nothing is checked again without a reason. */
export function changedContent(f, start) {
  const texts = (x) => Object.fromEntries(LANGS.filter(([l]) => x.names[l].trim()).map(([l]) => [l, { name: x.names[l].trim(), description: x.descs[l].trim() }]))
  const photos = (x) => x.photos.map((p) => p.key).join()
  return {
    ...(JSON.stringify(texts(f)) !== JSON.stringify(texts(start)) && { texts: texts(f) }), ...(f.categoryId !== start.categoryId && { categoryId: f.categoryId }), ...(photos(f) !== photos(start) && { images: f.photos.map((p) => p.id) }),
  }
}

// ---- the same products, in words for the administrator ----
const CHECK = { waiting: ['To check', 'wait'], approved: ['Approved', 'good'], rejected: ['Rejected', 'bad'] }
export const checkLook = look({ ...CHECK, withdrawn: ['Taken back by the seller', 'wait'], replaced: ['The seller sent something newer', 'wait'] })
export const CHECK_TABS = Object.entries(CHECK).map(([key, [label]]) => [key, label])
/** What the seller changed, and what stays. A new product has only the first list. */
export function partsOf({ asked, now }) {
  const path = (c) => c.category.map((x) => x.en).join(' › ')
  const parts = [
    { key: 'photos', label: 'Photos', photos: true, next: asked.images, old: now?.images },
    ...LANGS.flatMap(([l, label]) => [['name', 'Name'], ['description', 'Description']].map(([field, title]) => ({ key: `${l}-${field}`, lang: l, label: `${title} in ${label}`, next: asked.texts[l]?.[field] ?? '', old: now && (now.texts[l]?.[field] ?? '') }))),
    { key: 'category', label: 'Category', next: path(asked), old: now && path(now) },
  ].filter((p) => p.photos || p.next || p.old)
  const isSame = (p) => (p.photos ? p.next.join() === p.old.join() : p.key === 'category' ? asked.categoryId === now.categoryId : p.next === p.old)
  return now ? { changed: parts.filter((p) => !isSame(p)), same: parts.filter(isSame) } : { changed: parts, same: [] }
}

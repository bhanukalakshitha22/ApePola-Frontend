// Small calculations with products from the backend. Amounts arrive as text, such as "1350.00".

/** "Rs. 1,350". Cents show only when there are some. */
export const rs = (amount) => { const n = Number(amount); return `Rs. ${n.toLocaleString('en-LK', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 })}` }
export const isFree = (amount) => Number(amount) === 0

/** Quantity prices for display: [{ min, price, off, label }] */
export const levelRows = (levels = []) => levels.map((l, i) => {
  const next = levels[i + 1]?.minQty
  return { min: l.minQty, price: Number(l.unitPrice), off: l.percentOff, label: !next ? `${l.minQty}+` : next - 1 === l.minQty ? `${l.minQty}` : `${l.minQty}–${next - 1}` }
})
/** Price of one unit. The first level is the normal price, and an option can have its own normal price. */
export const priceAt = (product, option, qty) => product.priceLevels.slice(1).findLast((l) => qty >= l.minQty)?.unitPrice ?? option?.price ?? product.fromPrice

/** The backend's availability rule in the words that data/availability.js uses. */
export const ruleOf = (r) => ({ type: r.type, prepDays: r.days, noticeHours: r.noticeHours, harvestDays: r.harvestWeekdays ?? [], season: [r.seasonFromMonth, r.seasonToMonth] })

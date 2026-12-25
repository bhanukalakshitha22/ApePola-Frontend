// When a product can be ordered and when it is ready.
//   in-stock       ready now (prepDays to pack)
//   weekly         harvested on fixed weekdays (harvestDays: 0 = Sunday … 6 = Saturday)
//   made-to-order  prepDays to make it after the order
//   notice         noticeHours before it is needed (cakes, party food)
//   season         sold only between two months (season: [from, to], 1 = January; [12, 1] crosses the new year)
//   pre-order      sold before it exists, sent after prepDays
export const AVAILABILITY = [
  ['in-stock', 'Ready stock', 'You have it now'],
  ['weekly', 'Harvested on fixed days', 'e.g. vegetables, every Monday'],
  ['made-to-order', 'Made to order', 'e.g. handmade baskets, 5 days'],
  ['notice', 'Needs notice', 'e.g. homemade cakes, 48 hours'],
  ['season', 'Seasonal', 'e.g. fruits, May to August'],
  ['pre-order', 'Pre-order', 'Sold before it is ready'],
]

const DAYS = {
  en: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
  si: ['ඉරිදා', 'සඳුදා', 'අඟහරුවාදා', 'බදාදා', 'බ්‍රහස්පතින්දා', 'සිකුරාදා', 'සෙනසුරාදා'],
  ta: ['ஞாயிறு', 'திங்கள்', 'செவ்வாய்', 'புதன்', 'வியாழன்', 'வெள்ளி', 'சனி'],
}
const MONTHS = {
  en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
  si: ['ජනවාරි', 'පෙබරවාරි', 'මාර්තු', 'අප්‍රේල්', 'මැයි', 'ජූනි', 'ජූලි', 'අගෝස්තු', 'සැප්තැම්බර්', 'ඔක්තෝබර්', 'නොවැම්බර්', 'දෙසැම්බර්'],
  ta: ['ஜனவரி', 'பிப்ரவரி', 'மார்ச்', 'ஏப்ரல்', 'மே', 'ஜூன்', 'ஜூலை', 'ஆகஸ்ட்', 'செப்டம்பர்', 'அக்டோபர்', 'நவம்பர்', 'டிசம்பர்'],
}
export const dayNames = (lang = 'en') => DAYS[lang]
export const monthNames = (lang = 'en') => MONTHS[lang]

// Dates are Sri Lankan calendar days ('2026-12-28'), whatever the visitor's time zone is.
const HOUR = 3600000
const colomboDay = (date) => new Date(date.getTime() + 5.5 * HOUR).toISOString().slice(0, 10)
const addDays = (day, n) => new Date(Date.parse(day) + n * 24 * HOUR).toISOString().slice(0, 10)
const weekday = (day) => new Date(day).getUTCDay()
export const dayText = (day, lang = 'en') => {
  const d = new Date(day)
  const [name, month] = [DAYS[lang][d.getUTCDay()], MONTHS[lang][d.getUTCMonth()]]
  return lang === 'en' ? `${name.slice(0, 3)} ${d.getUTCDate()} ${month.slice(0, 3)}` : `${name}, ${month} ${d.getUTCDate()}`
}

/** Kinds where the stock number is a real limit (for weekly: the quantity of one harvest). */
export const isLimited = (p) => ['in-stock', 'weekly', 'season'].includes(p.type)
const inSeason = ([from, to], month) => (from <= to ? month >= from && month <= to : month >= from || month <= to)

/**
 * { canOrder, soldOut, offSeason, ready }. `ready` is the first day it can leave the seller, or null when that is today.
 * Leave `now` out before the visitor's clock is known: only the fixed facts are returned.
 */
export function availabilityOf(p, now) {
  const soldOut = isLimited(p) && p.stock <= 0
  if (!now) return { canOrder: !soldOut, soldOut, offSeason: false, ready: null }
  const today = colomboDay(now)
  const offSeason = p.type === 'season' && !inSeason(p.season, +today.slice(5, 7))
  let ready = addDays(today, +p.prepDays || 0)
  // An order must arrive before the harvest day, so today's harvest never counts.
  if (p.type === 'weekly') { ready = addDays(today, 1); while (!p.harvestDays.includes(weekday(ready))) ready = addDays(ready, 1) }
  if (p.type === 'notice') ready = colomboDay(new Date(now.getTime() + p.noticeHours * HOUR))
  return { canOrder: !soldOut && !offSeason, soldOut, offSeason, ready: soldOut || offSeason || ready === today ? null : ready }
}

const fill = (text, values) => text.replace(/\{(\w+)\}/g, (_, k) => values[k])
/** One sentence with the seller's rule, e.g. "Harvested every Monday". Empty for ready stock. */
export function availabilityText(p, t, lang = 'en') {
  const months = MONTHS[lang]
  switch (p.type) {
    case 'weekly': return p.harvestDays.length === 7 ? t('avDaily') : fill(t('avWeekly'), { days: [...p.harvestDays].sort((a, b) => (a || 7) - (b || 7)).map((d) => DAYS[lang][d]).join(', ') })
    case 'made-to-order': return fill(t('avMade'), { n: p.prepDays })
    case 'notice': return fill(t('avNotice'), { n: p.noticeHours })
    case 'season': return p.season[0] === p.season[1] ? fill(t('avMonth'), { from: months[p.season[0] - 1] }) : fill(t('avSeason'), { from: months[p.season[0] - 1], to: months[p.season[1] - 1] })
    case 'pre-order': return fill(t('avPreOrder'), { n: p.prepDays })
    default: return ''
  }
}
export const readyText = (day, t, lang) => fill(t('avReady'), { date: dayText(day, lang) })
export const offSeasonText = (p, t, lang) => fill(t('avOff'), { month: MONTHS[lang][p.season[0] - 1] })

/** First mistake in the seller's form, or null. */
export function availabilityProblem(f) {
  const whole = (x, max) => Number.isInteger(+x) && +x >= 1 && +x <= max
  if (f.type === 'weekly' && !f.harvestDays.length) return 'Choose at least one harvest day'
  if (['made-to-order', 'pre-order'].includes(f.type) && !whole(f.prepDays, 180)) return 'Enter the number of days, from 1 to 180'
  if (f.type === 'notice' && !whole(f.noticeHours, 720)) return 'Enter the hours of notice, from 1 to 720'
  return null
}

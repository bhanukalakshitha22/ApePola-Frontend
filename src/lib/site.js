// Quick ways to find places and categories. Used on the server and in the browser.

/** A text in the page's language, or in the first language that the seller wrote. */
export const pick = (texts, lang = 'en') => texts?.[lang] || texts?.en || texts?.si || texts?.ta || ''
export const has = (texts, lang) => !!texts?.[lang]

// The picture and the short search words of each category. A new category from the administrator gets the default picture.
const LOOKS = {
  vegetables: { emoji: '🥬', color: 'from-green-100 to-lime-50', short: { en: 'vegetables', si: 'එළවළු', ta: 'காய்கறிகள்' } },
  handicrafts: { emoji: '🧺', color: 'from-amber-100 to-yellow-50', short: { en: 'handicrafts', si: 'අත්කම්', ta: 'கைவினைப் பொருட்கள்' } },
  food: { emoji: '🍯', color: 'from-orange-100 to-amber-50', short: { en: 'homemade food', si: 'ගෙදර හැදූ ආහාර', ta: 'வீட்டு உணவு' } },
  clothing: { emoji: '👗', color: 'from-rose-100 to-pink-50', short: { en: 'clothing & batik', si: 'බතික් ඇඳුම්', ta: 'பத்திக் ஆடைகள்' } },
  spices: { emoji: '🌶️', color: 'from-red-100 to-orange-50', short: { en: 'spices & tea', si: 'කුළුබඩු', ta: 'மசாலா பொருட்கள்' } },
  dairy: { emoji: '🥚', color: 'from-yellow-100 to-white', short: { en: 'dairy & eggs', si: 'කිරි නිෂ්පාදන', ta: 'பால் பொருட்கள்' } },
  home: { emoji: '🏺', color: 'from-teal-100 to-emerald-50', short: { en: 'home & living products', si: 'ගෘහ භාණ්ඩ', ta: 'வீட்டுப் பொருட்கள்' } },
  wellness: { emoji: '🌿', color: 'from-emerald-100 to-green-50', short: { en: 'herbal products', si: 'ඔසු නිෂ්පාදන', ta: 'மூலிகைப் பொருட்கள்' } },
}
export const lookOf = (slug) => LOOKS[slug] ?? { emoji: '🛍️', color: 'from-brand-50 to-sun-50' }

export function makeSite({ places, categories, areas = [], pages = [] }) {
  const provinces = places
  const districts = places.flatMap((p) => p.districts.map((d) => ({ ...d, provinceId: p.id })))
  const towns = districts.flatMap((d) => d.towns)
  const subs = categories.flatMap((c) => c.children.map((s) => ({ ...s, parent: c.slug })))
  const [byId, bySlug] = [new Map(districts.map((d) => [d.id, d])), new Map(districts.map((d) => [d.slug, d]))]
  const [townById, categoryBySlug] = [new Map(towns.map((t) => [t.id, t])), new Map([...categories, ...subs].map((c) => [c.slug, c]))]
  const count = (test) => areas.filter(test).reduce((n, a) => n + a.products, 0)
  const site = {
    provinces, districts, categories, pages, page: (slug) => pages.find((p) => p.slug === slug),
    district: (id) => byId.get(id), districtBySlug: (slug) => bySlug.get(slug), category: (slug) => categoryBySlug.get(slug),
    districtName: (id, lang) => pick(byId.get(id)?.name, lang),
    townName: (id, lang) => pick(townById.get(id)?.name, lang),
    /** "Kuruwita, Ratnapura" */
    placeOf: (store, lang) => [site.townName(store.townId, lang), site.districtName(store.districtId, lang)].filter((x, i, all) => x && all.indexOf(x) === i).join(', '),
    categoryName: (slug, lang) => pick(categoryBySlug.get(slug)?.name, lang),
    /** Words that fit inside a sentence: "vegetables", "baskets". */
    categoryShort: (slug, lang = 'en') => LOOKS[slug]?.short[lang] ?? (lang === 'en' ? site.categoryName(slug).toLowerCase() : site.categoryName(slug, lang)),
    productsIn: ({ provinceId, districtId, category }) => count((a) => (!provinceId || byId.get(a.districtId)?.provinceId === provinceId) && (!districtId || a.districtId === districtId) && (!category || a.category === category || a.subcategory === category)),
    /** Districts with products. Only these have a page, so Google never finds empty pages. */
    activeDistricts: () => districts.filter((d) => areas.some((a) => a.districtId === d.id)),
    /** Categories first, then subcategories, that have products in this district. */
    topicsOf: (districtId) => {
      const here = areas.filter((a) => a.districtId === districtId)
      return [...new Set([...here.map((a) => a.category), ...here.map((a) => a.subcategory)])].filter((s) => categoryBySlug.has(s))
    },
  }
  return site
}

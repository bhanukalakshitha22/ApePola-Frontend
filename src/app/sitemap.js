import { connection } from 'next/server'
import { getAll, getProducts, getSite, getStores } from '@/lib/api'
import { LANGS, absoluteUrl } from '@/lib/i18n-routing'

// Every indexable page, in all three languages, with hreflang alternates. New products are here within a minute.
// One sitemap holds up to 50,000 addresses. Before that, split it with generateSitemaps.
export default async function sitemap() {
  await connection()
  const entry = (path, priority, changeFrequency = 'weekly', lastModified, langs = LANGS) => ({
    url: absoluteUrl(path, 'en'),
    ...(lastModified && { lastModified }),
    changeFrequency,
    priority,
    alternates: { languages: Object.fromEntries(langs.map((l) => [`${l}-LK`, absoluteUrl(path, l)])) },
  })
  const [site, products, stores] = await Promise.all([getSite(), getAll(getProducts, { sort: 'newest' }), getAll(getStores)])
  return [
    entry('/', 1, 'daily'),
    entry('/shop', 0.8, 'daily'),
    entry('/stores', 0.6),
    entry('/sell', 0.5, 'monthly'),
    entry('/locations', 0.7),
    ...site.activeDistricts().flatMap((d) => [entry(`/${d.slug}`, 0.8), ...site.topicsOf(d.id).map((t) => entry(`/${d.slug}/${t}`, 0.9, 'daily'))]),
    ...site.pages.map((p) => entry(`/pages/${p.slug}`, 0.3, 'yearly', p.publishedAt, LANGS.filter((l) => p.languages.includes(l)))),
    ...stores.map((s) => entry(`/stores/${s.slug}`, 0.6)),
    ...products.map((p) => entry(`/products/${p.slug}`, 0.7, 'daily', p.publishedAt)),
  ]
}

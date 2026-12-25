import { products, sellers, activeDistricts, districtSlug, locationTopicParams } from '@/data/catalog'
import { LANGS, absoluteUrl } from '@/lib/i18n-routing'

// Every indexable page, in all three languages, with hreflang alternates.
export default function sitemap() {
  const now = new Date()
  const entry = (path, priority, changeFrequency = 'weekly') => ({
    url: absoluteUrl(path, 'en'),
    lastModified: now,
    changeFrequency,
    priority,
    alternates: { languages: Object.fromEntries(LANGS.map((l) => [`${l}-LK`, absoluteUrl(path, l)])) },
  })
  return [
    entry('/', 1, 'daily'),
    entry('/shop', 0.8, 'daily'),
    entry('/stores', 0.6),
    entry('/sell', 0.5, 'monthly'),
    entry('/locations', 0.7),
    ...activeDistricts().map((d) => entry(`/${districtSlug(d)}`, 0.8)),
    ...locationTopicParams().map((x) => entry(`/${x.district}/${x.topic}`, 0.9, 'daily')),
    ...sellers.map((s) => entry(`/stores/${s.slug}`, 0.6)),
    ...products.map((p) => entry(`/products/${p.slug}`, 0.7, 'daily')),
  ]
}

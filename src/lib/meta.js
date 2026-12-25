import { alternatesFor, absoluteUrl, ogLocale, LANGS, isLang } from './i18n-routing'
import { BRAND } from './seo'

/** Builds a page's metadata: title, description, canonical + hreflang, Open Graph and robots. */
export function pageMeta({ lang = 'en', path = '/', title, description, index = true, absoluteTitle = false, images }) {
  return {
    title: absoluteTitle ? { absolute: title } : title,
    description,
    alternates: index ? alternatesFor(path, lang) : undefined,
    robots: index ? { index: true, follow: true } : { index: false, follow: true },
    openGraph: {
      type: 'website',
      siteName: BRAND,
      title,
      description,
      url: absoluteUrl(path, lang),
      locale: ogLocale[lang],
      alternateLocale: LANGS.filter((l) => l !== lang).map((l) => ogLocale[l]),
      ...(images && { images }),
    },
    twitter: { card: 'summary_large_image', title, description },
  }
}

export const noindex = { robots: { index: false, follow: false } }

export async function langOf(params) {
  const { lang } = await params
  return isLang(lang) ? lang : 'en'
}

// Language routing shared by server and client code.
// English lives at the root (/ratnapura/vegetables); Sinhala and Tamil are prefixed (/si/…, /ta/…).
export const LANGS = ['en', 'si', 'ta']
export const DEFAULT_LANG = 'en'
export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://apepola.lk'

export const isLang = (x) => LANGS.includes(x)

export function localize(path, lang = DEFAULT_LANG) {
  if (typeof path !== 'string' || !path.startsWith('/') || path.startsWith('//')) return path
  if (lang === DEFAULT_LANG) return path
  return path === '/' ? `/${lang}` : `/${lang}${path}`
}

export function stripLocale(pathname = '/') {
  const m = pathname.match(/^\/(si|ta|en)(?=\/|$)/)
  if (!m) return pathname
  return pathname.slice(m[0].length) || '/'
}

/** Absolute URL for a path in a given language. */
export const absoluteUrl = (path, lang = DEFAULT_LANG) => `${SITE_URL}${localize(path, lang) === '/' ? '' : localize(path, lang)}`

/** Metadata `alternates` block: canonical + hreflang for all three languages. */
export function alternatesFor(path, lang = DEFAULT_LANG) {
  return {
    canonical: absoluteUrl(path, lang),
    languages: {
      'en-LK': absoluteUrl(path, 'en'),
      'si-LK': absoluteUrl(path, 'si'),
      'ta-LK': absoluteUrl(path, 'ta'),
      'x-default': absoluteUrl(path, 'en'),
    },
  }
}

export const ogLocale = { en: 'en_LK', si: 'si_LK', ta: 'ta_LK' }

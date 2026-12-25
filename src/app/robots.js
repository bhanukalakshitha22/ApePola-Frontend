import { SITE_URL } from '@/lib/i18n-routing'

const privatePaths = ['/cart', '/checkout', '/order-success', '/account', '/login', '/register', '/sell/register', '/seller', '/admin', '/delivery']

export default function robots() {
  return {
    rules: [{
      userAgent: '*',
      allow: '/',
      disallow: [...privatePaths, ...privatePaths.map((p) => `/si${p}`), ...privatePaths.map((p) => `/ta${p}`), '/*?*sort=', '/*?*rating='],
    }],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  }
}

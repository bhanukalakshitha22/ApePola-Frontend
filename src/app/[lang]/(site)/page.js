import Home from '@/views/Home'
import { connection } from 'next/server'
import { getHome, getProducts, getSite, getStores } from '@/lib/api'
import { pageMeta, langOf } from '@/lib/meta'
import { siteCopy } from '@/lib/seo'

export async function generateMetadata({ params }) {
  const lang = await langOf(params)
  return pageMeta({ lang, path: '/', title: siteCopy[lang].title, description: siteCopy[lang].description, absoluteTitle: true })
}

export default async function Page() {
  await connection() // the backend is not needed while the website is being built
  const [site, home, popular, newest, stores] = await Promise.all([getSite(), getHome(), getProducts({ sort: 'popular', size: 8 }), getProducts({ sort: 'newest', size: 4 }), getStores({ size: 24 })])
  // Until the administrator chooses featured products, the most popular ones are shown.
  const featured = home.featured.length ? home.featured.slice(0, 8) : popular.items
  return <Home banners={home.banners} featured={featured} newest={newest.items} stores={stores.items} numbers={{ shops: stores.total, products: popular.total, districts: site.activeDistricts().length }} />
}

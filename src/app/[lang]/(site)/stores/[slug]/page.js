import { notFound } from 'next/navigation'
import Storefront from '@/views/Storefront'
import { getProducts, getSite, getStore, getStoreDelivery, getStoreReviews } from '@/lib/api'
import { pageMeta, langOf } from '@/lib/meta'
import { storeJsonLd, breadcrumbJsonLd, storeCopy, crumbLabels, JsonLd } from '@/lib/seo'

export const revalidate = 60
export const generateStaticParams = () => []

const productsOf = (slug) => getProducts({ store: slug, sort: 'popular', size: 24 })
const categoriesOf = (products) => [...new Set(products.items.map((p) => p.category))]

export async function generateMetadata({ params }) {
  const lang = await langOf(params)
  const { slug } = await params
  const s = await getStore(slug)
  if (!s) return {}
  const { title, description } = storeCopy(s, categoriesOf(await productsOf(slug)), await getSite(), lang)
  return pageMeta({ lang, path: `/stores/${s.slug}`, title, description: description.slice(0, 300), absoluteTitle: true, images: s.coverUrl ? [{ url: s.coverUrl, alt: s.name }] : undefined })
}

export default async function Page({ params }) {
  const lang = await langOf(params)
  const { slug } = await params
  const s = await getStore(slug)
  if (!s) notFound()
  const [site, products, delivery, reviews] = await Promise.all([getSite(), productsOf(slug), getStoreDelivery(slug), getStoreReviews(slug)])
  return (
    <>
      <JsonLd data={storeJsonLd(s, delivery, site, lang)} />
      <JsonLd data={breadcrumbJsonLd([[crumbLabels[lang].home, '/'], [crumbLabels[lang].stores, '/stores'], [s.name, `/stores/${s.slug}`]], lang)} />
      <Storefront key={s.id} store={s} categories={categoriesOf(products)} firstProducts={products} delivery={delivery} firstReviews={reviews} />
    </>
  )
}

import { notFound } from 'next/navigation'
import ProductDetail from '@/views/ProductDetail'
import { getCustomOrder, getProduct, getProductReviews, getRelated, getSite } from '@/lib/api'
import { pageMeta, langOf } from '@/lib/meta'
import { pick } from '@/lib/site'
import { productJsonLd, breadcrumbJsonLd, productCopy, crumbLabels, JsonLd } from '@/lib/seo'

// A page is made at the first visit, kept, and made again when it is older than a minute.
// So a new product has its page at once, without building the website again.
export const revalidate = 60
export const generateStaticParams = () => []

export async function generateMetadata({ params }) {
  const lang = await langOf(params)
  const p = await getProduct((await params).slug)
  if (!p) return {}
  const { title, description } = productCopy(p, await getSite(), lang)
  return pageMeta({
    lang,
    path: `/products/${p.slug}`,
    title,
    description: description.slice(0, 300),
    absoluteTitle: true,
    images: p.imageUrl ? [{ url: p.imageUrl, alt: pick(p.name, lang) }] : [{ url: `/api/og/${p.slug}`, width: 1200, height: 630, alt: pick(p.name, lang) }],
  })
}

export default async function Page({ params }) {
  const lang = await langOf(params)
  const { slug } = await params
  const p = await getProduct(slug)
  if (!p) notFound()
  const [site, related, reviews, custom] = await Promise.all([getSite(), getRelated(slug), getProductReviews(slug), getCustomOrder(slug)])
  const d = site.district(p.store.districtId)
  const crumbs = [[crumbLabels[lang].home, '/'], [pick(d.name, lang), `/${d.slug}`], [site.categoryName(p.category, lang), `/${d.slug}/${p.category}`], [pick(p.name, lang), `/products/${p.slug}`]]
  return (
    <>
      <JsonLd data={productJsonLd(p, site, lang)} />
      <JsonLd data={breadcrumbJsonLd(crumbs, lang)} />
      <ProductDetail key={p.id} product={p} related={related.slice(0, 4)} firstReviews={reviews} custom={custom} />
    </>
  )
}

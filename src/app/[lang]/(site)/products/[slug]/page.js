import { notFound } from 'next/navigation'
import ProductDetail from '@/views/ProductDetail'
import { products, productBySlug, sellerById, districtSlug, districtName, categoryName, productName } from '@/data/catalog'
import { LANGS } from '@/lib/i18n-routing'
import { pageMeta, langOf } from '@/lib/meta'
import { productJsonLd, breadcrumbJsonLd, productCopy, crumbLabels, JsonLd } from '@/lib/seo'

export const dynamicParams = false
export const revalidate = 86400 // seasons start and end, so the availability told to Google must be fresh
export function generateStaticParams() {
  return products.map((p) => ({ slug: p.slug }))
}

export async function generateMetadata({ params }) {
  const lang = await langOf(params)
  const p = productBySlug((await params).slug)
  if (!p) return {}
  const { title, description } = productCopy(p, lang)
  return pageMeta({
    lang,
    path: `/products/${p.slug}`,
    title,
    description: description.slice(0, 300),
    absoluteTitle: true,
    images: [{ url: `/api/og/${p.slug}`, width: 1200, height: 630, alt: productName(p, lang) }],
  })
}

export default async function Page({ params }) {
  const lang = await langOf(params)
  const p = productBySlug((await params).slug)
  if (!p) notFound()
  const s = sellerById(p.sellerId)
  const d = districtSlug(s.district)
  const crumbs = [[crumbLabels[lang].home, '/'], [districtName(s.district, lang), `/${d}`], [categoryName(p.category, lang), `/${d}/${p.category}`], [productName(p, lang), `/products/${p.slug}`]]
  return (
    <>
      <JsonLd data={productJsonLd(p, lang)} />
      <JsonLd data={breadcrumbJsonLd(crumbs, lang)} />
      <ProductDetail id={p.id} />
    </>
  )
}

import { notFound } from 'next/navigation'
import { Storefront } from '@/views/Stores'
import { sellers, sellerBySlug } from '@/data/catalog'
import { pageMeta, langOf } from '@/lib/meta'
import { storeJsonLd, breadcrumbJsonLd, storeCopy, crumbLabels, JsonLd } from '@/lib/seo'

export const dynamicParams = false
export function generateStaticParams() {
  return sellers.map((s) => ({ slug: s.slug }))
}

export async function generateMetadata({ params }) {
  const lang = await langOf(params)
  const s = sellerBySlug((await params).slug)
  if (!s) return {}
  const { title, description } = storeCopy(s, lang)
  return pageMeta({ lang, path: `/stores/${s.slug}`, title, description: description.slice(0, 300), absoluteTitle: true })
}

export default async function Page({ params }) {
  const lang = await langOf(params)
  const s = sellerBySlug((await params).slug)
  if (!s) notFound()
  return (
    <>
      <JsonLd data={storeJsonLd(s, lang)} />
      <JsonLd data={breadcrumbJsonLd([[crumbLabels[lang].home, '/'], [crumbLabels[lang].stores, '/stores'], [s.name, `/stores/${s.slug}`]], lang)} />
      <Storefront />
    </>
  )
}

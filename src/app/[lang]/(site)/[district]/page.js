import { notFound } from 'next/navigation'
import { DistrictLanding } from '@/views/LocationLanding'
import { activeDistricts, districtBySlug, districtSlug, sellersInDistrict } from '@/data/catalog'
import { pageMeta, langOf } from '@/lib/meta'
import { districtCopy } from '@/lib/seo'

// Only districts that have sellers get a page — no thin/empty pages for Google.
export const dynamicParams = false
export function generateStaticParams() {
  return activeDistricts().map((d) => ({ district: districtSlug(d) }))
}

export async function generateMetadata({ params }) {
  const lang = await langOf(params)
  const { district } = await params
  const d = districtBySlug(district)
  if (!d) return {}
  const c = districtCopy(d, lang)
  return pageMeta({ lang, path: `/${district}`, title: c.title, description: c.description, absoluteTitle: true })
}

export default async function Page({ params }) {
  const lang = await langOf(params)
  const d = districtBySlug((await params).district)
  if (!d || !sellersInDistrict(d).length) notFound()
  return <DistrictLanding lang={lang} district={d} />
}

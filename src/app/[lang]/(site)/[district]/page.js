import { notFound } from 'next/navigation'
import { DistrictLanding } from '@/views/LocationLanding'
import { districtFacts } from '@/lib/landing'
import { pageMeta, langOf } from '@/lib/meta'
import { districtCopy } from '@/lib/seo'

// Only districts that have products get a page, so there are no empty pages for Google.
// A page is made at the first visit, kept, and made again when it is older than a minute.
export const revalidate = 60
export const generateStaticParams = () => []

export async function generateMetadata({ params }) {
  const lang = await langOf(params)
  const { district } = await params
  const facts = await districtFacts(district)
  if (!facts) return {}
  const c = districtCopy(facts, lang)
  return pageMeta({ lang, path: `/${district}`, title: c.title, description: c.description, absoluteTitle: true })
}

export default async function Page({ params }) {
  const lang = await langOf(params)
  const facts = await districtFacts((await params).district)
  if (!facts) notFound()
  return <DistrictLanding lang={lang} facts={facts} />
}

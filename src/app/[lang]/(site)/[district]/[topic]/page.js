import { notFound } from 'next/navigation'
import { LocationTopicLanding } from '@/views/LocationLanding'
import { districtBySlug, locationTopicParams } from '@/data/catalog'
import { pageMeta, langOf } from '@/lib/meta'
import { landingCopy } from '@/lib/seo'
import { topicBySlug } from '@/data/catalog'

// e.g. /ratnapura/vegetables, /ratnapura/baskets — only combinations that have products.
export const dynamicParams = false
export function generateStaticParams() {
  return locationTopicParams()
}

export async function generateMetadata({ params }) {
  const lang = await langOf(params)
  const { district, topic } = await params
  const d = districtBySlug(district)
  const tp = topicBySlug(topic)
  if (!d || !tp) return {}
  const c = landingCopy(d, tp, lang)
  return pageMeta({ lang, path: `/${district}/${topic}`, title: c.title, description: c.description, absoluteTitle: true })
}

export default async function Page({ params }) {
  const lang = await langOf(params)
  const { district, topic } = await params
  const d = districtBySlug(district)
  if (!d || !locationTopicParams().some((x) => x.district === district && x.topic === topic)) notFound()
  return <LocationTopicLanding lang={lang} district={d} topicSlug={topic} />
}

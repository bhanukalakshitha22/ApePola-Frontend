import { notFound } from 'next/navigation'
import { LocationTopicLanding } from '@/views/LocationLanding'
import { topicFacts } from '@/lib/landing'
import { pageMeta, langOf } from '@/lib/meta'
import { landingCopy } from '@/lib/seo'

// e.g. /ratnapura/vegetables, /ratnapura/baskets: only combinations that have products.
export const revalidate = 60
export const generateStaticParams = () => []

export async function generateMetadata({ params }) {
  const lang = await langOf(params)
  const { district, topic } = await params
  const facts = await topicFacts(district, topic)
  if (!facts) return {}
  const c = landingCopy(facts, lang)
  return pageMeta({ lang, path: `/${district}/${topic}`, title: c.title, description: c.description, absoluteTitle: true })
}

export default async function Page({ params }) {
  const lang = await langOf(params)
  const { district, topic } = await params
  const facts = await topicFacts(district, topic)
  if (!facts) notFound()
  return <LocationTopicLanding lang={lang} facts={facts} />
}

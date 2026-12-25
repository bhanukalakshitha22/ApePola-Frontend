import Home from '@/views/Home'
import { pageMeta, langOf } from '@/lib/meta'
import { siteCopy } from '@/lib/seo'

export async function generateMetadata({ params }) {
  const lang = await langOf(params)
  return pageMeta({ lang, path: '/', title: siteCopy[lang].title, description: siteCopy[lang].description, absoluteTitle: true })
}

export default function Page() {
  return <Home />
}

import { notFound } from 'next/navigation'
import { PlainText } from '@/components/PlainText'
import { getPolicy } from '@/lib/api'
import { langOf, pageMeta } from '@/lib/meta'
import { textParts } from '@/lib/policies'
import { pick } from '@/lib/site'

// A page is made at the first visit, kept, and made again when it is older than a minute.
export const revalidate = 60
export const generateStaticParams = () => []

const dayOf = (d, lang) => new Date(d).toLocaleDateString(`${lang}-LK`, { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Colombo' })

export async function generateMetadata({ params }) {
  const lang = await langOf(params)
  const p = await getPolicy((await params).slug)
  if (!p) return {}
  const first = textParts(pick(p.content, lang)).find((x) => x.type === 'p')?.text.replace(/\s+/g, ' ')
  const written = !!p.content[lang]
  const meta = pageMeta({ lang, path: `/pages/${p.slug}`, title: `${pick(p.title, lang).replace(/\s*[|–-]?\s*ApePola$/, '')} | ApePola`, absoluteTitle: true, description: first?.slice(0, 155), index: written })
  // Google gets only the languages that are really written.
  if (written) meta.alternates.languages = Object.fromEntries(Object.entries(meta.alternates.languages).filter(([l]) => l === 'x-default' || p.content[l.slice(0, 2)]))
  return meta
}

export default async function Page({ params }) {
  const lang = await langOf(params)
  const p = await getPolicy((await params).slug)
  if (!p) notFound()
  const shown = p.content[lang] ? lang : 'en'
  return (
    <article className="container-x max-w-3xl py-10">
      <h1 className="text-3xl font-extrabold text-slate-900">{pick(p.title, lang)}</h1>
      <p className="mb-6 mt-1 text-sm text-slate-500">{{ en: 'Last changed', si: 'අවසන් වරට වෙනස් කළේ', ta: 'கடைசியாக மாற்றியது' }[lang]}: {dayOf(p.publishedAt, lang)}</p>
      {shown !== lang && <p className="mb-6 rounded-xl bg-sun-50 p-3 text-sm">{{ si: 'මෙම පිටුව තවම ඇත්තේ ඉංග්‍රීසියෙන් පමණි.', ta: 'இந்தப் பக்கம் இப்போது ஆங்கிலத்தில் மட்டுமே உள்ளது.' }[lang]}</p>}
      <PlainText text={p.content[shown]} lang={shown} />
    </article>
  )
}

import { LocationsIndex } from '@/views/LocationLanding'
import { connection } from 'next/server'
import { getSite } from '@/lib/api'
import { pageMeta, langOf } from '@/lib/meta'

const titles = { en: 'Shop Local Products by District in Sri Lanka | ApePola', si: 'දිස්ත්‍රික්කය අනුව දේශීය නිෂ්පාදන | අපේ පොළ', ta: 'மாவட்ட வாரியாக உள்ளூர் பொருட்கள் | ApePola' }
const descriptions = { en: 'Find farmers, artisans and home businesses in your district — Ratnapura, Colombo, Kandy, Galle, Badulla and more.', si: 'ඔබේ දිස්ත්‍රික්කයේ ගොවීන්, ශිල්පීන් සහ ගෙදර ව්‍යාපාර සොයා ගන්න.', ta: 'உங்கள் மாவட்டத்திலுள்ள விவசாயிகள் மற்றும் கைவினைஞர்களைக் கண்டறியுங்கள்.' }

export async function generateMetadata({ params }) {
  const lang = await langOf(params)
  return pageMeta({ lang, path: '/locations', title: titles[lang], description: descriptions[lang], absoluteTitle: true })
}

export default async function Page({ params }) {
  const lang = await langOf(params)
  await connection() // the backend is not needed while the website is being built
  return <LocationsIndex lang={lang} site={await getSite()} />
}

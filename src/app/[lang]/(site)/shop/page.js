import Shop from '@/views/Shop'
import { getProducts, getSite } from '@/lib/api'
import { pageMeta, langOf } from '@/lib/meta'

const titles = {"en": "Shop Local Sri Lankan Products – Vegetables, Handicrafts, Batik & Spices | ApePola", "si": "දේශීය නිෂ්පාදන සාප්පුව – එළවළු, අත්කම්, බතික්, කුළුබඩු | අපේ පොළ", "ta": "உள்ளூர் பொருட்கள் கடை – காய்கறிகள், கைவினை, பத்திக், மசாலா | ApePola"}
const descriptions = {"en": "Browse fresh produce, handmade crafts, batik, spices and homemade food from verified entrepreneurs across Sri Lanka. Filter by district and town.", "si": "ලංකාව පුරා තහවුරු කළ ව්‍යවසායකයින්ගෙන් නැවුම් එළවළු, අත්කම්, බතික්, කුළුබඩු සහ ගෙදර හැදූ ආහාර. දිස්ත්‍රික්කය අනුව සොයන්න.", "ta": "இலங்கை முழுவதும் சரிபார்க்கப்பட்ட தொழில்முனைவோரிடமிருந்து காய்கறிகள், கைவினைப் பொருட்கள், பத்திக் மற்றும் மசாலா. மாவட்ட வாரியாக தேடுங்கள்."}

export async function generateMetadata({ params }) {
  const lang = await langOf(params)
  return pageMeta({ lang, path: '/shop', title: titles[lang], description: descriptions[lang], absoluteTitle: true })
}

const SORTS = { popular: 'popular', newest: 'newest', 'price-asc': 'price-low', 'price-desc': 'price-high', rating: 'rating' }
const AVAILABLE = { instock: 'in-stock', order: 'order-ahead', deal: 'on-sale' }

/** The filters are in the address, so the server renders the right products and the visitor can share the list. */
export default async function Page({ searchParams }) {
  const f = await searchParams
  const site = await getSite()
  const number = (x) => (Number(x) > 0 ? Number(x) : null)
  const list = await getProducts({
    q: typeof f.q === 'string' ? f.q.slice(0, 100) : null, category: site.category(f.category)?.slug, store: f.store, provinceId: number(f.province), districtId: site.districtBySlug(String(f.district ?? '').toLowerCase().replace(/\s+/g, '-'))?.id, townId: number(f.town),
    maxPrice: number(f.max), minRating: number(f.rating), availability: AVAILABLE[f.avail], sort: SORTS[f.sort] ?? 'popular', page: Math.max(1, Number.parseInt(f.page) || 1), size: 24,
  })
  return <Shop list={list} />
}

import { Stores } from '@/views/Stores'
import { pageMeta, langOf } from '@/lib/meta'

const titles = {"en": "Local Entrepreneurs & Stores in Sri Lanka | ApePola", "si": "දේශීය ව්‍යවසායකයින් සහ වෙළඳසැල් | අපේ පොළ", "ta": "உள்ளூர் தொழில்முனைவோர் & கடைகள் | ApePola"}
const descriptions = {"en": "Meet the verified farmers, artisans, home kitchens and small producers selling on ApePola — by district and town.", "si": "අපේ පොළේ විකුණන තහවුරු කළ ගොවීන්, ශිල්පීන් සහ ගෙදර ව්‍යාපාර හඳුනා ගන්න.", "ta": "ApePola இல் விற்கும் சரிபார்க்கப்பட்ட விவசாயிகள், கைவினைஞர்கள் மற்றும் வீட்டு வணிகங்களைச் சந்திக்கவும்."}

export async function generateMetadata({ params }) {
  const lang = await langOf(params)
  return pageMeta({ lang, path: '/stores', title: titles[lang], description: descriptions[lang], absoluteTitle: true })
}

export default function Page() {
  return <Stores />
}

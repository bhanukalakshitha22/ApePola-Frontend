import { SellLanding } from '@/views/Sell'
import { getPlans } from '@/lib/api'
import { pageMeta, langOf } from '@/lib/meta'

const titles = {"en": "Sell Online with ApePola – Free Store for Sri Lankan Farmers & Entrepreneurs", "si": "අපේ පොළේ විකුණන්න – ගොවීන්ට සහ ස්වයං රැකියා කරුවන්ට නොමිලේ වෙළඳසැලක්", "ta": "ApePola இல் விற்பனை செய்யுங்கள் – விவசாயிகளுக்கு இலவச ஆன்லைன் கடை"}
const descriptions = {"en": "Open your free online store in minutes. Reach customers islandwide, deliver yourself, use a courier or offer pickup. Pay only a small commission on sales.", "si": "මිනිත්තු කිහිපයකින් නොමිලේ ඔබේ වෙළඳසැල අරඹන්න. දිවයින පුරා පාරිභෝගිකයින්. විකුණුම් මත පමණක් කුඩා කොමිස් මුදලක්.", "ta": "சில நிமிடங்களில் உங்கள் இலவச ஆன்லைன் கடையைத் திறக்கவும். நாடு முழுவதும் வாடிக்கையாளர்கள். விற்பனையில் மட்டும் சிறிய கமிஷன்."}

export async function generateMetadata({ params }) {
  const lang = await langOf(params)
  return pageMeta({ lang, path: '/sell', title: titles[lang], description: descriptions[lang], absoluteTitle: true })
}

export default async function Page() {
  return <SellLanding plans={await getPlans()} />
}

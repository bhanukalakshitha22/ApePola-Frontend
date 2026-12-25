import { Plus_Jakarta_Sans, Noto_Sans_Sinhala, Noto_Sans_Tamil } from 'next/font/google'
import { AppProvider } from '@/context/AppContext'
import { ReviewsProvider } from '@/context/ReviewsContext'
import { VerificationProvider } from '@/context/VerificationContext'
import { CustomOrdersProvider } from '@/context/CustomOrdersContext'
import { B2BProvider } from '@/context/B2BContext'
import { LANGS, SITE_URL } from '@/lib/i18n-routing'
import { siteCopy, organizationJsonLd, websiteJsonLd, JsonLd } from '@/lib/seo'
import { langOf } from '@/lib/meta'
import '../globals.css'

const jakarta = Plus_Jakarta_Sans({ subsets: ['latin'], variable: '--font-jakarta', display: 'swap' })
const sinhala = Noto_Sans_Sinhala({ subsets: ['sinhala'], variable: '--font-sinhala', display: 'swap' })
const tamil = Noto_Sans_Tamil({ subsets: ['tamil'], variable: '--font-tamil', display: 'swap' })

export const dynamicParams = false
export function generateStaticParams() {
  return LANGS.map((lang) => ({ lang }))
}

export async function generateMetadata({ params }) {
  const lang = await langOf(params)
  return {
    metadataBase: new URL(SITE_URL),
    title: { default: siteCopy[lang].title, template: '%s' },
    description: siteCopy[lang].description,
    applicationName: 'ApePola',
    keywords: ['ApePola', 'අපේ පොළ', 'Sri Lanka online marketplace', 'local products Sri Lanka', 'buy from farmers Sri Lanka'],
    formatDetection: { telephone: false },
    verification: { google: process.env.GOOGLE_SITE_VERIFICATION },
  }
}

export const viewport = { themeColor: '#15803d' }

export default async function RootLayout({ children, params }) {
  const lang = await langOf(params)
  return (
    <html lang={`${lang}-LK`} className={`${jakarta.variable} ${sinhala.variable} ${tamil.variable}`}>
      <body className="bg-white font-sans text-slate-800 antialiased">
        <JsonLd data={organizationJsonLd} />
        <JsonLd data={websiteJsonLd} />
        <AppProvider lang={lang}><ReviewsProvider><VerificationProvider><B2BProvider><CustomOrdersProvider>{children}</CustomOrdersProvider></B2BProvider></VerificationProvider></ReviewsProvider></AppProvider>
      </body>
    </html>
  )
}

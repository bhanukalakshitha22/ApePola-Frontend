import { SellerShell } from '@/components/portals'
import { SiteData } from '@/components/SiteData'
import { getSiteDataOrEmpty } from '@/lib/api'

// Private dashboards: never indexed.
export const metadata = { title: 'Entrepreneur portal | ApePola', robots: { index: false, follow: false } }
export const revalidate = 60 // the names of the districts

export default async function Layout({ children }) {
  return <SiteData data={await getSiteDataOrEmpty()}><SellerShell>{children}</SellerShell></SiteData>
}

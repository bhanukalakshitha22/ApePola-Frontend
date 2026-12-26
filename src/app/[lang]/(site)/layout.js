import Layout from '@/components/Layout'
import { SiteData } from '@/components/SiteData'
import { getSiteDataOrEmpty } from '@/lib/api'

export const revalidate = 60 // pages without products, such as /sell, still have the menu of categories and districts

export default async function SiteLayout({ children }) {
  return <SiteData data={await getSiteDataOrEmpty()}><Layout>{children}</Layout></SiteData>
}

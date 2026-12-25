import { SellerShell } from '@/components/portals'

// Private dashboards: never indexed.
export const metadata = { title: 'Entrepreneur portal | ApePola', robots: { index: false, follow: false } }

export default function Layout({ children }) {
  return <SellerShell>{children}</SellerShell>
}

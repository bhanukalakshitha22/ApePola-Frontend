import { CourierShell } from '@/components/portals'

// Private dashboards: never indexed.
export const metadata = { title: 'Courier partner portal | ApePola', robots: { index: false, follow: false } }

export default function Layout({ children }) {
  return <CourierShell>{children}</CourierShell>
}

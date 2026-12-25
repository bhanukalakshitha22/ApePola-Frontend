import { AdminShell } from '@/components/portals'

// Private dashboards: never indexed.
export const metadata = { title: 'Administration | ApePola', robots: { index: false, follow: false } }

export default function Layout({ children }) {
  return <AdminShell>{children}</AdminShell>
}

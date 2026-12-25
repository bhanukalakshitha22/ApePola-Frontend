import { AccountLayout } from '@/views/Account'

export const metadata = { title: 'My account | ApePola', robots: { index: false, follow: false } }

export default function Layout({ children }) {
  return <AccountLayout>{children}</AccountLayout>
}

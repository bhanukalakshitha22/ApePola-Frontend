import { Suspense } from 'react'
import Auth from '@/views/Auth'

export const metadata = { title: 'Sign in | ApePola', robots: { index: false, follow: true } }

export default function Page() {
  return <Suspense><Auth mode="login" /></Suspense>
}

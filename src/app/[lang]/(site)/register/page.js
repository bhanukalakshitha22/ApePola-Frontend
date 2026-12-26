import { Suspense } from 'react'
import Auth from '@/views/Auth'

export const metadata = { title: 'Create an account | ApePola', robots: { index: false, follow: true } }

export default function Page() {
  return <Suspense><Auth mode="register" /></Suspense>
}

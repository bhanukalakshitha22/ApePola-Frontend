import { Suspense } from 'react'
import Checkout from '@/views/Checkout'

export const metadata = { title: 'Checkout | ApePola', robots: { index: false, follow: true } }

export default function Page() {
  return <Suspense><Checkout /></Suspense>
}

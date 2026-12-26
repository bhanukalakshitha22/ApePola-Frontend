import { Suspense } from 'react'
import CustomCheckout from '@/views/CustomCheckout'

export const metadata = { title: 'Checkout | ApePola', robots: { index: false, follow: true } }

export default function Page() {
  return <Suspense><CustomCheckout /></Suspense>
}

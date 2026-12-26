import { Suspense } from 'react'
import { SellerApplication } from '@/views/SellerApplication'

export const metadata = { title: 'Open your shop | ApePola', robots: { index: false, follow: true } }

export default function Page() {
  return <Suspense><SellerApplication /></Suspense>
}

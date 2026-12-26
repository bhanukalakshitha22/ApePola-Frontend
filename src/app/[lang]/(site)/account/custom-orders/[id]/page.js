import { Suspense } from 'react'
import { MyCustomOrder } from '@/views/CustomOrders'

export default function Page() {
  return <Suspense><MyCustomOrder /></Suspense>
}

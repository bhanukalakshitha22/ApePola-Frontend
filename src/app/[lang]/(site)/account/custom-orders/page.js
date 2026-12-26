import { Suspense } from 'react'
import { MyCustomOrders } from '@/views/CustomOrders'

export default function Page() {
  return <Suspense><MyCustomOrders /></Suspense>
}

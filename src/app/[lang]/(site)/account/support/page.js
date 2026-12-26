import { Suspense } from 'react'
import { Tickets } from '@/views/Support'

export default function Page() {
  return <Suspense><Tickets home="/account/support" /></Suspense>
}

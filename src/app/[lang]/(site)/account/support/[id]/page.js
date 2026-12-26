import { Suspense } from 'react'
import { Ticket } from '@/views/Support'

export default function Page() {
  return <Suspense><Ticket home="/account/support" /></Suspense>
}

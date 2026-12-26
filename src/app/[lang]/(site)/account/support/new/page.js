import { Suspense } from 'react'
import { NewTicket } from '@/views/Support'

export default function Page() {
  return <Suspense><NewTicket home="/account/support" /></Suspense>
}

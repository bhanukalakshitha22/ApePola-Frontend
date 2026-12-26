import { Suspense } from 'react'
import { AdminAudit } from '@/views/admin/AuditLog'

export default function Page() {
  return <Suspense><AdminAudit /></Suspense>
}

import { Suspense } from 'react'
import { Business } from '@/views/b2b/Businesses'

export default async function Page({ params }) {
  const { id } = await params
  return <Suspense><Business id={id} /></Suspense>
}

import { Suspense } from 'react'
import { Messages } from '@/views/b2b/Messages'

export default async function Page({ params }) {
  const { id } = await params
  return <Suspense><Messages id={id} /></Suspense>
}

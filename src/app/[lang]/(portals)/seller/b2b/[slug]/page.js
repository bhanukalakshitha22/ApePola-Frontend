import { B2BProfile } from '@/views/b2b/B2B'

export default async function Page({ params }) {
  const { slug } = await params
  return <B2BProfile slug={slug} />
}

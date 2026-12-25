import { B2BMessages } from '@/views/b2b/B2B'

export default async function Page({ params }) {
  const { id } = await params
  return <B2BMessages id={id} />
}

import { AdminReviews } from '@/views/admin/Reviews'

export default async function Page({ searchParams }) {
  const { type } = await searchParams
  return <AdminReviews initialType={type === 'b2b' ? 'b2b' : 'b2c'} />
}

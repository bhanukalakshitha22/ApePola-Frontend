import { getStoreByQr } from '@/lib/api'

// Shop QR codes point here, not at the shop's own address, so a printed code
// still works after the entrepreneur renames the shop. The redirect must stay temporary (307).
export async function GET(_request, { params }) {
  const store = await getStoreByQr((await params).id).catch(() => null)
  return new Response(null, { status: 307, headers: { Location: store?.slug ? `/stores/${store.slug}` : '/stores' } })
}

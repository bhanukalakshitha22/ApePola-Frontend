import { sellerById } from '@/data/catalog'

// Shop QR codes point here, not at the shop's own address, so a printed code
// still works after the entrepreneur renames the shop. The redirect must stay temporary (307).
export async function GET(_request, { params }) {
  const seller = sellerById((await params).id)
  return new Response(null, { status: 307, headers: { Location: seller ? `/stores/${seller.slug}` : '/stores' } })
}

import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { ImageResponse } from 'next/og'
import { productBySlug, sellerById, effectivePrice } from '@/data/catalog'

const size = { width: 1200, height: 630 }

// Social/search preview card until real product photos are uploaded.
export async function GET(request, { params }) {
  const { slug } = await params
  const p = productBySlug(slug)
  const s = p && sellerById(p.sellerId)
  const logo = `data:image/svg+xml;base64,${await readFile(join(process.cwd(), 'public/logo-light.svg'), 'base64')}`
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', padding: 64, background: 'linear-gradient(135deg, #14532d 0%, #15803d 60%, #facc15 140%)', color: 'white', fontFamily: 'sans-serif' }}>
        <img src={logo} width={340} height={70} />
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <div style={{ fontSize: 72, fontWeight: 800, lineHeight: 1.1 }}>{p?.name ?? 'Local products'}</div>
          <div style={{ marginTop: 20, fontSize: 34, opacity: 0.9 }}>{s ? `${s.name} · ${s.town}, ${s.district}` : 'Our marketplace'}</div>
        </div>
        <div style={{ display: 'flex', fontSize: 44, fontWeight: 800, color: '#fde047' }}>{p ? `Rs. ${effectivePrice(p).toLocaleString('en-LK')} / ${p.unit}` : ''}</div>
      </div>
    ),
    { ...size, headers: { 'Cache-Control': 'public, max-age=86400, immutable' } },
  )
}

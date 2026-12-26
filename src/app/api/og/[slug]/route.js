import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { ImageResponse } from 'next/og'
import { getProduct, getSite } from '@/lib/api'
import { rs } from '@/lib/product'
import { pick } from '@/lib/site'

const size = { width: 1200, height: 630 }

// Social/search preview card for a product without a photo.
export async function GET(request, { params }) {
  const { slug } = await params
  const [p, site] = await Promise.all([getProduct(slug), getSite()]).catch(() => [])
  const s = p?.store
  // The picture has only Latin letters, so it uses the English name when there is one.
  const name = pick(p?.name)
  const logo = `data:image/svg+xml;base64,${await readFile(join(process.cwd(), 'public/logo-light.svg'), 'base64')}`
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', padding: 64, background: 'linear-gradient(135deg, #14532d 0%, #15803d 60%, #facc15 140%)', color: 'white', fontFamily: 'sans-serif' }}>
        <img src={logo} width={340} height={70} />
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <div style={{ fontSize: 72, fontWeight: 800, lineHeight: 1.1 }}>{name || 'Local products'}</div>
          <div style={{ marginTop: 20, fontSize: 34, opacity: 0.9 }}>{s ? `${s.name} · ${site.placeOf(s)}` : 'Our marketplace'}</div>
        </div>
        <div style={{ display: 'flex', fontSize: 44, fontWeight: 800, color: '#fde047' }}>{p ? `${rs(p.fromPrice)} / ${p.unit}` : ''}</div>
      </div>
    ),
    { ...size, headers: { 'Cache-Control': 'public, max-age=3600' } },
  )
}

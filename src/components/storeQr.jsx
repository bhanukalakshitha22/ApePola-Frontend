'use client'
// The unique QR code of an entrepreneur's storefront.
import { useMemo } from 'react'
import qrcode from 'qrcode-generator'
import { Copy, Download, FileImage } from 'lucide-react'
import { useApp } from '@/context/AppContext'
import { SITE_URL } from '@/lib/i18n-routing'
import { Modal } from '@/components/ui'

/** Permanent address behind the code. It redirects to the shop (see app/q/[id]). */
export const qrLink = (seller) => `${SITE_URL}/q/${seller.id}`
export const storeLink = (seller) => `${SITE_URL}/stores/${seller.slug}`

const QUIET = 4 // empty border that scanners need, in squares

function qrSquares(text) {
  const qr = qrcode(0, 'M')
  qr.addData(text)
  qr.make()
  const n = qr.getModuleCount()
  const dark = []
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (qr.isDark(y, x)) dark.push([x + QUIET, y + QUIET])
  return { size: n + QUIET * 2, dark }
}

export function StoreQr({ seller, className = 'w-44' }) {
  const { size, dark } = useMemo(() => qrSquares(qrLink(seller)), [seller])
  return (
    <svg role="img" aria-label={`QR code of ${seller.name}`} viewBox={`0 0 ${size} ${size}`} shapeRendering="crispEdges" className={`aspect-square rounded-xl bg-white ring-1 ring-slate-200 ${className}`}>
      <path fill="#000" d={dark.map(([x, y]) => `M${x} ${y}h1v1h-1z`).join('')} />
    </svg>
  )
}

/** Draws the code with whole pixels per square, so it stays sharp. Returns the drawn width. */
function drawQr(ctx, seller, centreX, top, maxWidth) {
  const { size, dark } = qrSquares(qrLink(seller))
  const px = Math.floor(maxWidth / size)
  const left = Math.round(centreX - (px * size) / 2)
  ctx.fillStyle = '#fff'
  ctx.fillRect(left, top, px * size, px * size)
  ctx.fillStyle = '#000'
  for (const [x, y] of dark) ctx.fillRect(left + x * px, top + y * px, px, px)
  return px * size
}

function newCanvas(width, height) {
  const canvas = Object.assign(document.createElement('canvas'), { width, height })
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = '#fff'
  ctx.fillRect(0, 0, width, height)
  return [canvas, ctx]
}

async function savePng(canvas, name) {
  const blob = await new Promise((done) => canvas.toBlob(done, 'image/png'))
  const url = URL.createObjectURL(blob)
  Object.assign(document.createElement('a'), { href: url, download: name }).click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

const loadImage = (src) => new Promise((done, fail) => { Object.assign(new Image(), { onload() { done(this) }, onerror: fail, src }) })

/** A5 poster at 300 dpi for the shop counter, a pola stall or product packs. */
async function posterCanvas(seller) {
  const [W, H] = [1748, 2480]
  const [canvas, ctx] = newCanvas(W, H)
  const font = getComputedStyle(document.body).fontFamily
  const text = (value, y, size, color, weight = 700) => {
    let s = size
    do ctx.font = `${weight} ${s}px ${font}`; while (ctx.measureText(value).width > W - 200 && (s -= 4) > 30)
    ctx.fillStyle = color
    ctx.fillText(value, W / 2, y)
  }
  ctx.textAlign = 'center'
  const logo = await loadImage('/logo.svg')
  ctx.drawImage(logo, (W - 850) / 2, 130, 850, (850 * 113) / 549)
  text(seller.name, 500, 120, '#14532d', 800)
  text(`${seller.town}, ${seller.district}`, 590, 56, '#475569', 500)
  ctx.fillStyle = '#facc15'
  ctx.beginPath()
  ctx.roundRect(W / 2 - 620, 680, 1240, 1240, 60)
  ctx.fill()
  const qr = 1160
  ctx.fillStyle = '#fff'
  ctx.fillRect(W / 2 - qr / 2, 720, qr, qr)
  const { size } = qrSquares(qrLink(seller))
  const drawn = Math.floor(qr / size) * size
  drawQr(ctx, seller, W / 2, 720 + Math.round((qr - drawn) / 2), qr)
  text('Scan to visit our online shop', 2050, 76, '#14532d')
  text('අපේ ඔන්ලයින් වෙළඳසැලට පිවිසීමට ස්කෑන් කරන්න', 2150, 60, '#14532d')
  text('எங்கள் ஆன்லைன் கடையைப் பார்க்க ஸ்கேன் செய்யுங்கள்', 2240, 60, '#14532d')
  text(storeLink(seller).replace(/^https?:\/\//, ''), 2370, 48, '#475569', 500)
  return canvas
}

function useQrActions(seller) {
  const { toast } = useApp()
  const attempt = (work, done) => async () => { try { await work(); toast(done) } catch { toast('That did not work. Please try again.', 'error') } }
  return {
    copy: attempt(() => navigator.clipboard.writeText(storeLink(seller)), 'Link copied'),
    downloadQr: attempt(async () => {
      const [canvas, ctx] = newCanvas(1200, 1200)
      const { size } = qrSquares(qrLink(seller))
      drawQr(ctx, seller, 600, Math.round((1200 - Math.floor(1200 / size) * size) / 2), 1200)
      await savePng(canvas, `${seller.slug}-qr.png`)
    }, 'QR code downloaded'),
    downloadPoster: attempt(async () => savePng(await posterCanvas(seller), `${seller.slug}-poster.png`), 'Poster downloaded'),
  }
}

/** Entrepreneur portal: my code, with files to print. */
export function MyStoreQr({ seller }) {
  const { downloadQr, downloadPoster } = useQrActions(seller)
  return (
    <div className="card p-6">
      <h3 className="font-bold">My shop QR code</h3>
      <p className="mt-1 text-xs text-slate-500">Customers scan it with a phone camera to open your shop. Put it on your counter, stall, packs or business card.</p>
      <StoreQr seller={seller} className="mx-auto mt-4 w-48" />
      <div className="mt-4 grid grid-cols-2 gap-2">
        <button className="btn-outline text-xs" onClick={downloadQr}><Download size={14} /> QR code</button>
        <button className="btn-primary text-xs" onClick={downloadPoster}><FileImage size={14} /> A5 poster</button>
      </div>
      <p className="mt-3 text-xs text-slate-500">This code is only for your shop and never changes, even if you rename the shop.</p>
    </div>
  )
}

/** Public shop page: show the code to someone nearby, or copy the link. */
export function ShareStoreModal({ seller, onClose }) {
  const { copy } = useQrActions(seller)
  return (
    <Modal open onClose={onClose} title={`Share ${seller.name}`}>
      <StoreQr seller={seller} className="mx-auto w-56" />
      <p className="mt-3 text-center text-sm text-slate-500">Scan with a phone camera to open this shop.</p>
      <div className="mt-4 flex items-center gap-2 rounded-xl bg-brand-50 p-3 text-sm text-brand-800"><span className="min-w-0 flex-1 truncate">{storeLink(seller)}</span><button className="btn-primary px-3 py-1.5 text-xs" onClick={copy}><Copy size={14} /> Copy link</button></div>
    </Modal>
  )
}

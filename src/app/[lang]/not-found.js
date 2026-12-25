import NextLink from 'next/link'

export const metadata = { title: 'Page not found | ApePola', robots: { index: false } }

export default function NotFound() {
  return (
    <div className="grid min-h-screen place-items-center bg-brand-50 p-6 text-center">
      <div>
        <div className="text-6xl">🌱</div>
        <h1 className="mt-4 text-3xl font-extrabold text-brand-900">This page isn't here</h1>
        <p className="mt-2 text-slate-600">It may have moved. Try the shop or browse by district.</p>
        <div className="mt-6 flex justify-center gap-3">
          <NextLink href="/shop" className="btn-primary">Go to shop</NextLink>
          <NextLink href="/locations" className="btn-outline">Shop by district</NextLink>
        </div>
      </div>
    </div>
  )
}

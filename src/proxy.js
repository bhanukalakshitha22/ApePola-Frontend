import { NextResponse } from 'next/server'

// English is served without a prefix (/ratnapura/baskets); Sinhala and Tamil at /si/… and /ta/….
// Internally every page lives under app/[lang], so un-prefixed URLs are rewritten to /en/….
export function proxy(request) {
  const { pathname } = request.nextUrl

  // /en/… is a duplicate of the un-prefixed English URL: send a permanent redirect.
  if (pathname === '/en' || pathname.startsWith('/en/')) {
    const url = request.nextUrl.clone()
    url.pathname = pathname.slice(3) || '/'
    return NextResponse.redirect(url, 308)
  }
  if (/^\/(si|ta)(\/|$)/.test(pathname)) return NextResponse.next()

  const url = request.nextUrl.clone()
  url.pathname = `/en${pathname === '/' ? '' : pathname}`
  return NextResponse.rewrite(url)
}

export const config = {
  // Skip Next internals, shop QR links (/q/…), metadata files and anything with a file extension.
  matcher: ['/((?!_next|api|q/|sitemap.xml|robots.txt|icon.svg|favicon.ico|.*\\..*).*)'],
}

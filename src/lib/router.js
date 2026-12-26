'use client'
// Thin compatibility layer: keeps the react-router style API the views were
// written with (Link `to`, NavLink, useNavigate, useSearchParams tuple…) on top
// of Next.js navigation, and adds the language prefix (/si, /ta) to every link.
import NextLink from 'next/link'
import { useParams as useNextParams, usePathname, useRouter, useSearchParams as useNextSearchParams } from 'next/navigation'
import { useCallback } from 'react'
import { localize, stripLocale, DEFAULT_LANG } from './i18n-routing'

export { localize, stripLocale }

export function useLang() {
  const p = useNextParams()
  return p?.lang ?? DEFAULT_LANG
}

export function Link({ to, href, ...rest }) {
  const lang = useLang()
  return <NextLink href={localize(to ?? href, lang)} {...rest} />
}

export function NavLink({ to, end, className, children, ...rest }) {
  const lang = useLang()
  const pathname = stripLocale(usePathname() || '/')
  const isActive = end ? pathname === to : pathname === to || pathname.startsWith(`${to}/`)
  const cls = typeof className === 'function' ? className({ isActive }) : className
  return <NextLink href={localize(to, lang)} className={cls} {...rest}>{children}</NextLink>
}

export function useNavigate() {
  const router = useRouter()
  const lang = useLang()
  return useCallback((to, { replace } = {}) => router[replace ? 'replace' : 'push'](localize(to, lang)), [router, lang])
}

export function useParams() {
  return useNextParams() || {}
}

export function useLocation() {
  return { pathname: stripLocale(usePathname() || '/') }
}

/** react-router style [params, setParams] tuple. Wrap the caller in <Suspense>. */
export function useSearchParams() {
  const params = useNextSearchParams()
  const router = useRouter()
  const pathname = usePathname()
  const setParams = useCallback(
    (next) => {
      const qs = new URLSearchParams(next).toString()
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false })
    },
    [router, pathname],
  )
  return [new URLSearchParams(params?.toString() ?? ''), setParams]
}

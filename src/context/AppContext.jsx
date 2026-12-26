'use client'
import { createContext, useCallback, useContext, useState } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import { useSelector } from 'react-redux'
import { skipToken } from '@reduxjs/toolkit/query/react'
import { localize, stripLocale } from '@/lib/i18n-routing'
import { strings } from '@/i18n'
import { useMeQuery } from '@/store/api'

const AppContext = createContext(null)

// The language, the person and the short messages. Real data is in lib/api.js and store/.
export function AppProvider({ children, lang = 'en' }) {
  const router = useRouter()
  const pathname = usePathname()
  // Language lives in the URL (/si/…, /ta/…) so each language is a separate, indexable page.
  const setLang = useCallback((l) => {
    document.cookie = `gh.lang=${l}; path=/; max-age=31536000; samesite=lax`
    router.push(localize(stripLocale(pathname || '/'), l) + window.location.search)
  }, [router, pathname])
  /** The person who is logged in, from the backend. Null for a visitor, and until the answer is here. */
  const loggedIn = useSelector((s) => s.session.status === 'user')
  const me = useMeQuery(loggedIn ? undefined : skipToken).data
  const user = loggedIn && me ? me : null
  const [toasts, setToasts] = useState([])

  const t = useCallback((key) => strings[lang]?.[key] ?? strings.en[key] ?? key, [lang])

  const toast = useCallback((message, tone = 'success') => {
    const id = Math.random().toString(36).slice(2)
    setToasts((x) => [...x, { id, message, tone }])
    setTimeout(() => setToasts((x) => x.filter((y) => y.id !== id)), 2800)
  }, [])

  const value = { lang, setLang, t, user, toast, toasts }
  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

export const useApp = () => useContext(AppContext)

export const money = (n) => `Rs. ${Math.round(n).toLocaleString('en-LK')}`
export const fmtDate = (d, withTime = false) =>
  new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', ...(withTime ? { hour: '2-digit', minute: '2-digit' } : {}) })

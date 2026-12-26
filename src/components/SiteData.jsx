'use client'
import { createContext, useContext, useMemo } from 'react'
import { makeSite } from '@/lib/site'

const SiteContext = createContext(null)
/** Gives the places and categories, which the server read once, to all parts of a page. */
export function SiteData({ data, children }) {
  const site = useMemo(() => makeSite(data), [data])
  return <SiteContext.Provider value={site}>{children}</SiteContext.Provider>
}
export const useSite = () => useContext(SiteContext)

'use client'
import { useSite } from '@/components/SiteData'
import { Link } from '@/lib/router'

/** Shows nothing while the page is not written yet. */
export const ReadMore = ({ slug }) => useSite().page(slug) && <PolicyLink slug={slug}>Read the full text</PolicyLink>

/** A link in a new tab, so nobody loses a form. Only words while the page is not written yet. */
export function PolicyLink({ slug, children }) {
  return useSite().page(slug) ? <Link to={`/pages/${slug}`} target="_blank" className="font-semibold text-brand-700 underline">{children}</Link> : children
}

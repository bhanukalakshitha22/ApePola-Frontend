'use client'
// FR-14 customer (B2C) reviews: writing, seller replies, reports and admin moderation.
// Business (B2B) reviews live in B2BContext; the two never mix. Persisted in the browser for the demo.
import { createContext, useCallback, useContext, useMemo } from 'react'
import { usePersistent, useApp } from './AppContext'
import { products, productsBySeller, productById, reviewStats, reviews as seedReviews, reviewReports as seedReports } from '@/data/catalog'

const ReviewsContext = createContext(null)
const now = () => new Date().toISOString()
const uid = (p) => `${p}${Math.random().toString(36).slice(2, 8)}`
const ADMIN = 'admin.dilani'
/** "Ishara Dissanayake" is shown publicly as "Ishara D." */
const publicName = (name) => { const [first, ...rest] = (name || 'Customer').trim().split(/\s+/); return rest.length ? `${first} ${rest.at(-1)[0]}.` : first }

export function ReviewsProvider({ children }) {
  const { user, toast } = useApp()
  const [reviews, setReviews] = usePersistent('gh.reviews', seedReviews)
  const [reports, setReports] = usePersistent('gh.reviewReports', seedReports)
  const [log, setLog] = usePersistent('gh.moderationLog', [])

  const visible = useMemo(() => reviews.filter((r) => !r.hidden).sort((a, b) => b.at.localeCompare(a.at)), [reviews])
  const productStats = useMemo(() => Object.fromEntries(products.map((p) => [p.id, reviewStats([p], visible)])), [visible])

  const reviewsOfProduct = useCallback((id) => visible.filter((r) => r.productId === id), [visible])
  const reviewsOfStore = useCallback((id) => visible.filter((r) => r.sellerId === id), [visible])
  const statsOfProduct = useCallback((id) => productStats[id] ?? reviewStats([], []), [productStats])
  const statsOfStore = useCallback((id) => reviewStats(productsBySeller(id), visible), [visible])

  // ---- customer ----
  const myReviews = useMemo(() => reviews.filter((r) => r.by === 'me'), [reviews])
  /** My review of a product in one suborder, also when it was hidden: only one is allowed per purchase. */
  const myReviewOf = useCallback((suborderId, productId) => myReviews.find((r) => r.orderId === suborderId && r.productId === productId), [myReviews])
  const addReview = useCallback((suborder, productId, { rating, text }) => {
    if (!['Delivered', 'Collected'].includes(suborder.status) || myReviewOf(suborder.id, productId)) return false
    setReviews((l) => [{ id: uid('cr'), productId, sellerId: productById(productId).sellerId, orderId: suborder.id, by: 'me', user: publicName(user?.name), rating, text, at: now(), reply: null, hidden: null }, ...l])
    toast('Thanks! Your review is published.')
    return true
  }, [myReviewOf, setReviews, toast, user])

  // ---- seller ----
  const replyReview = useCallback((id, text) => {
    setReviews((l) => l.map((r) => (r.id === id && !r.reply ? { ...r, reply: { text, at: now() } } : r)))
    toast('Reply posted')
  }, [setReviews, toast])

  // ---- anyone signed in ----
  const reportReview = useCallback((id, reason, details, reporter) => {
    if (reports.some((r) => r.reviewId === id && r.reporter === reporter && r.status === 'Open')) return toast('You already reported this review. Our team is checking it.')
    setReports((l) => [{ id: uid('RV-'), reviewId: id, reporter, reason, details, at: now(), status: 'Open' }, ...l])
    toast('Review reported to our team')
  }, [reports, setReports, toast])

  // ---- admin ----
  /** Adds a line to the audit log. `area` is 'reviews' (customer and B2B) or 'verification'. */
  const record = useCallback((action, area = 'reviews') => setLog((l) => [{ at: now(), who: ADMIN, action, area }, ...l]), [setLog])
  /** `hidden` is { reason, note, by, at }, or null to show the review again. */
  const setReviewHidden = useCallback((id, hidden) => setReviews((l) => l.map((r) => (r.id === id ? { ...r, hidden } : r))), [setReviews])
  const resolveReviewReports = useCallback((id, status) => setReports((l) => l.map((r) => (r.reviewId === id && r.status === 'Open' ? { ...r, status } : r))), [setReports])

  const value = {
    reviews, reports, log, myReviews, reviewsOfProduct, reviewsOfStore, statsOfProduct, statsOfStore,
    myReviewOf, addReview, replyReview, reportReview, record, setReviewHidden, resolveReviewReports, admin: ADMIN,
  }
  return <ReviewsContext.Provider value={value}>{children}</ReviewsContext.Provider>
}

export const useReviews = () => useContext(ReviewsContext)

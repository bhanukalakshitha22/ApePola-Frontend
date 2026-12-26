'use client'
// What waits for a member of staff, for the menu, the bell and the overview. Each part is asked only when the person has the role for it.
import { skipToken } from '@reduxjs/toolkit/query/react'
import { NEWS } from '@/components/order'
import { fmtDate, useApp } from '@/context/AppContext'
import { rs } from '@/lib/product'
import { useAllRefundsQuery, useAllReviewsQuery, useCourierClaimsQuery, usePayoutsQuery, useProductChecksQuery, useSellersQuery, useShopAccountsQuery, useSlipsQuery, useStaffReturnsQuery, useStaffTicketsQuery } from '@/store/api'
import { useBusinessReportsQuery } from '@/store/wholesale'

/** `work` has a number for each part, or undefined when it is not this person's work or not here yet. */
export function useStaffWork() {
  const { user } = useApp()
  const finance = !!user?.roles.includes('finance')
  const { data } = useSlipsQuery(finance ? { status: 'waiting', page: 1, size: 5 } : skipToken, { ...NEWS, pollingInterval: 60_000 })
  const { data: money } = useAllRefundsQuery(finance ? { status: 'requested', page: 1, size: 5 } : skipToken, { ...NEWS, pollingInterval: 60_000 })
  const { data: asked } = usePayoutsQuery(finance ? { status: 'requested', page: 1, size: 5 } : skipToken, { ...NEWS, pollingInterval: 60_000 })
  const { data: banks } = useShopAccountsQuery(finance ? { page: 1, size: 5 } : skipToken, { ...NEWS, pollingInterval: 60_000 })
  const admin = !!user?.roles.includes('admin')
  const { data: checks } = useProductChecksQuery(admin ? { status: 'waiting', page: 1, size: 5 } : skipToken, { ...NEWS, pollingInterval: 60_000 })
  const { data: shops } = useSellersQuery(admin ? { list: 'open', page: 1, size: 5 } : skipToken, { ...NEWS, pollingInterval: 60_000 })
  const support = admin || !!user?.roles.includes('support')
  const { data: cases } = useStaffReturnsQuery(support ? { waitingFor: 'support', page: 1, size: 5 } : skipToken, { ...NEWS, pollingInterval: 60_000 })
  const { data: owed } = useCourierClaimsQuery(finance ? { status: 'open', page: 1, size: 5 } : skipToken, { ...NEWS, pollingInterval: 60_000 })
  const { data: letters } = useStaffTicketsQuery(support ? { list: 'answer', page: 1, size: 5 } : skipToken, { ...NEWS, pollingInterval: 60_000 })
  const { data: reported } = useAllReviewsQuery(admin ? { state: 'reported', page: 1, size: 5 } : skipToken, { ...NEWS, pollingInterval: 60_000 })
  const { data: bad } = useBusinessReportsQuery(support ? { status: 'open', page: 1, size: 5 } : skipToken, { ...NEWS, pollingInterval: 60_000 })
  const businesses = support ? bad : undefined
  const reviews = admin ? reported : undefined
  const returns = support ? cases : undefined
  const tickets = support ? letters : undefined
  const claims = finance ? owed : undefined
  const products = admin ? checks : undefined
  const sellers = admin ? shops : undefined
  const slips = finance ? data : undefined
  const payouts = finance ? asked : undefined
  const accounts = finance ? banks : undefined
  const refunds = finance ? money : undefined
  const count = (list, ...states) => states.reduce((n, x) => n + (list?.counts[x] ?? 0), 0)
  const work = { businessReports: businesses?.total, reviewReports: reviews?.total, returns: returns?.total, tickets: tickets?.total, claims: claims?.total, sellers: sellers?.total, products: products?.total, slips: slips?.total, refunds: refunds && count(refunds, 'requested', 'processing', 'failed'), payouts: payouts && count(payouts, 'requested', 'processing') + (accounts?.total ?? 0) }
  const notes = [
    ...(businesses?.items ?? []).map((r) => ({ icon: '🛡️', title: 'Reported business', text: `${r.reported.name}, from ${r.reporter.name}`, time: fmtDate(r.createdAt, true), to: '/admin/b2b' })),
    ...(tickets?.items ?? []).map((t) => ({ icon: '💬', title: 'Ticket to answer', text: `${t.subject} · ${t.from.name}`, time: fmtDate(t.lastMessageAt, true), to: `/admin/support?ticket=${t.id}` })),
    ...(reviews?.items ?? []).map((r) => ({ icon: '🚩', title: 'Reported review', text: `${r.rating}★ for ${r.about}`, time: fmtDate(r.reports.at(-1).at, true), to: '/admin/reviews' })),
    ...(returns?.items ?? []).map((r) => ({ icon: '⚖️', title: 'Return to decide', text: `${r.number} · ${r.shop.name}`, time: fmtDate(r.createdAt, true), to: '/admin/returns' })),
    ...(sellers?.items ?? []).map((s) => ({ icon: '🏪', title: s.status === 'approved' ? 'New document to check' : 'Shop to check', text: s.name, time: `Sent ${fmtDate(s.submittedAt, true)}`, to: '/admin/sellers' })),
    ...(products?.items ?? []).map((c) => ({ icon: '🧺', title: c.kind === 'new' ? 'New product to check' : 'Changes to check', text: `${c.name} from ${c.shop}`, time: fmtDate(c.sentAt, true), to: '/admin/products' })),
    ...(slips?.items ?? []).map((s) => ({ icon: '🧾', title: 'Bank slip to check', text: `${s.orderNumber} from ${s.customer.name}`, time: fmtDate(s.createdAt, true), to: '/admin/payments' })),
    ...(refunds?.items ?? []).map((x) => ({ icon: '💸', title: 'Money to give back', text: `${x.parcelNumber ?? x.orderNumber ?? x.number} · ${x.customer.name}`, time: fmtDate(x.createdAt, true), to: '/admin/refunds' })),
    ...(payouts?.items ?? []).map((p) => ({ icon: '🏦', title: 'Payout to send', text: `${rs(p.amount)} to ${p.shop}`, time: `Before the end of ${fmtDate(p.payBy)}`, to: '/admin/settlements' })),
    ...(accounts?.items ?? []).map((a) => ({ icon: '🔎', title: 'Bank account to check', text: a.businessName, time: fmtDate(a.createdAt, true), to: '/admin/settlements?status=accounts' })),
  ]
  return { work, notes }
}

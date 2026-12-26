'use client'
// Navigation for the three portals (icons are components, so this lives in a client module).
import {
  LayoutDashboard, Package, Boxes, ShoppingBag, Store, Wallet, UserCheck, PackageCheck, CreditCard, Percent, Landmark, LifeBuoy, Truck,
  Handshake, Factory, Star, MessagesSquare, ClipboardList, Crown, ShieldAlert, RotateCcw, Megaphone, PencilRuler, ScrollText, PackageOpen, HandCoins,
  History, Image, MapPin, Shapes, TicketPercent, Users,
} from 'lucide-react'
import PortalLayout from '@/components/PortalLayout'
import { dayText } from '@/data/availability'
import { fmtDate, useApp } from '@/context/AppContext'
import { skipToken } from '@reduxjs/toolkit/query/react'
import { useLocation } from '@/lib/router'
import { headline, lastWords } from '@/lib/wholesale'
import { NEWS } from '@/components/order'
import { useStaffWork } from '@/components/staffWork'
import { useSessionStatus } from '@/store/hooks'
import { useChatLive } from '@/store/chatLive'
import { useB2bProfileQuery, useChatsQuery, useOpportunitiesQuery } from '@/store/wholesale'
import { useSellerApplicationQuery, useCustomRequestsQuery, useShopReviewsQuery, useSalesQuery, useSellerStoreQuery, useShopReturnsQuery } from '@/store/api'

const personOf = (user, role) => (user ? { name: user.name, role, initials: user.name.split(' ').map((x) => x[0]).slice(0, 2).join('') } : null)

const sellerNav = [
  { to: '/seller', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/seller/orders', label: 'Orders', icon: ShoppingBag, key: 'sales' },
  { to: '/seller/returns', label: 'Returns', icon: RotateCcw, key: 'returns' },
  { to: '/seller/custom-orders', label: 'Custom orders', icon: PencilRuler, key: 'custom' },
  { to: '/seller/products', label: 'Products', icon: Package },
  { to: '/seller/inventory', label: 'Inventory', icon: Boxes },
  { to: '/seller/delivery', label: 'Delivery & pickup', icon: Truck },
  { to: '/seller/reviews', label: 'Customer reviews', icon: Star, key: 'reviews' },
  { to: '/seller/storefront', label: 'My storefront', icon: Store },
  { to: '/seller/settlements', label: 'Earnings & payouts', icon: Wallet },
  { to: '/seller/support', label: 'Help from ApePola', icon: LifeBuoy },
  { section: 'Wholesale' },
  { to: '/seller/b2b', label: 'Find businesses', icon: Handshake, end: true },
  { to: '/seller/b2b/opportunities', label: 'Buying requests', icon: Megaphone, key: 'opportunities' },
  { to: '/seller/b2b/offers', label: 'My wholesale page', icon: Factory },
  { to: '/seller/b2b/messages', label: 'Messages', icon: MessagesSquare, key: 'b2bUnread' },
  { to: '/seller/b2b/orders', label: 'Wholesale orders', icon: ClipboardList },
  { to: '/seller/subscription', label: 'My plan', icon: Crown },
]

const WHOLESALE = sellerNav.findIndex((n) => n.section === 'Wholesale')

/** `roles`: each of them is enough. The backend checks them again. */
const [ADMIN, FINANCE, SUPPORT] = [['admin'], ['finance'], ['admin', 'support']]
const adminNav = [
  { to: '/admin', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/admin/orders', label: 'All orders', icon: ShoppingBag, roles: ['admin', 'finance', 'support'] },
  { section: 'Approvals', roles: ADMIN },
  { to: '/admin/sellers', label: 'Entrepreneurs', icon: UserCheck, key: 'sellers', roles: ADMIN },
  { to: '/admin/products', label: 'Product approvals', icon: PackageCheck, key: 'products', roles: ADMIN },
  { section: 'Money', roles: ['admin', 'finance'] },
  { to: '/admin/payments', label: 'Bank slips', icon: CreditCard, key: 'slips', roles: FINANCE },
  { to: '/admin/refunds', label: 'Refunds', icon: RotateCcw, key: 'refunds', roles: FINANCE },
  { to: '/admin/courier-claims', label: 'Courier claims', icon: HandCoins, key: 'claims', roles: FINANCE },
  { to: '/admin/settlements', label: 'Seller payouts', icon: Landmark, key: 'payouts', roles: FINANCE },
  { to: '/admin/commissions', label: 'Commission & fees', icon: Percent, roles: ADMIN },
  { section: 'Help', roles: SUPPORT },
  { to: '/admin/returns', label: 'Returns', icon: PackageOpen, key: 'returns', roles: SUPPORT },
  { to: '/admin/support', label: 'Support tickets', icon: LifeBuoy, key: 'tickets', roles: SUPPORT },
  { to: '/admin/reviews', label: 'Reviews & ratings', icon: Star, key: 'reviewReports', roles: ADMIN },
  { to: '/admin/b2b', label: 'Reported businesses', icon: ShieldAlert, key: 'businessReports', roles: SUPPORT },
  { section: 'Website', roles: ADMIN },
  { to: '/admin/home', label: 'Home page', icon: Image, roles: ADMIN },
  { to: '/admin/promo-codes', label: 'Promo codes', icon: TicketPercent, roles: ADMIN },
  { to: '/admin/categories', label: 'Categories', icon: Shapes, roles: ADMIN },
  { to: '/admin/towns', label: 'Towns', icon: MapPin, roles: ADMIN },
  { to: '/admin/delivery', label: 'Couriers', icon: Truck, roles: ADMIN },
  { to: '/admin/pages', label: 'Terms & policies', icon: ScrollText, roles: ADMIN },
  { section: 'Control', roles: ADMIN },
  { to: '/admin/people', label: 'People & roles', icon: Users, roles: ADMIN },
  { to: '/admin/audit', label: 'Who did what', icon: History, roles: ADMIN },
]

const deliveryNav = [{ to: '/delivery', label: 'Parcels', icon: Truck, end: true }]

/** The frame around the pages of a business: its work, and for wholesale its messages. */
export function SellerShell({ children }) {
  const { user } = useApp()
  const mine = useSessionStatus() === 'user'
  const { data: application } = useSellerApplicationQuery(mine ? undefined : skipToken)
  const app = mine ? application : undefined
  const { data: store } = useSellerStoreQuery(app?.shop ? undefined : skipToken)
  const shop = app?.shop ? store : undefined
  const approved = app?.status === 'approved'
  const { pathname } = useLocation()
  const { data: known } = useB2bProfileQuery(approved ? undefined : skipToken, NEWS)
  const wholesale = approved && !!known?.isActive
  useChatLive(wholesale || (approved && pathname.startsWith('/seller/b2b')))
  const { data: talks } = useChatsQuery(approved ? { unread: true, page: 1, size: 5 } : skipToken, { ...NEWS, pollingInterval: 60_000 })
  const chats = approved ? talks : undefined
  const { data: needs } = useOpportunitiesQuery(wholesale && app.shop ? { page: 1, size: 20 } : skipToken, { ...NEWS, pollingInterval: 300_000 })
  const requests = (wholesale && needs?.items || []).filter((r) => r.match.good && !r.conversationId)
  const { data } = useSalesQuery(shop ? { status: 'placed', page: 1, size: 5 } : skipToken, { ...NEWS, pollingInterval: 60_000 })
  const fresh = shop ? data : undefined
  const { data: back } = useShopReturnsQuery(shop ? { waitingFor: 'seller', page: 1, size: 5 } : skipToken, { ...NEWS, pollingInterval: 60_000 })
  const returns = shop ? back : undefined
  const { data: words } = useShopReviewsQuery(shop ? { list: 'to-answer', page: 1, size: 5 } : skipToken, { ...NEWS, pollingInterval: 60_000 })
  const reviews = shop ? words : undefined
  const { data: asked } = useCustomRequestsQuery(shop ? { who: 'seller', waitingFor: 'seller', page: 1, size: 5 } : skipToken, { ...NEWS, pollingInterval: 60_000 })
  const custom = shop ? asked : undefined
  const work = { custom: custom?.total, reviews: reviews?.total, sales: fresh?.total, returns: returns?.total, b2bUnread: chats?.unread, opportunities: requests.length }
  // A business that only buys has no shop pages.
  const nav = sellerNav.filter((n, i) => !approved || app.shop || i >= WHOLESALE || n.to === '/seller/support').map((n) => (n.key ? { ...n, badge: work[n.key] || null } : n))
  const notes = [
    ...(chats?.items ?? []).map((c) => ({ icon: '💬', title: 'New message', text: `${c.with.name}: ${lastWords(c.last)}`, time: fmtDate(c.lastMessageAt, true), to: `/seller/b2b/messages/${c.id}` })),
    ...requests.slice(0, 5).map((r) => ({ icon: '📣', title: 'A business needs what you sell', text: headline(r), time: fmtDate(r.createdAt), to: '/seller/b2b/opportunities' })),
    ...(custom?.items ?? []).map((r) => ({ icon: '✂️', title: 'New custom order request', text: `${r.customer.name} needs ${r.quantity}`, time: `Needed by ${dayText(r.neededBy)}`, to: `/seller/custom-orders/${r.id}` })), ...(reviews?.items ?? []).map((r) => ({ icon: '⭐', title: 'New review', text: `${r.rating}★ from ${r.by}`, time: fmtDate(r.createdAt, true), to: '/seller/reviews' })), ...(returns?.items ?? []).map((r) => ({ icon: '↩️', title: r.status === 'requested' ? 'A customer asks for a return' : 'New product to send', text: `${r.number} · ${r.parcel.number}`, time: r.status === 'requested' ? `Answer before ${fmtDate(r.answerBy, true)}` : fmtDate(r.createdAt, true), to: '/seller/returns' })), ...(fresh?.items ?? []).map((p) => ({ icon: '🛒', title: 'New order', text: `${p.number} from ${p.gift?.buyerName ?? p.customer.name}`, time: `Answer before ${fmtDate(p.answerBefore, true)}`, to: '/seller/orders?status=placed' }))]
  const me = personOf(user, 'Entrepreneur')
  return <PortalLayout title="Entrepreneur portal" accent={app?.shop?.name ?? app?.businessName ?? 'My shop'} nav={nav} user={me} notifications={notes}>{children}</PortalLayout>
}
/** The frame around the staff pages: the real person, their pages, and the work that waits. */
export function AdminShell({ children }) {
  const { user } = useApp()
  const { work, notes } = useStaffWork()
  const nav = adminNav.filter((n) => !n.roles || !user || n.roles.some((r) => user.roles.includes(r))).map((n) => ({ ...n, badge: work[n.key] || null }))
  return <PortalLayout title="Administration" accent="Admin · Finance · Support" nav={nav} user={personOf(user, user?.roles.join(' · ') || 'Customer')} notifications={notes}>{children}</PortalLayout>
}
export function CourierShell({ children }) {
  return <PortalLayout sample title="Courier partner portal" accent="Island Express Couriers" nav={deliveryNav} user={{ name: 'Island Express', role: 'Courier partner', initials: 'IE' }} notifications={[{ icon: '📦', text: 'Village Craft House booked IEX48120933', time: '20 min ago' }]}>{children}</PortalLayout>
}

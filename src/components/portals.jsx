'use client'
// Navigation for the three portals (icons are components, so this lives in a client module).
import {
  LayoutDashboard, Package, Boxes, ShoppingBag, Store, Wallet, UserCheck, PackageCheck, CreditCard, Percent, Landmark, LifeBuoy, Settings, Truck,
  Handshake, Factory, Star, MessagesSquare, ClipboardList, Crown, ShieldAlert, Megaphone, PencilRuler,
} from 'lucide-react'
import PortalLayout from '@/components/PortalLayout'
import { useB2B } from '@/context/B2BContext'
import { useReviews } from '@/context/ReviewsContext'
import { useCustomOrders } from '@/context/CustomOrdersContext'
import { dayText } from '@/data/availability'
import { ME, businessById, planById } from '@/data/b2b'
import { categoryById, productById } from '@/data/catalog'
import { headline, quantityText } from '@/data/requirements'
import { useVerification } from '@/context/VerificationContext'

const sellerNav = [
  { to: '/seller', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/seller/orders', label: 'Orders', icon: ShoppingBag, badge: 2 },
  { to: '/seller/custom-orders', label: 'Custom orders', icon: PencilRuler, key: 'custom' },
  { to: '/seller/products', label: 'Products', icon: Package },
  { to: '/seller/inventory', label: 'Inventory', icon: Boxes },
  { to: '/seller/delivery', label: 'Delivery & pickup', icon: Truck },
  { to: '/seller/storefront', label: 'My storefront', icon: Store },
  { to: '/seller/settlements', label: 'Earnings & payouts', icon: Wallet },
  { section: 'B2B network' },
  { to: '/seller/b2b', label: 'Find businesses', icon: Handshake, end: true },
  { to: '/seller/b2b/opportunities', label: 'Opportunities', icon: Megaphone, key: 'opportunities' },
  { to: '/seller/b2b/offers', label: 'My wholesale offers', icon: Factory },
  { to: '/seller/b2b/messages', label: 'B2B messages', icon: MessagesSquare, key: 'b2bUnread' },
  { to: '/seller/b2b/orders', label: 'Wholesale orders', icon: ClipboardList },
  { to: '/seller/subscription', label: 'Subscription', icon: Crown },
]

const adminNav = [
  { to: '/admin', label: 'Overview', icon: LayoutDashboard, end: true },
  { section: 'Marketplace' },
  { to: '/admin/sellers', label: 'Entrepreneurs', icon: UserCheck, badge: 4 },
  { to: '/admin/products', label: 'Product approvals', icon: PackageCheck, badge: 6 },
  { section: 'Finance' },
  { to: '/admin/payments', label: 'Payments', icon: CreditCard, badge: 3 },
  { to: '/admin/commissions', label: 'Commissions', icon: Percent },
  { to: '/admin/settlements', label: 'Seller settlements', icon: Landmark },
  { section: 'Operations' },
  { to: '/admin/delivery', label: 'Delivery & couriers', icon: Truck },
  { to: '/admin/support', label: 'Support & disputes', icon: LifeBuoy, badge: 2 },
  { to: '/admin/reviews', label: 'Reviews & ratings', icon: Star, key: 'reviewReports' },
  { to: '/admin/b2b', label: 'B2B moderation', icon: ShieldAlert },
  { to: '/admin/settings', label: 'Settings & audit', icon: Settings },
]

const deliveryNav = [{ to: '/delivery', label: 'Parcels', icon: Truck, end: true }]

const sellerNotes = [
  { icon: '🛒', text: 'New order ORD-24131-A from Ruwani F. (courier)', time: '8 min ago' },
  { icon: '🏪', text: 'Sachini W. will collect ORD-24120-A today', time: '40 min ago' },
  { icon: '⚠️', text: 'Rattan Storage Basket Set is low on stock', time: '1 hr ago' },
  { icon: '💰', text: 'Settlement SET-0091 of Rs. 28,500 paid', time: '10 Dec' },
]
const adminNotes = [
  { icon: '🧾', text: 'New bank slip uploaded for ORD-24128', time: '12 min ago' },
  { icon: '🚨', text: 'Ticket TCK-1039 escalated', time: '2 hrs ago' },
  { icon: '🏪', text: 'Hill Country Honey applied to sell', time: 'Yesterday' },
]


export function SellerShell({ children }) {
  const { conversations, unreadTotal, blocked, opportunities, subOf } = useB2B()
  const { levelOf } = useVerification()
  const fresh = opportunities.filter((o) => o.match.strong && !o.conversation)
  const customNew = useCustomOrders().requests.filter((r) => r.sellerId === ME && r.status === 'new')
  const customNotes = customNew.map((r) => ({ icon: '✂️', title: 'New custom order request', text: `${r.customer} needs ${r.qty} × ${productById(r.productId).name}`, time: `Needed by ${dayText(r.needBy)}`, to: '/seller/custom-orders' }))
  const badges = { custom: customNew.length, b2bUnread: unreadTotal, opportunities: fresh.length }
  const nav = sellerNav.map((n) => (n.key ? { ...n, badge: badges[n.key] || null } : n))
  const opportunityNotes = fresh.map(({ r }) => ({
    icon: '📣', title: 'New Business Opportunity', text: headline(r), to: '/seller/b2b/opportunities', time: categoryById(r.category)?.name,
    lines: [`Required quantity: ${quantityText(r)}`, `Location: ${r.district}`, `Supply frequency: ${r.frequency}`, `Buyer: ${levelOf(r.buyer) === 'none' ? '' : 'Verified '}${planById(subOf(r.buyer).plan).name} subscriber`],
    tag: 'Matches your product category',
  }))
  const b2bNotes = conversations.filter((c) => c.unread && !blocked.includes(c.with)).map((c) => ({ icon: '💬', to: `/seller/b2b/messages/${c.id}`, text: `${c.unread} new B2B message${c.unread > 1 ? 's' : ''} from ${businessById(c.with)?.name}`, time: c.subject }))
  return <PortalLayout title="Entrepreneur portal" accent="Village Craft House" nav={nav} user={{ name: 'Kumari Perera', role: 'Entrepreneur', initials: 'KP' }} notifications={[...customNotes, ...opportunityNotes, ...b2bNotes, ...sellerNotes]}>{children}</PortalLayout>
}
export function AdminShell({ children }) {
  const { reports } = useReviews()
  const { reports: b2bReports } = useB2B()
  const reported = new Set([...reports, ...b2bReports].filter((r) => r.reviewId && r.status === 'Open').map((r) => r.reviewId)).size
  const nav = adminNav.map((n) => (n.key === 'reviewReports' ? { ...n, badge: reported || null } : n))
  return <PortalLayout title="Administration" accent="Admin · Finance · Support" nav={nav} user={{ name: 'Dilani Fernando', role: 'Platform administrator', initials: 'DF' }} notifications={adminNotes}>{children}</PortalLayout>
}
export function CourierShell({ children }) {
  return <PortalLayout title="Courier partner portal" accent="Island Express Couriers" nav={deliveryNav} user={{ name: 'Island Express', role: 'Courier partner', initials: 'IE' }} notifications={[{ icon: '📦', text: 'Village Craft House booked IEX48120933', time: '20 min ago' }]}>{children}</PortalLayout>
}

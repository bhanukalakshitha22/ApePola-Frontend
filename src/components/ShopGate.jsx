'use client'
import LoginGate from '@/components/LoginGate'
import { Wait } from '@/components/order'
import { EmptyState } from '@/components/ui'
import { Link } from '@/lib/router'
import { problemText, useSellerStoreQuery } from '@/store/api'

function Approved({ children }) {
  const { data, error, refetch } = useSellerStoreQuery()
  if (data) return <>{!data.isActive && <p className="mb-5 rounded-xl bg-sun-50 p-4 text-sm ring-1 ring-sun-200"><b>Customers can’t see your shop now.</b> We must check your documents first. <Link to="/sell/register" className="font-semibold text-brand-700 underline">See your documents</Link></p>}{children}</>
  if (!error) return <Wait />
  if (error.data?.code === 'NO_APPLICATION') return <EmptyState emoji="🏪" title="You don’t have a shop yet" text="This page is for shops on ApePola." action={<Link to="/sell/register" className="btn-primary">Start selling</Link>} />
  if (error.data?.code === 'NOT_APPROVED') return <EmptyState emoji="⏳" title="Your shop is not approved yet" text="You can use this page after we approve your shop." action={<Link to="/sell/register" className="btn-primary">See your application</Link>} />
  if (error.data?.code === 'NO_STORE') return <EmptyState emoji="🏨" title="Your business only buys" text="This page is for shops. You can find suppliers and order from them." action={<Link to="/seller/b2b" className="btn-primary">Find businesses</Link>} />
  return <EmptyState emoji="🌧️" title="We can’t show this now" text={problemText(error)} action={<button className="btn-primary" onClick={refetch}>Try again</button>} />
}
/** Only for someone with an approved shop. The backend checks this again every time. */
export const ShopGate = ({ path, text, children }) => <LoginGate path={path} text={text}><Approved>{children}</Approved></LoginGate>

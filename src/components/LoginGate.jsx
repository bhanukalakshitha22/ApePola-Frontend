'use client'
import { EmptyState } from '@/components/ui'
import { Link } from '@/lib/router'
import { useSessionStatus } from '@/store/hooks'

export const Loading = () => <div className="container-x py-16" aria-busy="true"><div className="card h-64 animate-pulse bg-slate-50" /></div>

/** Shows a private page only after a login, and then comes back to `path`. */
export default function LoginGate({ path, text, title = 'Please log in', newcomer, children }) {
  const status = useSessionStatus()
  if (status === 'user') return children
  if (status === 'starting') return <Loading />
  return <div className="container-x py-16"><EmptyState emoji="🔑" title={title} text={text} action={<div className="flex flex-wrap justify-center gap-2">{newcomer && <Link to={`/register?next=${encodeURIComponent(path)}`} className="btn-primary">Create an account</Link>}<Link to={`/login?next=${encodeURIComponent(path)}`} className={newcomer ? 'btn-outline' : 'btn-primary'}>Log in</Link></div>} /></div>
}

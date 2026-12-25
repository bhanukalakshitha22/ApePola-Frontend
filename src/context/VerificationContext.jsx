'use client'
// Seller verification: what was submitted, what an administrator approved, and the badge that follows.
import { createContext, useCallback, useContext } from 'react'
import { usePersistent, useApp } from './AppContext'
import { useReviews } from './ReviewsContext'
import { CHECKS, levelFrom, seedVerification } from '@/data/verification'

const VerificationContext = createContext(null)
const now = () => new Date().toISOString()

export function VerificationProvider({ children }) {
  const { toast } = useApp()
  const { record, admin } = useReviews()
  const [records, setRecords] = usePersistent('gh.verification', seedVerification)

  const recordOf = useCallback((id) => records[id] ?? {}, [records])
  const levelOf = useCallback((id) => levelFrom(records[id]), [records])
  const setCheck = useCallback((id, check, value) => setRecords((r) => ({ ...r, [id]: { ...r[id], [check]: value } })), [setRecords])

  /** Seller sends a document. The badge for this check waits until it is approved. */
  const submitCheck = useCallback((id, check, { file, number }) => {
    setCheck(id, check, { status: 'pending', file, number, at: now() })
    toast('Sent for checking. We will tell you the result by SMS.')
  }, [setCheck, toast])
  /** Admin decision. A rejection, or taking back an approval, needs a reason. */
  const decideCheck = useCallback((id, name, check, status, reason) => {
    setCheck(id, check, { ...records[id]?.[check], status, reason, at: now(), by: admin })
    record(`${status === 'approved' ? 'Approved' : 'Rejected'} ${CHECKS[check].label.toLowerCase()} of ${name}${reason ? `. Reason: ${reason}` : ''}`, 'verification')
    toast(`${CHECKS[check].label} ${status}`)
  }, [admin, record, records, setCheck, toast])

  return <VerificationContext.Provider value={{ recordOf, levelOf, submitCheck, decideCheck }}>{children}</VerificationContext.Provider>
}

export const useVerification = () => useContext(VerificationContext)

// Seller verification. A badge is never set by hand: it follows from the checks an administrator approved.
import { sellers } from '@/data/catalog'

export const CHECKS = {
  identity: { label: 'Identity', doc: 'NIC (front & back)', number: 'NIC number', help: 'The NIC matches the owner’s name.' },
  business: { label: 'Business registration', doc: 'BR certificate', number: 'BR number', help: 'The BR certificate matches the business and owner names.' },
}
export const REJECT_REASONS = ['Document is not clear', 'Name does not match', 'Document is expired or cancelled', 'Wrong document', 'Document looks changed or fake', 'Other']

const REGISTERED = ['Registered business', 'Farmer collective']
const approved = (at) => ({ status: 'approved', at: `${at}T10:00:00` })
const pending = (file, at) => ({ status: 'pending', file, at: `${at}T10:00:00` })

/** status: approved | pending | rejected (with a reason). A missing check was never submitted. */
export const seedVerification = {
  ...Object.fromEntries(sellers.map((s) => [s.id, { identity: approved(s.joined), ...(REGISTERED.includes(s.type) && { business: approved(s.joined) }) }])),
  ...Object.fromEntries(['b1', 'b2', 'b3', 'b4'].map((id) => [id, { identity: approved('2025-06-10'), business: approved('2025-06-10') }])),
  // Applications waiting for approval
  ps1: { identity: pending('nic-pradeep.jpg', '2026-12-19') },
  ps2: { identity: pending('nic-malini.jpg', '2026-12-18') },
  ps3: { identity: pending('nic-ajith.jpg', '2026-12-17'), business: pending('br-dambulla-fresh.pdf', '2026-12-17') },
  ps4: { identity: pending('nic-sumanawathi.jpg', '2026-12-16') },
}
// A home business that registered later and now asks for the business badge.
seedVerification.s7.business = pending('br-coconut-grove.pdf', '2026-12-20')

/** 'business' needs both checks, 'identity' needs the NIC, anything else has no badge. */
export const levelFrom = (rec) => (rec?.identity?.status !== 'approved' ? 'none' : rec.business?.status === 'approved' ? 'business' : 'identity')

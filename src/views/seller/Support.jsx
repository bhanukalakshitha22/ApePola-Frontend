'use client'
import { ShopGate } from '@/components/ShopGate'
import { NewTicket, Ticket, Tickets } from '@/views/Support'

const HOME = '/seller/support'
const Gate = ({ children }) => <ShopGate path={HOME} text="Log in to write to ApePola.">{children}</ShopGate>
export const SellerTickets = () => <Gate><Tickets home={HOME} /></Gate>
export const SellerNewTicket = () => <Gate><NewTicket home={HOME} /></Gate>
export const SellerTicket = () => <Gate><Ticket home={HOME} /></Gate>

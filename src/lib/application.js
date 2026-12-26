// The application to open a shop: its words, and how the form becomes what the backend needs.
import { look } from './order'
import { LANGS } from './myProduct'

export const DOCUMENTS = {
  nic: ['National identity card (NIC)', 'Both sides, in one photo or one PDF.'],
  br: ['Business registration certificate (BR)', 'The page with the number and the name of the owner.'],
  bank_proof: ['Proof of your bank account', 'The first page of your passbook, or a bank statement. We must see the name and the number.'],
}
export const applicationLook = look({ submitted: ['New', 'new'], under_review: ['Being checked', 'wait'], more_info: ['Waiting for the seller', 'wait'], approved: ['Approved', 'good'], rejected: ['Rejected', 'bad'] })
export const documentLook = look({ missing: ['Not sent yet', 'wait'], pending: ['To check', 'wait'], approved: ['Accepted', 'good'], rejected: ['Not accepted', 'bad'] })
export const SELLER_TABS = [['open', 'To check'], ['more_info', 'Waiting for the seller'], ['approved', 'Approved'], ['rejected', 'Rejected']]

/** A business that only buys, such as a hotel, needs no bank account. */
export const mustHave = (kind, hasShop) => ['nic', ...(kind === 'registered' ? ['br'] : []), ...(hasShop ? ['bank_proof'] : [])]
export const documentsOf = (app) => mustHave(app.kind, !!app.shop).map((type) => app.documents.find((d) => d.type === type) ?? { type, status: 'missing', reason: null })
/** The one that finance will check, or already accepted. */
export const bankOf = (app) => app?.bankAccounts.find((a) => a.status === 'pending' || a.isActive)

export function toForm(app) {
  const place = app?.shop?.pickupLocations[0]
  return {
    buyer: !!app && !app.shop, kind: app?.kind ?? 'individual', ownerName: app?.ownerName ?? '', nic: app?.nicNumber ?? '', br: app?.brNumber ?? '', businessName: app?.kind === 'registered' || (app && !app.shop) ? app.businessName : '',
    shopName: app?.shop?.name ?? '', story: Object.fromEntries(LANGS.map(([l]) => [l, app?.shop?.description?.[l] ?? ''])), categoryIds: app?.categoryIds ?? [],
    districtId: app?.districtId ?? '', address: place?.address ?? '', place: { name: place?.name, openingHours: place?.openingHours ?? undefined },
  }
}
export function toBody(f) {
  const registered = f.kind === 'registered'
  const districtId = Number(f.districtId)
  return {
    kind: f.kind, ownerName: f.ownerName.trim(), nicNumber: f.nic.trim(), ...(registered && { brNumber: f.br.trim() }), businessName: (registered || f.buyer ? f.businessName : f.shopName).trim(), districtId,
    shop: f.buyer ? undefined : {
      name: f.shopName.trim(), description: Object.fromEntries(Object.entries(f.story).map(([l, x]) => [l, x.trim()]).filter(([, x]) => x)), categoryIds: [...f.categoryIds].sort(),
      pickup: { name: f.place.name ?? f.shopName.trim(), address: f.address.trim(), districtId, openingHours: f.place.openingHours },
    },
  }
}

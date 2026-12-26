import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react'
import { PUBLIC_API } from '@/lib/config'
import { choicesCleared, linesMoved } from './cart'
import { loggedIn, loggedOut } from './session'

const HINT = 'ap.login' // Only says that this browser has logged in, so visitors never ask for a new token in vain.
export const mayBeLoggedIn = () => { try { return !!localStorage.getItem(HINT) } catch { return false } }
const remember = (yes) => { try { if (yes) localStorage.setItem(HINT, '1'); else localStorage.removeItem(HINT) } catch { /* private window */ } }
export const LOGIN_HINT = HINT

const send = fetchBaseQuery({
  baseUrl: PUBLIC_API,
  credentials: 'include', // for the login cookie
  prepareHeaders: (headers, { getState }) => {
    const { token } = getState().session
    if (token) headers.set('Authorization', `Bearer ${token}`)
    return headers
  },
})

let renewing = null
/** Asks for a new access token. Many requests at the same moment share one answer. */
export const renewLogin = (api) => (renewing ??= (async () => {
  try {
    const r = await send({ url: '/auth/refresh', method: 'POST' }, api, {})
    if (r.data) { api.dispatch(loggedIn(r.data.accessToken)); return true }
    if (r.error.status === 401) remember(false)
    api.dispatch(loggedOut())
    return false
  } finally { renewing = null }
})())

/** The access token lives 15 minutes. When it is too old, get a new one and send the request again. */
async function sendWithLogin(args, api, extra) {
  const { token } = api.getState().session
  const r = await send(args, api, extra)
  if (r.error?.status !== 401 || !token) return r
  return (await renewLogin(api)) ? send(args, api, extra) : r
}

export const post = (url, body) => ({ url, method: 'POST', body })

const customUrl = (who) => `/${who === 'seller' ? 'seller' : 'me'}/custom-requests`
const pageText = (res) => (res.ok ? res.text() : res.json())
const refused = (message) => ({ error: { status: 'CUSTOM_ERROR', data: { message } } })
/** Sends a file straight to the file storage, never through the backend. Gives the key that the backend needs. */
async function upload(file, ask) {
  const max = file.type === 'application/pdf' ? 10 : 5
  if (file.size > max * 1024 * 1024) return refused(`This file can be up to ${max} MB.`)
  const { data, error } = await ask(post('/uploads', { count: 1 }))
  if (error) return { error }
  const [link] = data
  try {
    const res = await fetch(link.url, { method: 'PUT', headers: link.headers, body: file })
    if (res.ok) return { key: link.key }
  } catch { /* no internet, or the storage does not allow this website */ }
  return refused('We could not send your file. Please try again.')
}

/** Sends files one after the other, then the form with their keys. A file is a Blob, or { file, name } when its name matters. */
export async function sendWithFiles(url, { files = [], ...body }, ask) {
  const keys = []
  for (const x of files) {
    const sent = await upload(x.file ?? x, ask)
    if (sent.error) return sent
    keys.push({ key: sent.key, name: x.file && x.name })
  }
  return ask(post(url, { ...body, ...(keys.length && { files: keys }) }))
}

export const api = createApi({
  reducerPath: 'api',
  baseQuery: sendWithLogin,
  tagTypes: ['Custom', 'Me', 'Cart', 'Favourites', 'Addresses', 'Orders', 'Shop', 'Sales', 'Slips', 'Refunds', 'Money', 'Bank', 'Payouts', 'Accounts', 'Goods', 'Checks', 'Delivery', 'Sellers', 'Couriers', 'Pages', 'Returns', 'Claims', 'Tickets', 'Reviews', 'Moderation', 'People', 'Audit', 'Rates', 'Plans', 'Categories', 'Towns', 'Codes', 'Banners', 'Featured'],
  endpoints: (b) => {
    /** After a login: keep the token, and move the visitor's cart into the account. */
    const start = async (_arg, { dispatch, getState, queryFulfilled }) => {
      let token
      try { token = (await queryFulfilled).data.accessToken } catch { return }
      remember(true)
      dispatch(loggedIn(token))
      const { lines } = getState().cart
      if (!lines.length) return
      const moved = await dispatch(api.endpoints.mergeCart.initiate(lines, { fixedCacheKey: 'merge' }))
      if (!moved.error) dispatch(linesMoved())
    }
    return {
      // ---- account ----
      register: b.mutation({ query: (body) => post('/auth/register', body) }),
      sendCode: b.mutation({ query: (contact) => post('/auth/send-code', { contact }) }),
      verify: b.mutation({ query: (body) => post('/auth/verify', body), onQueryStarted: start }),
      login: b.mutation({ query: (body) => post('/auth/login', body), onQueryStarted: start }),
      forgotPassword: b.mutation({ query: (contact) => post('/auth/forgot-password', { contact }) }),
      resetPassword: b.mutation({ query: (body) => post('/auth/reset-password', body) }),
      changePassword: b.mutation({ query: (body) => post('/auth/change-password', body) }),
      logout: b.mutation({
        query: () => post('/auth/logout'),
        async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
          try { await queryFulfilled } catch { return } // still logged in, and the page says so
          remember(false)
          dispatch(loggedOut())
          dispatch(api.util.resetApiState())
        },
      }),
      me: b.query({ query: () => '/me', providesTags: ['Me'] }),
      updateMe: b.mutation({ query: (body) => ({ url: '/me', method: 'PATCH', body }), invalidatesTags: ['Me'] }),

      // ---- cart ----
      /** All prices of the cart. `lines` is null for a logged-in customer, because the backend has that cart. */
      quote: b.query({
        query: ({ lines, choice }) => (lines ? post('/cart/quote', { ...choice, items: lines }) : post('/me/cart/quote', choice)),
        providesTags: ['Cart'],
      }),
      setCartLine: b.mutation({ query: ({ variantId, quantity }) => ({ url: `/me/cart/items/${variantId}`, method: 'PUT', body: { quantity } }), invalidatesTags: ['Cart'] }),
      removeCartLine: b.mutation({ query: (variantId) => ({ url: `/me/cart/items/${variantId}`, method: 'DELETE' }), invalidatesTags: ['Cart'] }),
      mergeCart: b.mutation({ query: (items) => post('/me/cart/merge', { items }), invalidatesTags: ['Cart'] }),

      // ---- addresses ----
      addresses: b.query({ query: () => '/me/addresses', providesTags: ['Addresses'] }),
      saveAddress: b.mutation({ query: ({ id, ...body }) => ({ url: `/me/addresses${id ? `/${id}` : ''}`, method: id ? 'PUT' : 'POST', body }), invalidatesTags: ['Addresses'] }),
      removeAddress: b.mutation({ query: (id) => ({ url: `/me/addresses/${id}`, method: 'DELETE' }), invalidatesTags: ['Addresses'] }),

      // ---- orders and payment ----
      paymentMethods: b.query({ query: () => '/payment-methods' }),
      /** Orders everything in the account's cart. The prices are asked again also after "no", because then something changed. */
      placeOrder: b.mutation({
        query: (body) => post('/me/orders', body), invalidatesTags: ['Cart', 'Orders'],
        async onQueryStarted(_arg, { dispatch, queryFulfilled }) { try { await queryFulfilled } catch { return } dispatch(choicesCleared()) },
      }),
      orders: b.query({ query: (page) => ({ url: '/me/orders', params: { page, size: 10 } }), providesTags: ['Orders'] }),
      order: b.query({ query: (number) => `/me/orders/${encodeURIComponent(number)}`, providesTags: ['Orders'] }),
      orderPayments: b.query({ query: (number) => `/me/orders/${encodeURIComponent(number)}/payments`, providesTags: ['Orders'] }),
      startPayment: b.mutation({ query: ({ number, ...body }) => post(`/me/orders/${encodeURIComponent(number)}/pay`, body), invalidatesTags: ['Orders'] }),
      /** The account to pay to, for a bank transfer. */
      bankTransfer: b.query({ query: (number) => `/me/orders/${encodeURIComponent(number)}/bank-account` }),
      sendSlip: b.mutation({
        async queryFn({ number, file }, _api, _extra, ask) {
          const sent = await upload(file, ask)
          return sent.error ? sent : ask(post(`/me/orders/${encodeURIComponent(number)}/slip`, { fileKey: sent.key }))
        },
        invalidatesTags: ['Orders'],
      }),
      cancelOrder: b.mutation({ query: (number) => post(`/me/orders/${encodeURIComponent(number)}/cancel`), invalidatesTags: ['Orders'] }),
      cancelParcel: b.mutation({ query: ({ number, id, reason }) => post(`/me/orders/${encodeURIComponent(number)}/parcels/${id}/cancel`, { reason }), invalidatesTags: ['Orders'] }),
      // These two are not kept: the photo link lives five minutes, and the invoice can change.
      invoice: b.mutation({ query: ({ number, language }) => ({ url: `/me/orders/${encodeURIComponent(number)}/invoice`, params: { language }, responseHandler: pageText }) }),
      proof: b.mutation({ query: ({ number, id }) => `/me/orders/${encodeURIComponent(number)}/parcels/${id}/proof` }),
      refunds: b.query({ query: () => '/me/refunds', providesTags: ['Orders'] }),
      setRefundAccount: b.mutation({ query: ({ id, ...body }) => ({ url: `/me/refunds/${id}/bank-account`, method: 'PUT', body }), invalidatesTags: ['Orders'] }),

      // ---- custom orders. `who` is customer or seller ----
      customSettings: b.query({ query: (slug) => `/products/${encodeURIComponent(slug)}/custom-order`, keepUnusedDataFor: 30 }),
      myCustomSettings: b.query({ query: (id) => `/seller/products/${id}/custom-order`, keepUnusedDataFor: 0 }),
      saveCustomSettings: b.mutation({ query: ({ id, ...body }) => ({ url: `/seller/products/${id}/custom-order`, method: 'PUT', body }) }),
      customRequests: b.query({ query: ({ who, ...params }) => ({ url: customUrl(who), params }), providesTags: ['Custom'] }),
      customRequest: b.query({ query: ({ who, id }) => `${customUrl(who)}/${encodeURIComponent(id)}`, providesTags: ['Custom'] }),
      sendCustomRequest: b.mutation({ queryFn: (body, _api, _extra, ask) => sendWithFiles('/me/custom-requests', body, ask), invalidatesTags: ['Custom'] }),
      changeCustomRequest: b.mutation({ query: ({ id, ...body }) => ({ url: `/me/custom-requests/${id}`, method: 'PUT', body }), invalidatesTags: ['Custom'] }),
      /** `step` is answer, accept, reject or cancel, and for the shop question, reject or offer. After "no", everything is asked again, because the other side may have been faster. */
      moveCustomRequest: b.mutation({ query: ({ who, id, step, ...body }) => post(`${customUrl(who)}/${id}/${step}`, body), invalidatesTags: ['Custom'] }),
      /** What the seller would earn. It saves nothing. */
      offerPreview: b.query({ query: ({ id, ...body }) => post(`/seller/custom-requests/${id}/offer/preview`, body), keepUnusedDataFor: 0 }),
      customCheckout: b.mutation({ query: ({ id, ...body }) => post(`/me/custom-requests/${id}/checkout`, body), invalidatesTags: ['Custom', 'Orders'] }),

      // ---- returns ----
      /** The products of a parcel, and until when each one can be returned. */
      returnOptions: b.query({ query: (parcelId) => ({ url: '/me/returns/options', params: { parcelId } }), providesTags: ['Returns'] }),
      askReturn: b.mutation({ queryFn: (body, _api, _extra, ask) => sendWithFiles('/me/returns', body, ask), invalidatesTags: ['Returns', 'Orders'] }),
      myReturns: b.query({ query: (params) => ({ url: '/me/returns', params }), providesTags: ['Returns'] }),
      myReturn: b.query({ query: (id) => `/me/returns/${encodeURIComponent(id)}`, providesTags: ['Returns'] }),
      /** `step` is agree, support, replacement-received or withdraw. After "no", everything is asked again, because the shop may have been faster. */
      moveMyReturn: b.mutation({ query: ({ id, step, ...body }) => post(`/me/returns/${id}/${step}`, body), invalidatesTags: ['Returns', 'Orders'] }),
      /** `path` is for example "/me/returns/<id>/files/<id>". The link lives five minutes. */
      privateFile: b.mutation({ query: (path) => path }),
      shopReturns: b.query({ query: (params) => ({ url: '/seller/returns', params }), providesTags: ['Returns'] }),
      shopReturn: b.query({ query: (id) => `/seller/returns/${id}`, providesTags: ['Returns'] }),
      /** `step` is answer, received or replacement-sent. */
      moveShopReturn: b.mutation({ queryFn: ({ id, step, ...body }, _api, _extra, ask) => sendWithFiles(`/seller/returns/${id}/${step}`, body, ask), invalidatesTags: ['Returns', 'Sales', 'Money', 'Goods'] }),
      staffReturns: b.query({ query: (params) => ({ url: '/admin/returns', params }), providesTags: ['Returns'] }),
      staffReturn: b.query({ query: (id) => `/admin/returns/${id}`, providesTags: ['Returns'] }),
      decideReturn: b.mutation({ query: ({ id, ...body }) => post(`/admin/returns/${id}/decide`, body), invalidatesTags: ['Returns', 'Refunds', 'Claims'] }),
      /** Money that couriers owe ApePola (RET-08). `step` is received or give-up. */
      courierClaims: b.query({ query: (params) => ({ url: '/admin/courier-claims', params }), providesTags: ['Claims'] }),
      moveClaim: b.mutation({ query: ({ id, step, ...body }) => post(`/admin/courier-claims/${id}/${step}`, body), invalidatesTags: ['Claims'] }),

      // ---- support ----
      tickets: b.query({ query: (params) => ({ url: '/me/tickets', params }), providesTags: ['Tickets'] }),
      ticket: b.query({ query: (id) => `/me/tickets/${encodeURIComponent(id)}`, providesTags: ['Tickets'] }),
      openTicket: b.mutation({ queryFn: (body, _api, _extra, ask) => sendWithFiles('/me/tickets', body, ask), invalidatesTags: ['Tickets'] }),
      /** `staff` answers as ApePola. */
      writeTicket: b.mutation({ queryFn: ({ id, staff, ...body }, _api, _extra, ask) => sendWithFiles(`/${staff ? 'admin' : 'me'}/tickets/${id}/messages`, body, ask), invalidatesTags: ['Tickets'] }),
      staffTickets: b.query({ query: (params) => ({ url: '/admin/tickets', params }), providesTags: ['Tickets'] }),
      staffTicket: b.query({ query: (id) => `/admin/tickets/${encodeURIComponent(id)}`, providesTags: ['Tickets'] }),
      officers: b.query({ query: () => '/admin/tickets/officers' }),
      /** `priority`, `status` or `assignedTo`. */
      handleTicket: b.mutation({ query: ({ id, ...body }) => ({ url: `/admin/tickets/${id}`, method: 'PATCH', body }), invalidatesTags: ['Tickets'] }),

      // ---- the seller's shop and orders ----
      sellerStore: b.query({ query: () => '/seller/store', providesTags: ['Shop'] }),
      saveStore: b.mutation({ query: (body) => ({ url: '/seller/store', method: 'PATCH', body }), invalidatesTags: ['Shop'] }),
      /** `kind` is logo or cover. */
      storePhoto: b.mutation({
        async queryFn({ kind, file }, _api, _extra, ask) {
          const sent = await upload(file, ask)
          return sent.error ? sent : ask({ url: `/seller/store/images/${kind}`, method: 'PUT', body: { fileKey: sent.key } })
        },
        invalidatesTags: ['Shop'],
      }),
      /** Sales between two days, and how things are now. */
      sellerReport: b.query({ query: (params) => ({ url: '/seller/report', params }), providesTags: ['Sales', 'Returns', 'Goods', 'Money', 'Reviews'] }),
      sales: b.query({ query: (params) => ({ url: '/seller/orders', params }), providesTags: ['Sales'] }),
      /** One step of a parcel: accept, reject, ready, send, failed, delivered, cancel or refuse-cancel. After "no", the list is asked again too, because the parcel may have changed. */
      moveSale: b.mutation({
        async queryFn({ id, step, file, ...body }, _api, _extra, ask) {
          const sent = file && await upload(file, ask)
          return sent?.error ? sent : ask(post(`/seller/orders/${id}/${step}`, sent ? { fileKey: sent.key } : body))
        },
        invalidatesTags: ['Sales'],
      }),
      packingSlip: b.mutation({ query: ({ id, language }) => ({ url: `/seller/orders/${id}/packing-slip`, params: { language }, responseHandler: pageText }) }),
      saleProof: b.mutation({ query: (id) => `/seller/orders/${id}/proof` }),

      myProducts: b.query({ query: (params) => ({ url: '/seller/products', params }), providesTags: ['Goods'] }),
      /** For the form, so it is read again every time, and never changes while the seller types. */
      myProduct: b.query({ query: (id) => `/seller/products/${encodeURIComponent(id)}`, keepUnusedDataFor: 0 }),
      saveProduct: b.mutation({ query: ({ id, ...body }) => ({ url: `/seller/products${id ? `/${id}` : ''}`, method: id ? 'PATCH' : 'POST', body }), invalidatesTags: ['Goods'] }),
      /** Gives the ID of the photo. Customers see it after the ID is in the `images` of the product. */
      addPhoto: b.mutation({
        async queryFn({ id, file }, _api, _extra, ask) {
          const sent = await upload(file, ask)
          return sent.error ? sent : ask(post(`/seller/products/${id}/images`, { fileKey: sent.key }))
        },
      }),
      /** `step` is submit, take-back, hide or show. */
      moveProduct: b.mutation({ query: ({ id, step }) => post(`/seller/products/${id}/${step}`), invalidatesTags: ['Goods'] }),
      removeProduct: b.mutation({ query: (id) => ({ url: `/seller/products/${id}`, method: 'DELETE' }), invalidatesTags: ['Goods'] }),
      stockHistory: b.query({ query: ({ id, ...params }) => ({ url: `/seller/products/${id}/stock`, params }), providesTags: ['Goods'] }),
      /** Send `change` to add or take away, or `stock` after counting. */
      setStock: b.mutation({ query: ({ id, optionId, ...body }) => ({ url: `/seller/products/${id}/stock/${optionId}`, method: 'PUT', body }), invalidatesTags: ['Goods'] }),

      /** For the form, so it is read again every time, and never changes while the seller types. */
      deliverySettings: b.query({ query: () => '/seller/delivery', keepUnusedDataFor: 0 }),
      saveDelivery: b.mutation({ query: (body) => ({ url: '/seller/delivery', method: 'PUT', body }), invalidatesTags: ['Delivery'] }),
      couriers: b.query({ query: () => '/seller/couriers' }),
      /** What a customer in this district can choose from this shop. */
      deliveryPreview: b.query({ query: (districtId) => ({ url: '/seller/delivery/options', params: { districtId } }), providesTags: ['Delivery'] }),
      savePickup: b.mutation({ query: ({ id, ...body }) => ({ url: `/seller/pickup-locations${id ? `/${id}` : ''}`, method: id ? 'PUT' : 'POST', body }), invalidatesTags: ['Shop', 'Delivery'] }),
      removePickup: b.mutation({ query: (id) => ({ url: `/seller/pickup-locations/${id}`, method: 'DELETE' }), invalidatesTags: ['Shop', 'Delivery'] }),

      balance: b.query({ query: () => '/seller/balance', providesTags: ['Money'] }),
      statement: b.query({ query: (params) => ({ url: '/seller/statement', params }), providesTags: ['Money'] }),
      statementFile: b.mutation({ query: (params) => ({ url: '/seller/statement.csv', params, responseHandler: pageText }) }),
      myPayouts: b.query({ query: (params) => ({ url: '/seller/payouts', params }), providesTags: ['Money'] }),
      askPayout: b.mutation({ query: (amount) => post('/seller/payouts', { amount }), invalidatesTags: ['Money'] }),
      /** Has the bank accounts of the shop, without the full numbers. */
      sellerApplication: b.query({ query: () => '/seller/application', providesTags: ['Bank'] }),
      /** Saves the whole form. The bank account may be left out, and then the saved one stays. */
      saveApplication: b.mutation({ query: (body) => ({ url: '/seller/application', method: 'PUT', body }), invalidatesTags: ['Bank'] }),
      /** `type` is nic, br or bank_proof. */
      sendDocument: b.mutation({
        async queryFn({ type, file }, _api, _extra, ask) {
          const sent = await upload(file, ask)
          return sent.error ? sent : ask(post('/seller/application/documents', { type, fileKey: sent.key }))
        },
        invalidatesTags: ['Bank', 'Shop'],
      }),
      /** After "no", the terms are asked again, because they may be new. */
      sendApplication: b.mutation({ query: (termsVersion) => post('/seller/application/submit', { acceptTerms: true, termsVersion }), invalidatesTags: ['Bank', 'Shop', 'Pages'] }),
      /** A page that administrators write, for example "seller-terms". It gives 404 until it is written. */
      policy: b.query({ query: (slug) => `/pages/${slug}`, providesTags: ['Pages'] }),
      bankCode: b.mutation({ query: () => post('/seller/bank-account/code') }),
      changeBank: b.mutation({ query: (body) => ({ url: '/seller/bank-account', method: 'PUT', body }), invalidatesTags: ['Bank'] }),

      // ---- finance ----
      slips: b.query({ query: (params) => ({ url: '/admin/slips', params }), providesTags: ['Slips'] }),
      slipFile: b.mutation({ query: (id) => `/admin/slips/${id}/file` }),
      /** `step` is approve or reject. After "no", the list is asked again, because a colleague may have been faster. */
      decideSlip: b.mutation({ query: ({ id, step, ...body }) => post(`/admin/slips/${id}/${step}`, body), invalidatesTags: ['Slips', 'Refunds'] }),
      allRefunds: b.query({ query: (params) => ({ url: '/admin/refunds', params }), providesTags: ['Refunds'] }),
      /** `step` is approve, paid, failed or use-bank. */
      moveRefund: b.mutation({ query: ({ id, step, ...body }) => post(`/admin/refunds/${id}/${step}`, body), invalidatesTags: ['Refunds'] }),

      payouts: b.query({ query: (params) => ({ url: '/admin/payouts', params }), providesTags: ['Payouts'] }),
      /** `step` is start, paid or reject. */
      movePayout: b.mutation({ query: ({ id, step, ...body }) => post(`/admin/payouts/${id}/${step}`, body), invalidatesTags: ['Payouts'] }),
      /** Bank accounts of shops that wait for a check. */
      shopAccounts: b.query({ query: (params) => ({ url: '/admin/bank-accounts', params }), providesTags: ['Accounts'] }),
      decideAccount: b.mutation({ query: ({ id, step, ...body }) => post(`/admin/bank-accounts/${id}/${step}`, body), invalidatesTags: ['Accounts', 'Payouts'] }),

      // ---- administrator ----
      sellers: b.query({ query: (params) => ({ url: '/admin/sellers', params }), providesTags: ['Sellers'] }),
      seller: b.query({ query: (id) => `/admin/sellers/${id}`, providesTags: ['Sellers'] }),
      /** `step` is start-review, approve, reject or ask-more. After "no", everything is asked again, because a colleague may have been faster. */
      moveSeller: b.mutation({ query: ({ id, step, ...body }) => post(`/admin/sellers/${id}/${step}`, body), invalidatesTags: ['Sellers', 'Accounts'] }),
      /** Every opening is recorded. `version` says which file the administrator saw. */
      documentLink: b.mutation({ query: (id) => post(`/admin/documents/${id}/link`) }),
      decideDocument: b.mutation({ query: ({ id, step, ...body }) => post(`/admin/documents/${id}/${step}`, body), invalidatesTags: ['Sellers'] }),
      allCouriers: b.query({ query: () => '/admin/couriers', providesTags: ['Couriers'] }),
      saveCourier: b.mutation({ query: ({ id, ...body }) => ({ url: `/admin/couriers${id ? `/${id}` : ''}`, method: id ? 'PUT' : 'POST', body }), invalidatesTags: ['Couriers'] }),
      allPolicies: b.query({ query: () => '/admin/pages', providesTags: ['Pages'] }),
      /** Every version with its text, the newest first. */
      policyVersions: b.query({ query: (slug) => `/admin/pages/${slug}/versions`, providesTags: ['Pages'] }),
      /** `version` is the one that was changed. After "no", all versions are asked again, because a colleague was faster. */
      publishPolicy: b.mutation({ query: ({ slug, ...body }) => ({ url: `/admin/pages/${slug}`, method: 'PUT', body }), invalidatesTags: ['Pages'] }),
      productChecks: b.query({ query: (params) => ({ url: '/admin/product-checks', params }), providesTags: ['Checks'] }),
      productCheck: b.query({ query: (id) => `/admin/product-checks/${id}`, providesTags: ['Checks'] }),
      /** `step` is approve or reject. After "no", the list is asked again, because the seller may have changed the product. */
      decideProduct: b.mutation({ query: ({ id, step, ...body }) => post(`/admin/product-checks/${id}/${step}`, body), invalidatesTags: ['Checks'] }),
      takeDownProduct: b.mutation({ query: ({ id, reason }) => post(`/admin/products/${id}/take-down`, { reason }), invalidatesTags: ['Checks'] }),

      /** Sales of the whole marketplace between two days. */
      adminReport: b.query({ query: (params) => ({ url: '/admin/reports', params }) }),
      commissionFile: b.mutation({ query: (params) => ({ url: '/admin/reports/commissions.csv', params, responseHandler: pageText }) }),
      staffOrders: b.query({ query: (params) => ({ url: '/admin/orders', params }) }),
      staffOrder: b.query({ query: (number) => `/admin/orders/${encodeURIComponent(number)}` }),
      people: b.query({ query: (params) => ({ url: '/admin/users', params }), providesTags: ['People'] }),
      /** `step` is suspend or reactivate. */
      suspendPerson: b.mutation({ query: ({ id, step, reason }) => post(`/admin/users/${id}/${step}`, { reason }), invalidatesTags: ['People', 'Audit'] }),
      setRole: b.mutation({ query: ({ id, role, on }) => (on ? post(`/admin/users/${id}/roles`, { role }) : { url: `/admin/users/${id}/roles/${role}`, method: 'DELETE' }), invalidatesTags: ['People', 'Audit'] }),
      auditLog: b.query({ query: (params) => ({ url: '/admin/audit-logs', params }), providesTags: ['Audit'] }),
      rates: b.query({ query: () => '/admin/commission-rates', providesTags: ['Rates'] }),
      saveRates: b.mutation({ query: (body) => ({ url: '/admin/commission-rates', method: 'PUT', body }), invalidatesTags: ['Rates'] }),
      saveSpecialRates: b.mutation({ query: (body) => post('/admin/commission-rates/special', body), invalidatesTags: ['Rates'] }),
      endSpecialRates: b.mutation({ query: (storeId) => ({ url: `/admin/commission-rates/special/${storeId}`, method: 'DELETE' }), invalidatesTags: ['Rates'] }),
      plans: b.query({ query: () => '/plans', providesTags: ['Plans'] }),
      savePlanPrice: b.mutation({ query: (monthlyPrice) => ({ url: '/admin/plans/business', method: 'PUT', body: { monthlyPrice } }), invalidatesTags: ['Plans'] }),
      /** One flat list, also with the ones that are not allowed. */
      allCategories: b.query({ query: () => '/admin/categories', providesTags: ['Categories'] }),
      saveCategory: b.mutation({ query: ({ id, ...body }) => ({ url: `/admin/categories${id ? `/${id}` : ''}`, method: id ? 'PATCH' : 'POST', body }), invalidatesTags: ['Categories'] }),
      /** Browsers may keep the places for an hour, but an administrator must see a new town at once. */
      places: b.query({ query: () => ({ url: '/places', cache: 'no-store' }), providesTags: ['Towns'] }),
      saveTown: b.mutation({ query: ({ id, ...body }) => ({ url: `/admin/towns${id ? `/${id}` : ''}`, method: id ? 'PUT' : 'POST', body }), invalidatesTags: ['Towns'] }),
      promoCodes: b.query({ query: () => '/admin/promo-codes', providesTags: ['Codes'] }),
      savePromoCode: b.mutation({ query: ({ id, ...body }) => ({ url: `/admin/promo-codes${id ? `/${id}` : ''}`, method: id ? 'PUT' : 'POST', body }), invalidatesTags: ['Codes'] }),
      banners: b.query({ query: () => '/admin/banners', providesTags: ['Banners'] }),
      /** `file` only when the picture is new. */
      saveBanner: b.mutation({
        async queryFn({ id, file, ...body }, _api, _extra, ask) {
          const sent = file && await upload(file, ask)
          return sent?.error ? sent : ask({ url: `/admin/banners${id ? `/${id}` : ''}`, method: id ? 'PUT' : 'POST', body: { ...body, ...(sent && { fileKey: sent.key }) } })
        },
        invalidatesTags: ['Banners'],
      }),
      removeBanner: b.mutation({ query: (id) => ({ url: `/admin/banners/${id}`, method: 'DELETE' }), invalidatesTags: ['Banners'] }),
      /** The form starts from this, so it is read again every time. */
      featured: b.query({ query: () => '/admin/featured-products', providesTags: ['Featured'], keepUnusedDataFor: 0 }),
      saveFeatured: b.mutation({ query: (productIds) => ({ url: '/admin/featured-products', method: 'PUT', body: { productIds } }), invalidatesTags: ['Featured'] }),

      // ---- favourites ----
      favourites: b.query({ query: () => '/me/favourites', providesTags: ['Favourites'] }),
      setFavourite: b.mutation({
        query: ({ product, on }) => ({ url: `/me/favourites/${product.id}`, method: on ? 'PUT' : 'DELETE' }),
        // The heart changes at once, and changes back if the backend says no.
        async onQueryStarted({ product, on }, { dispatch, queryFulfilled }) {
          const change = dispatch(api.util.updateQueryData('favourites', undefined, (list) => (on ? [product, ...list.filter((p) => p.id !== product.id)] : list.filter((p) => p.id !== product.id))))
          try { await queryFulfilled } catch { change.undo() }
        },
      }),

      // ---- public lists that change while the visitor looks at the page ----
      product: b.query({ query: (slug) => `/products/${encodeURIComponent(slug)}`, keepUnusedDataFor: 30 }),
      products: b.query({ query: (params) => ({ url: '/products', params }) }),
      stores: b.query({ query: (params) => ({ url: '/stores', params }) }),
      reviews: b.query({ query: ({ of, slug, ...params }) => ({ url: `/${of}/${encodeURIComponent(slug)}/reviews`, params }) }),

      // ---- reviews ----
      reportReview: b.mutation({ query: ({ id, reason }) => post(`/reviews/customer/${id}/report`, { reason }), invalidatesTags: ['Moderation'] }),
      myReviews: b.query({ query: (params) => ({ url: '/me/reviews', params }), providesTags: ['Reviews'] }),
      /** Products of delivered parcels that the customer has not reviewed. */
      reviewsToWrite: b.query({ query: () => '/me/reviews/to-write', providesTags: ['Reviews'] }),
      writeReview: b.mutation({ query: (body) => post('/me/reviews', body), invalidatesTags: ['Reviews'] }),
      shopReviews: b.query({ query: (params) => ({ url: '/seller/reviews', params }), providesTags: ['Reviews'] }),
      replyReview: b.mutation({ query: ({ id, text }) => post(`/seller/reviews/${id}/reply`, { text }), invalidatesTags: ['Reviews'] }),
      allReviews: b.query({ query: (params) => ({ url: '/admin/reviews', params }), providesTags: ['Moderation'] }),
      /** `step` is keep, hide or show. After "no", the list is asked again, because a colleague may have been faster. */
      decideReview: b.mutation({ query: ({ kind, id, step, reason }) => post(`/admin/reviews/${kind}/${id}/${step}`, { reason }), invalidatesTags: ['Moderation'] }),
    }
  },
})

/** The backend's own words for a problem, or a general sentence when it did not answer. */
export const problemText = (error) => {
  const { message: m, retryAfter } = error?.data ?? {}
  if (retryAfter) return `Too many tries. Please try again in ${retryAfter < 90 ? `${retryAfter} seconds` : `${Math.ceil(retryAfter / 60)} minutes`}.`
  return (Array.isArray(m) ? m[0] : m) || 'We could not reach ApePola. Check your internet and try again.'
}
export const {
  useRegisterMutation, useSendCodeMutation, useVerifyMutation, useLoginMutation, useForgotPasswordMutation, useResetPasswordMutation, useChangePasswordMutation, useLogoutMutation, useMeQuery, useUpdateMeMutation,
  useQuoteQuery, useSetCartLineMutation, useRemoveCartLineMutation, useFavouritesQuery, useSetFavouriteMutation, useLazyProductQuery, useProductQuery, useProductsQuery, useStoresQuery, useReviewsQuery, useReportReviewMutation,
  useMyReviewsQuery, useReviewsToWriteQuery, useWriteReviewMutation, useShopReviewsQuery, useReplyReviewMutation, useAllReviewsQuery, useDecideReviewMutation,
  useMergeCartMutation, useAddressesQuery, useSaveAddressMutation, useRemoveAddressMutation, usePaymentMethodsQuery, usePlaceOrderMutation, useOrdersQuery, useOrderQuery, useOrderPaymentsQuery, useStartPaymentMutation, useBankTransferQuery, useSendSlipMutation,
  useCancelOrderMutation, useCancelParcelMutation, useInvoiceMutation, useProofMutation, useRefundsQuery, useSetRefundAccountMutation,
  useReturnOptionsQuery, useAskReturnMutation, useMyReturnsQuery, useMyReturnQuery, useMoveMyReturnMutation, usePrivateFileMutation, useTicketsQuery, useTicketQuery, useOpenTicketMutation, useWriteTicketMutation, useStaffTicketsQuery, useStaffTicketQuery, useOfficersQuery, useHandleTicketMutation, useShopReturnsQuery, useShopReturnQuery, useMoveShopReturnMutation,
  useStaffReturnsQuery, useStaffReturnQuery, useDecideReturnMutation, useCourierClaimsQuery, useMoveClaimMutation,
  useCustomSettingsQuery, useMyCustomSettingsQuery, useSaveCustomSettingsMutation, useCustomRequestsQuery, useCustomRequestQuery, useSendCustomRequestMutation, useChangeCustomRequestMutation, useMoveCustomRequestMutation, useOfferPreviewQuery, useCustomCheckoutMutation,
  useSaveStoreMutation, useStorePhotoMutation, useSellerReportQuery, useSellerStoreQuery, useSalesQuery, useMoveSaleMutation, usePackingSlipMutation, useSaleProofMutation,
  useDeliverySettingsQuery, useSaveDeliveryMutation, useCouriersQuery, useDeliveryPreviewQuery, useSavePickupMutation, useRemovePickupMutation,
  useSaveApplicationMutation, useSendDocumentMutation, useSendApplicationMutation, usePolicyQuery, useSellersQuery, useSellerQuery, useMoveSellerMutation, useDocumentLinkMutation, useDecideDocumentMutation,
  useAllCouriersQuery, useSaveCourierMutation, useAllPoliciesQuery, usePolicyVersionsQuery, usePublishPolicyMutation,
  useMyProductsQuery, useMyProductQuery, useSaveProductMutation, useAddPhotoMutation, useMoveProductMutation, useRemoveProductMutation, useStockHistoryQuery, useSetStockMutation,
  useSlipsQuery, useSlipFileMutation, useDecideSlipMutation, useAllRefundsQuery, useMoveRefundMutation,
  useBalanceQuery, useStatementQuery, useStatementFileMutation, useMyPayoutsQuery, useAskPayoutMutation, useSellerApplicationQuery, useBankCodeMutation, useChangeBankMutation,
  useProductChecksQuery, useProductCheckQuery, useDecideProductMutation, useTakeDownProductMutation,
  usePayoutsQuery, useMovePayoutMutation, useShopAccountsQuery, useDecideAccountMutation,
  useAdminReportQuery, useCommissionFileMutation, useStaffOrdersQuery, useStaffOrderQuery, usePeopleQuery, useSuspendPersonMutation, useSetRoleMutation, useAuditLogQuery,
  useRatesQuery, useSaveRatesMutation, useSaveSpecialRatesMutation, useEndSpecialRatesMutation, usePlansQuery, useSavePlanPriceMutation, useAllCategoriesQuery, useSaveCategoryMutation, usePlacesQuery, useSaveTownMutation,
  usePromoCodesQuery, useSavePromoCodeMutation, useBannersQuery, useSaveBannerMutation, useRemoveBannerMutation, useFeaturedQuery, useSaveFeaturedMutation,
} = api

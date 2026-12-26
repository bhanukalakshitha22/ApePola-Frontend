// Wholesale: businesses, offers, chat, quotations, orders and buying requests. Only the portals load this file.
import { api, post, sendWithFiles } from './api'

const PAGE = 50
/** Old and new messages in the right order, each one once. */
const joined = (a, b) => [...new Map([...a, ...b].map((m) => [m.id, m])).values()].sort((x, y) => x.seq - y.seq)
const chat = (id) => ({ type: 'Chat', id })
/** Inquiries and quotations of a chat. They change less often than the chat. */
const quotes = (id) => ({ type: 'Quotes', id })

const wholesale = api.enhanceEndpoints({ addTagTypes: ['Business', 'Offers', 'Chats', 'Chat', 'Quotes', 'Wholesale', 'BusinessReviews', 'Requests', 'BusinessReports'] }).injectEndpoints({
  endpoints: (b) => ({
    // ---- my business ----
    /** `isActive` says if this business can use wholesale now. */
    b2bProfile: b.query({ query: () => '/b2b/profile', providesTags: ['Business'] }),
    saveB2bProfile: b.mutation({ query: (body) => ({ url: '/b2b/profile', method: 'PUT', body }), invalidatesTags: ['Business'] }),
    /** One month of the Business plan, on PayHere's page. */
    payPlan: b.mutation({ query: (payer) => post('/seller/plan/pay', payer) }),

    // ---- other businesses ----
    businesses: b.query({ query: (params) => ({ url: '/b2b/businesses', params }), providesTags: ['Business'] }),
    business: b.query({ query: (id) => `/b2b/businesses/${encodeURIComponent(id)}`, providesTags: ['Business', 'Offers'] }),
    blocked: b.query({ query: () => '/b2b/blocked', providesTags: ['Business'] }),
    setBlocked: b.mutation({ query: ({ id, on }) => ({ url: `/b2b/blocked/${id}`, method: on ? 'PUT' : 'DELETE' }), invalidatesTags: ['Business', 'Chat', 'Chats', 'Requests'] }),
    reportBusiness: b.mutation({ query: ({ id, ...body }) => post(`/b2b/businesses/${id}/report`, body) }),

    // ---- my offers ----
    offers: b.query({ query: () => '/b2b/offers', providesTags: ['Offers'] }),
    saveOffer: b.mutation({ query: ({ id, ...body }) => ({ url: `/b2b/offers${id ? `/${id}` : ''}`, method: id ? 'PUT' : 'POST', body }), invalidatesTags: ['Offers', 'Requests'] }),
    removeOffer: b.mutation({ query: (id) => ({ url: `/b2b/offers/${id}`, method: 'DELETE' }), invalidatesTags: ['Offers', 'Requests'] }),

    // ---- chat ----
    chats: b.query({ query: (params) => ({ url: '/b2b/conversations', params }), providesTags: ['Chats'] }),
    chat: b.query({ query: (id) => `/b2b/conversations/${encodeURIComponent(id)}`, providesTags: (_r, _e, id) => [chat(id)] }),
    startChat: b.mutation({ query: (body) => post('/b2b/conversations', body), invalidatesTags: ['Chats'] }),
    closeChat: b.mutation({ query: (id) => post(`/b2b/conversations/${id}/close`), invalidatesTags: (_r, _e, id) => ['Chats', chat(id)] }),
    readChat: b.mutation({ query: ({ id, seq }) => post(`/b2b/conversations/${id}/read`, { seq }), invalidatesTags: ['Chats'] }),
    /** The newest messages, oldest first. `loadMessages` adds older and newer ones to this list. */
    messages: b.query({
      query: (id) => `/b2b/conversations/${encodeURIComponent(id)}/messages?size=${PAGE}`,
      transformResponse: (list) => ({ items: list.toReversed(), older: list.length === PAGE }),
      keepUnusedDataFor: 0,
    }),
    loadMessages: b.mutation({
      query: ({ id, ...where }) => ({ url: `/b2b/conversations/${id}/messages`, params: { ...where, size: PAGE } }),
      async onQueryStarted({ id, before }, { dispatch, queryFulfilled }) {
        let list
        try { list = (await queryFulfilled).data } catch { return }
        if (!list.length && !before) return
        dispatch(wholesale.util.updateQueryData('messages', id, (old) => ({ items: joined(old.items, list), older: before ? list.length === PAGE : old.older })))
      },
    }),
    sendMessage: b.mutation({
      queryFn: ({ id, ...body }, _api, _extra, ask) => sendWithFiles(`/b2b/conversations/${id}/messages`, body, ask),
      async onQueryStarted({ id }, { dispatch, queryFulfilled }) {
        let m
        try { m = (await queryFulfilled).data } catch { return }
        dispatch(wholesale.util.updateQueryData('messages', id, (old) => ({ ...old, items: joined(old.items, [m]) })))
      },
      // Also after "no": then this page learns why no message can be sent any more.
      invalidatesTags: (_r, _e, { id }) => ['Chats', chat(id)],
    }),

    // ---- inquiries and quotations ----
    sendInquiry: b.mutation({ query: (body) => post('/b2b/inquiries', body), invalidatesTags: (r) => ['Chats', ...(r ? [chat(r.conversationId), quotes(r.conversationId)] : [])] }),
    inquiries: b.query({ query: (id) => `/b2b/conversations/${encodeURIComponent(id)}/inquiries`, providesTags: (_r, _e, id) => [quotes(id)] }),
    quotations: b.query({ query: (id) => `/b2b/conversations/${encodeURIComponent(id)}/quotations`, providesTags: (_r, _e, id) => [quotes(id)] }),
    sendQuotation: b.mutation({ query: ({ id, ...body }) => post(`/b2b/conversations/${id}/quotations`, body), invalidatesTags: (_r, _e, { id }) => ['Chats', chat(id), quotes(id)] }),
    /** `step` is accept, decline or ask-changes. After "no", the list is asked again, because the other side may have been faster. */
    answerQuotation: b.mutation({ query: ({ id, step, reason }) => post(`/b2b/quotations/${id}/${step}`, step === 'accept' ? undefined : { reason }), invalidatesTags: (_r, _e, { chatId }) => ['Chats', 'Wholesale', chat(chatId), quotes(chatId)] }),

    // ---- orders and reviews ----
    wholesaleOrders: b.query({ query: (params) => ({ url: '/b2b/orders', params }), providesTags: ['Wholesale'] }),
    wholesaleOrder: b.query({ query: (id) => `/b2b/orders/${encodeURIComponent(id)}`, providesTags: ['Wholesale'] }),
    /** `step` is next (the supplier) or delivered (the buyer). */
    moveWholesaleOrder: b.mutation({ query: ({ id, step }) => post(`/b2b/orders/${id}/${step}`), invalidatesTags: ['Wholesale'] }),
    reviewBusiness: b.mutation({ query: ({ id, ...body }) => post(`/b2b/orders/${id}/review`, body), invalidatesTags: ['Wholesale', 'BusinessReviews', 'Business'] }),
    businessReviews: b.query({ query: ({ id, ...params }) => ({ url: `/b2b/businesses/${id}/reviews`, params }), providesTags: ['BusinessReviews'] }),
    replyBusinessReview: b.mutation({ query: ({ id, text }) => post(`/b2b/reviews/${id}/reply`, { text }), invalidatesTags: ['BusinessReviews'] }),
    reportBusinessReview: b.mutation({ query: ({ id, reason }) => post(`/reviews/business/${id}/report`, { reason }) }),

    // ---- buying requests ----
    requests: b.query({ query: (params) => ({ url: '/b2b/requirements', params }), providesTags: ['Requests'] }),
    request: b.query({ query: (id) => `/b2b/requirements/${encodeURIComponent(id)}`, providesTags: ['Requests'] }),
    publishRequest: b.mutation({ query: (body) => post('/b2b/requirements', body), invalidatesTags: ['Requests'] }),
    closeRequest: b.mutation({ query: (id) => post(`/b2b/requirements/${id}/close`), invalidatesTags: ['Requests'] }),
    opportunities: b.query({ query: (params) => ({ url: '/b2b/opportunities', params }), providesTags: ['Requests'] }),
    chatAboutRequest: b.mutation({ query: ({ id, text }) => post(`/b2b/opportunities/${id}/chat`, { text }), invalidatesTags: ['Requests', 'Chats'] }),
    skipRequest: b.mutation({ query: (id) => post(`/b2b/opportunities/${id}/not-interested`), invalidatesTags: ['Requests'] }),

    // ---- staff ----
    businessReports: b.query({ query: (params) => ({ url: '/admin/business-reports', params }), providesTags: ['BusinessReports'] }),
    /** `step` is start or close. */
    moveBusinessReport: b.mutation({ query: ({ id, step, reason }) => post(`/admin/business-reports/${id}/${step}`, reason && { reason }), invalidatesTags: ['BusinessReports', 'Audit'] }),
    /** A mutation, so it is never asked again without a click: every look is written down. */
    readReportedChat: b.mutation({ query: ({ id, before }) => ({ url: `/admin/business-reports/${id}/messages`, params: { before, size: PAGE } }) }),
  }),
})

export const REPORT_PAGE = PAGE
export const wholesaleApi = wholesale
export const {
  useB2bProfileQuery, useSaveB2bProfileMutation, usePayPlanMutation, useBusinessesQuery, useBusinessQuery, useBlockedQuery, useSetBlockedMutation, useReportBusinessMutation,
  useOffersQuery, useSaveOfferMutation, useRemoveOfferMutation,
  useChatsQuery, useChatQuery, useStartChatMutation, useCloseChatMutation, useReadChatMutation, useMessagesQuery, useLoadMessagesMutation, useSendMessageMutation,
  useSendInquiryMutation, useInquiriesQuery, useQuotationsQuery, useSendQuotationMutation, useAnswerQuotationMutation,
  useWholesaleOrdersQuery, useWholesaleOrderQuery, useMoveWholesaleOrderMutation, useReviewBusinessMutation, useBusinessReviewsQuery, useReplyBusinessReviewMutation, useReportBusinessReviewMutation,
  useRequestsQuery, useRequestQuery, usePublishRequestMutation, useCloseRequestMutation, useOpportunitiesQuery, useChatAboutRequestMutation, useSkipRequestMutation,
  useBusinessReportsQuery, useMoveBusinessReportMutation, useReadReportedChatMutation,
} = wholesale

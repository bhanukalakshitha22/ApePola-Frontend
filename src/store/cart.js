import { createSlice } from '@reduxjs/toolkit'

// The cart of a visitor who is not logged in, and choices that exist only in this browser. Prices are never kept here:
// they always come from the backend. After login, the products move to the account and `lines` becomes empty.
const empty = { lines: [], districtId: null, delivery: {}, promo: null }
const cart = createSlice({
  name: 'cart',
  initialState: { ...empty, loaded: false },
  reducers: {
    cartLoaded: (s, { payload }) => ({ ...empty, ...payload, loaded: true }),
    lineSet: (s, { payload: { variantId, quantity } }) => {
      const line = s.lines.find((l) => l.variantId === variantId)
      if (line) line.quantity = quantity
      else s.lines.push({ variantId, quantity })
    },
    lineRemoved: (s, { payload }) => { s.lines = s.lines.filter((l) => l.variantId !== payload) },
    linesMoved: (s) => { s.lines = [] },
    districtChosen: (s, { payload }) => {
      s.districtId = payload
      s.delivery = Object.fromEntries(Object.entries(s.delivery).filter(([, key]) => key.startsWith('pickup:'))) // pickup is possible from everywhere
    },
    deliveryChosen: (s, { payload: { storeId, key } }) => { s.delivery[storeId] = key },
    promoSet: (s, { payload }) => { s.promo = payload },
    /** After an order. The district stays, because the next order probably goes there too. */
    choicesCleared: (s) => { s.delivery = {}; s.promo = null },
  },
})
export const { cartLoaded, lineSet, lineRemoved, linesMoved, districtChosen, deliveryChosen, promoSet, choicesCleared } = cart.actions
export default cart.reducer

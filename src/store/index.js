import { configureStore } from '@reduxjs/toolkit'
import { api } from './api'
import cart from './cart'
import session from './session'

/** One store for each visit. The server makes a new one for each page, so visitors never share data. */
export const makeStore = () => configureStore({
  reducer: { session, cart, [api.reducerPath]: api.reducer },
  middleware: (defaults) => defaults().concat(api.middleware),
})

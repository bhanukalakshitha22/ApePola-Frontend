'use client'
import { useEffect, useState } from 'react'
import { Provider } from 'react-redux'
import { setupListeners } from '@reduxjs/toolkit/query'
import { makeStore } from '@/store'
import { LOGIN_HINT, api, mayBeLoggedIn, renewLogin } from '@/store/api'
import { cartLoaded } from '@/store/cart'
import { loggedOut } from '@/store/session'

const CART = 'ap.cart'
const read = () => { try { return JSON.parse(localStorage.getItem(CART)) ?? {} } catch { return {} } }

export default function StoreProvider({ children }) {
  const [store] = useState(makeStore)
  // Parts of the page wake up one after another. Each must first see what the server saw, also when the login is already known.
  const [first] = useState(() => store.getState())
  useEffect(() => {
    const { lines, districtId, delivery, promo } = read()
    store.dispatch(cartLoaded({ lines: Array.isArray(lines) ? lines : [], districtId: districtId ?? null, delivery: delivery ?? {}, promo: promo ?? null }))
    if (store.getState().session.status === 'starting') {
      if (mayBeLoggedIn()) renewLogin(store)
      else store.dispatch(loggedOut())
    }
    let last = store.getState().cart
    const stop = store.subscribe(() => {
      const { cart } = store.getState()
      if (cart === last) return
      last = cart
      const { loaded: _loaded, ...keep } = cart
      try { localStorage.setItem(CART, JSON.stringify(keep)) } catch { /* private window: the cart lasts until the page closes */ }
    })
    // A login, logout or a change of the cart in another tab counts here too.
    const other = (e) => {
      if (e.key === CART && e.newValue !== null) { const now = read(); last = null; store.dispatch(cartLoaded(now)) }
      if (e.key !== LOGIN_HINT) return
      if (e.newValue) renewLogin(store)
      else { store.dispatch(loggedOut()); store.dispatch(api.util.resetApiState()) }
    }
    window.addEventListener('storage', other)
    const stopFocus = setupListeners(store.dispatch) // orders look for news when the customer comes back to the page
    return () => { stop(); stopFocus(); window.removeEventListener('storage', other) }
  }, [store])
  return <Provider store={store} serverState={first}>{children}</Provider>
}

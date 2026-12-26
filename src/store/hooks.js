'use client'
import { useMemo, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { skipToken } from '@reduxjs/toolkit/query/react'
import { useApp } from '@/context/AppContext'
import { localize, useNavigate } from '@/lib/router'
import { problemText, useFavouritesQuery, useLazyProductQuery, useMergeCartMutation, useQuoteQuery, useStartPaymentMutation, useRemoveCartLineMutation, useSetCartLineMutation, useSetFavouriteMutation } from './api'
import { deliveryChosen, districtChosen, lineRemoved, lineSet, promoSet } from './cart'

export const useSessionStatus = () => useSelector((s) => s.session.status)

/** The same cart for everyone: a visitor's cart is in the browser, a customer's cart is in the account.
 *  With `prices`, a visitor's cart is also priced by the backend. Only the cart page needs that. */
export function useCart({ prices = false } = {}) {
  const status = useSessionStatus()
  const { loaded, lines, districtId, delivery, promo } = useSelector((s) => s.cart)
  const dispatch = useDispatch()
  const mine = status === 'user'
  const ready = loaded && status !== 'starting'
  const args = useMemo(() => ({
    lines: mine ? null : lines,
    choice: { ...(districtId && { districtId }), ...(promo && { promoCode: promo }), delivery: Object.entries(delivery).map(([storeId, key]) => ({ storeId, key })) },
  }), [mine, lines, districtId, promo, delivery])
  const needed = mine || (prices && lines.length > 0)
  const { data, currentData, error, isFetching, refetch } = useQuoteQuery(ready && needed ? args : skipToken, { refetchOnMountOrArgChange: 30 })
  // While a new price is on its way, the last one stays on the screen. An empty visitor's cart needs no price.
  const quote = needed ? data : undefined
  const [setLine, setting] = useSetCartLineMutation()
  const [removeLine, removing] = useRemoveCartLineMutation()
  const items = quote?.parcels.flatMap((p) => p.items) ?? []
  const moving = useMergeCartMutation({ fixedCacheKey: 'merge' })[1].isLoading // just logged in: the visitor's cart is on its way

  return {
    ready, quote, items, error, refetch, districtId, promo, mine,
    loading: !ready || (needed && !data && !error) || (moving && !items.length),
    /** The amounts on the screen are not the newest ones. */
    updating: isFetching || (!!data && !currentData && !error) || setting.isLoading || removing.isLoading,
    count: mine ? items.reduce((n, i) => n + i.quantity, 0) : lines.reduce((n, l) => n + l.quantity, 0),
    quantityOf: (variantId) => (mine ? items.find((i) => i.variantId === variantId)?.quantity : lines.find((l) => l.variantId === variantId)?.quantity) ?? 0,
    set: async (variantId, quantity) => { if (mine) await setLine({ variantId, quantity }).unwrap(); else dispatch(lineSet({ variantId, quantity })) },
    remove: async (variantId) => { if (mine) await removeLine(variantId).unwrap(); else dispatch(lineRemoved(variantId)) },
    chooseDistrict: (id) => dispatch(districtChosen(id)),
    chooseDelivery: (storeId, key) => dispatch(deliveryChosen({ storeId, key })),
    setPromo: (code) => dispatch(promoSet(code)),
  }
}

/** Add to cart, with a message. Gives true when the product is in the cart. */
export function useAddToCart() {
  const cart = useCart()
  const { toast } = useApp()
  const navigate = useNavigate()
  const [loadProduct] = useLazyProductQuery()
  const add = async (product, option, quantity) => {
    if (cart.loading) { toast('One moment, your cart is loading.'); return false }
    const have = cart.quantityOf(option.id)
    const total = Math.min(have + quantity, product.maxQty)
    if (total <= have) { toast(`You already have the most you can order (${product.maxQty}).`, 'error'); return false }
    try { await cart.set(option.id, total) } catch (e) { toast(problemText(e), 'error'); return false }
    toast('Added to cart')
    return true
  }
  /** From a product card. A product with options opens its page, because the customer must choose. */
  const addFromCard = async (card) => {
    const { data: product, error } = await loadProduct(card.slug)
    if (!product) return toast(problemText(error), 'error')
    if (product.options.length > 1) return navigate(`/products/${card.slug}`)
    if (!product.availability.canOrder) return toast('This product can’t be ordered now.', 'error')
    return add(product, product.options[0], cart.quantityOf(product.options[0].id) ? 1 : product.minQty)
  }
  return { add, addFromCard }
}

export function useFavourites() {
  const mine = useSessionStatus() === 'user'
  const { toast } = useApp()
  const navigate = useNavigate()
  const { data: list = [], isLoading } = useFavouritesQuery(mine ? undefined : skipToken)
  const [change] = useSetFavouriteMutation()
  const ids = useMemo(() => new Set(mine ? list.map((p) => p.id) : []), [mine, list])
  return {
    list: mine ? list : [], isLoading, has: (id) => ids.has(id),
    toggle: async (product) => {
      if (!mine) { toast('Log in to save your favourites.'); return navigate(`/login?next=${encodeURIComponent(`/products/${product.slug}`)}`) }
      const r = await change({ product, on: !ids.has(product.id) })
      if (r.error) toast(problemText(r.error), 'error')
    },
  }
}

/** Leaves this website for PayHere's own page. The browser's Back button then comes to the order, not to an empty checkout. */
export function goToPayHere({ url, fields }, back) {
  const form = document.createElement('form')
  form.method = 'POST'
  form.action = url
  for (const [name, value] of Object.entries(fields)) form.append(Object.assign(document.createElement('input'), { type: 'hidden', name, value }))
  document.body.append(form)
  window.history.replaceState(window.history.state, '', back)
  window.addEventListener('pageshow', (e) => { if (e.persisted) window.location.reload() })
  form.submit()
}
/** Starts the payment of an order. Card and LankaQR open PayHere. Gives the problem, or null. */
export function usePay() {
  const { lang } = useApp()
  const [start] = useStartPaymentMutation()
  const [leaving, setLeaving] = useState(false)
  const pay = async (number, method, payer) => {
    setLeaving(true)
    const { data, error } = await start({ number, method, language: lang, ...payer })
    if (data?.form) goToPayHere(data.form, localize(`/account/orders/${number}`, lang))
    else setLeaving(false)
    return error ? problemText(error) : null
  }
  return { pay, leaving }
}

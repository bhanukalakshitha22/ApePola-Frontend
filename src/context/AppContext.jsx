'use client'
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import { localize, stripLocale } from '@/lib/i18n-routing'
import { strings } from '@/i18n'
import { productById, effectivePrice, priceFor, maxOrder, promoCodes, sellerById } from '@/data/catalog'
import { sampleOrders, customerAddresses } from '@/data/operations'
import { defaultDeliveryConfigs, deliveryOptions, defaultOption, makeTracking, makePickupCode } from '@/data/delivery'
import { availabilityOf } from '@/data/availability'

const AppContext = createContext(null)

// The server renders with the defaults (that HTML is what Google indexes); the browser then
// loads the visitor's saved cart, orders etc. from localStorage after hydration.
export function usePersistent(key, initial) {
  const [value, setValue] = useState(initial)
  const [loaded, setLoaded] = useState(false)
  useEffect(() => {
    try {
      const raw = localStorage.getItem(key)
      if (raw) setValue(JSON.parse(raw))
    } catch { /* ignore corrupt storage */ }
    setLoaded(true)
  }, [key])
  useEffect(() => {
    if (loaded) localStorage.setItem(key, JSON.stringify(value))
  }, [key, value, loaded])
  return [value, setValue, loaded]
}


export function AppProvider({ children, lang = 'en' }) {
  const router = useRouter()
  const pathname = usePathname()
  // Language lives in the URL (/si/…, /ta/…) so each language is a separate, indexable page.
  const setLang = useCallback((l) => {
    document.cookie = `gh.lang=${l}; path=/; max-age=31536000; samesite=lax`
    router.push(localize(stripLocale(pathname || '/'), l) + window.location.search)
  }, [router, pathname])
  const [cart, setCart, hydrated] = usePersistent('gh.cart', [])
  const [saved, setSaved] = usePersistent('gh.saved', [])
  const [favourites, setFavourites] = usePersistent('gh.favs', ['p7', 'p12'])
  const [orders, setOrders] = usePersistent('gh.orders.v2', sampleOrders)
  // Delivery (FR-11 / FR-12): seller-configured options, customer's district and per-store choice
  const [deliveryConfigs, setDeliveryConfigs] = usePersistent('gh.deliveryConfigs', defaultDeliveryConfigs)
  const [deliveryDistrict, setDeliveryDistrict] = usePersistent('gh.district', customerAddresses.find((a) => a.default).district)
  const [deliveryChoices, setDeliveryChoices] = usePersistent('gh.deliveryChoices', {})
  const [user, setUser] = usePersistent('gh.user', { name: 'Ishara Dissanayake', role: 'customer', email: 'ishara@example.lk' })
  const [promo, setPromo] = usePersistent('gh.promo', null)
  const [addresses, setAddresses] = usePersistent('gh.addresses', customerAddresses)
  const [toasts, setToasts] = useState([])

  const t = useCallback((key) => strings[lang]?.[key] ?? strings.en[key] ?? key, [lang])

  const toast = useCallback((message, tone = 'success') => {
    const id = Math.random().toString(36).slice(2)
    setToasts((x) => [...x, { id, message, tone }])
    setTimeout(() => setToasts((x) => x.filter((y) => y.id !== id)), 2800)
  }, [])

  const addToCart = useCallback((productId, qty = 1, variant = null) => {
    const prod = productById(productId)
    if (!availabilityOf(prod, new Date()).canOrder) { toast(`${prod.name} can’t be ordered now`, 'error'); return }
    setCart((c) => {
      const key = `${productId}|${variant ?? ''}`
      const existing = c.find((i) => i.key === key)
      if (existing) return c.map((i) => (i.key === key ? { ...i, qty: Math.min(i.qty + qty, maxOrder(prod)) } : i))
      return [...c, { key, productId, qty: Math.max(qty, prod.minQty), variant }]
    })
    toast(`${prod.name} added to cart`)
  }, [setCart, toast])

  const updateQty = (key, qty) => setCart((c) => c.map((i) => (i.key === key ? { ...i, qty } : i)))
  const removeFromCart = (key) => setCart((c) => c.filter((i) => i.key !== key))
  const saveForLater = (key) => {
    const item = cart.find((i) => i.key === key)
    if (!item) return
    setSaved((s) => [...s.filter((i) => i.key !== key), item])
    removeFromCart(key)
    toast('Saved for later')
  }
  const moveToCart = (key) => {
    const item = saved.find((i) => i.key === key)
    if (!item) return
    setSaved((s) => s.filter((i) => i.key !== key))
    setCart((c) => [...c.filter((i) => i.key !== key), item])
  }
  const clearCart = () => { setCart([]); setPromo(null) }

  const toggleFavourite = (id) => {
    setFavourites((f) => (f.includes(id) ? f.filter((x) => x !== id) : [...f, id]))
  }

  const updateDeliveryConfig = (sellerId, cfg) => setDeliveryConfigs((c) => ({ ...c, [sellerId]: cfg }))
  const chooseDelivery = (sellerId, key) => setDeliveryChoices((c) => ({ ...c, [sellerId]: key }))
  const optionsFor = useCallback(
    (sellerId, subtotal = 0, district = deliveryDistrict) => deliveryOptions(deliveryConfigs[sellerId] ?? defaultDeliveryConfigs[sellerId], sellerById(sellerId).district, district, subtotal),
    [deliveryConfigs, deliveryDistrict],
  )

  // Cart grouped by seller => future suborders (FR-07 / FR-08), each with its own delivery option
  const cartSummary = useMemo(() => {
    const groups = {}
    // Different options of one product (e.g. sizes) count together towards its quantity price.
    const units = {}
    for (const item of cart) units[item.productId] = (units[item.productId] ?? 0) + item.qty
    let tierSavings = 0
    const now = new Date()
    const unavailable = []
    for (const item of cart) {
      const prod = productById(item.productId)
      if (!prod) continue
      groups[prod.sellerId] ??= { sellerId: prod.sellerId, items: [], subtotal: 0, readyBy: null }
      const { canOrder, ready } = availabilityOf(prod, now)
      if (!canOrder) unavailable.push({ product: prod })
      if (ready && ready > (groups[prod.sellerId].readyBy ?? '')) groups[prod.sellerId].readyBy = ready
      const unitPrice = priceFor(prod, units[item.productId])
      const line = unitPrice * item.qty
      const saved = (effectivePrice(prod) - unitPrice) * item.qty
      tierSavings += saved
      groups[prod.sellerId].items.push({ ...item, product: prod, unitPrice, units: units[item.productId], line, saved })
      groups[prod.sellerId].subtotal += line
    }
    const list = Object.values(groups).map((g) => {
      const options = optionsFor(g.sellerId, g.subtotal)
      const chosen = options.find((o) => o.key === deliveryChoices[g.sellerId]) || defaultOption(options)
      return { ...g, options, chosen, delivery: chosen?.fee ?? 0 }
    })
    const subtotal = list.reduce((s, g) => s + g.subtotal, 0)
    let delivery = list.reduce((s, g) => s + g.delivery, 0)
    let discount = 0
    const code = promo && promoCodes[promo]
    if (code?.type === 'percent') discount = Math.round((subtotal * code.value) / 100)
    if (code?.type === 'flat') discount = Math.min(code.value, subtotal)
    if (code?.type === 'shipping') delivery = 0
    const count = cart.reduce((s, i) => s + i.qty, 0)
    const blocked = list.filter((g) => !g.chosen)
    return { groups: list, subtotal, tierSavings, delivery, discount, total: subtotal + delivery - discount, count, blocked, unavailable }
  }, [cart, promo, optionsFor, deliveryChoices])

  /** Creates an order from the cart, or from an accepted custom offer (`custom` = { summary, info }). */
  const placeOrder = (details, custom) => {
    const summary = custom?.summary ?? cartSummary
    const id = `ORD-${24200 + Math.floor(Math.random() * 700)}`
    const letters = 'ABCDEFGHIJ'
    const freeShip = !custom && promo && promoCodes[promo]?.type === 'shipping'
    const methods = new Set(summary.groups.map((g) => g.chosen.method))
    const order = {
      id,
      date: new Date().toISOString(),
      fulfilment: methods.size === 1 && methods.has('pickup') ? 'pickup' : methods.has('pickup') ? 'mixed' : 'delivery',
      payment: details.payment,
      paymentStatus: ['card', 'qr'].includes(details.payment) ? 'Paid' : details.payment === 'bank' ? 'Awaiting verification' : 'Pending',
      address: methods.size === 1 && methods.has('pickup') ? null : details.address,
      buyer: user?.name,
      ...(details.gift && { gift: details.gift }),
      subtotal: summary.subtotal,
      delivery: summary.delivery,
      discount: summary.discount,
      total: summary.total,
      suborders: summary.groups.map((g, i) => {
        const o = g.chosen
        return {
          id: `${id}-${letters[i]}`,
          sellerId: g.sellerId,
          status: custom ? 'Accepted' : 'Placed', // the seller already agreed to a custom offer
          ...(custom && { custom: custom.info }),
          readyBy: g.readyBy,
          shipping: {
            method: o.method,
            fee: freeShip ? 0 : o.fee,
            eta: o.eta,
            ...(o.method === 'courier' && { partnerId: o.partnerId }),
            ...(o.method === 'pickup' && { location: o.location, pickupCode: makePickupCode() }),
          },
          items: g.items.map((it) => ({ productId: it.productId, qty: it.qty, price: it.unitPrice, variant: it.variant })),
        }
      }),
    }
    setOrders((o) => [order, ...o])
    if (!custom) clearCart()
    return order
  }

  const value = {
    lang, setLang, t, hydrated,
    cart, addToCart, updateQty, removeFromCart, clearCart, saved, saveForLater, moveToCart,
    cartSummary, promo, setPromo,
    favourites, toggleFavourite,
    orders, setOrders, placeOrder,
    deliveryConfigs, updateDeliveryConfig, deliveryDistrict, setDeliveryDistrict, deliveryChoices, chooseDelivery, optionsFor,
    user, setUser, addresses, setAddresses,
    toast, toasts,
  }
  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

export const useApp = () => useContext(AppContext)

export const money = (n) => `Rs. ${Math.round(n).toLocaleString('en-LK')}`
export const fmtDate = (d, withTime = false) =>
  new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', ...(withTime ? { hour: '2-digit', minute: '2-digit' } : {}) })

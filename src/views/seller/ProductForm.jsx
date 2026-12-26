'use client'
import { useRef, useState } from 'react'
import { ArrowLeft, Send } from 'lucide-react'
import { AvailabilityEditor } from '@/components/availability'
import { CustomSettings } from '@/components/customOrders'
import { Chip, Wait } from '@/components/order'
import { OptionsEditor, PhotoPicker, TextFields, TierEditor } from '@/components/productFields'
import { ShopGate } from '@/components/ShopGate'
import { useSite } from '@/components/SiteData'
import { EmptyState } from '@/components/ui'
import { useApp } from '@/context/AppContext'
import { customBody, customForm, customProblem } from '@/lib/customOrders'
import { blankForm, changedContent, contentForm, countsStock, detailsOf, formProblem, optionRows, productLook, toForm } from '@/lib/myProduct'
import { Link, useNavigate, useParams } from '@/lib/router'
import { pick } from '@/lib/site'
import { problemText, useAddPhotoMutation, useMoveProductMutation, useMyCustomSettingsQuery, useMyProductQuery, useSaveCustomSettingsMutation, useSaveProductMutation } from '@/store/api'

const UNITS = ['piece', 'set', 'pair', 'kg', '500 g', '250 g', '100 g', 'litre', 'bottle', 'pack', 'box', 'dozen']
const Card = ({ title, children }) => <section className="card space-y-5 p-5"><h2 className="font-bold">{title}</h2>{children}</section>

/** What the seller must know about this product now. */
function Notice({ product: p, onTakeBack, busy }) {
  const back = <button type="button" disabled={busy} className="btn-outline bg-white px-3 py-1.5 text-xs" onClick={onTakeBack}>Take it back</button>
  const box = (tone, text, action) => <div role="status" className={`flex flex-wrap items-center justify-between gap-3 rounded-xl p-4 text-sm ${tone}`}><span className="min-w-0 break-words">{text}</span>{action}</div>
  if (p.status === 'waiting') return box('bg-sky-50 text-sky-800', 'We are checking this product. You can change the price and the stock rules now. To change the photos, name, description or category, take it back first.', back)
  if (p.waitingEdit) return box('bg-sky-50 text-sky-800', 'We are checking your changes, which you see here. Customers see the old version until then.', back)
  if (p.status === 'rejected') return box('bg-rose-50 text-rose-800', <>We did not accept this product: <b>{p.reason}</b> Please correct it and send it again.</>)
  if (p.lastCheck?.kind === 'edit' && p.lastCheck.status === 'rejected') return box('bg-rose-50 text-rose-800', <>We did not accept your last change: <b>{p.lastCheck.reason}</b> Customers still see the old version.</>)
  return null
}

/** `custom` is what the seller saved about custom orders. */
function Form({ start, custom }) {
  const { lang, toast } = useApp()
  const site = useSite()
  const navigate = useNavigate()
  const [product, setProduct] = useState(start) // empty until a new product is saved the first time
  const [form, setForm] = useState(() => (start ? toForm(start) : blankForm()))
  const [wishes, setWishes] = useState(() => customForm(custom))
  const [savedWishes, setSavedWishes] = useState(() => JSON.stringify(customBody(customForm(custom))))
  const [problem, setProblem] = useState('')
  const [busy, setBusy] = useState('')
  const working = useRef(false) // a fast double click must not make two products
  const [saveProduct] = useSaveProductMutation()
  const [addPhoto] = useAddPhotoMutation()
  const [move] = useMoveProductMutation()
  const [saveWishes] = useSaveCustomSettingsMutation()
  const set = (patch) => setForm((f) => ({ ...f, ...patch }))

  const approved = ['live', 'hidden'].includes(product?.status)
  const locked = product?.status === 'waiting'
  const changed = product ? changedContent(form, contentForm(product)) : {}
  const check = approved && Object.keys(changed).length > 0
  const main = site.categories.find((c) => c.children.some((s) => s.id === form.categoryId))
  const food = main?.needsFoodDetails || main?.children.find((s) => s.id === form.categoryId)?.needsFoodDetails || !!form.ingredients || !!form.shelfLife
  const counted = countsStock(form.type)

  /** Saves in steps, and remembers each one. After a problem, "save" continues where it stopped. */
  const run = async (send) => {
    const need = ({ data, error }) => { if (error) throw error; return data }
    let id = product?.id
    let now = product
    if (!id) {
      const { texts, categoryId } = changedContent(form, { ...blankForm(), categoryId: null })
      now = need(await saveProduct({ ...detailsOf(form), texts, categoryId }))
      id = now.id
      setProduct(now)
      set({ options: optionRows(now) })
    }
    const photos = await Promise.all(form.photos.map(async (p) => {
      if (p.id) return p
      const { data, error } = await addPhoto({ id, file: p.blob })
      if (error) return { ...p, error }
      const sent = { key: data.id, id: data.id, url: p.url }
      setForm((f) => ({ ...f, photos: f.photos.map((x) => (x.key === p.key ? sent : x)) }))
      return sent
    }))
    const failed = photos.find((p) => p.error)
    if (failed) throw failed.error
    const content = changedContent({ ...form, photos }, contentForm(now))
    if (product || content.images) now = need(await saveProduct({ id, ...(product && detailsOf(form)), ...content }))
    setProduct(now)
    setForm(toForm(now))
    const next = customBody(wishes)
    if (JSON.stringify(next) !== savedWishes) { need(await saveWishes({ id, ...next })); setSavedWishes(JSON.stringify(next)) }
    if (send) need(await move({ id, step: 'submit' }))
  }
  const submit = async (e) => {
    e.preventDefault()
    if (working.current) return
    const send = e.nativeEvent.submitter?.value === 'send'
    const wrong = formProblem(form) ?? ((send || check) && !form.photos.length ? 'Add at least one photo.' : customProblem(wishes))
    setProblem(wrong ?? '')
    if (wrong) return
    working.current = true
    setBusy(send ? 'send' : 'save')
    try {
      await run(send)
      toast(send ? 'Sent. We tell you when it is in the shop.' : check ? 'Saved. We check your changes now.' : approved ? 'Saved. Customers see it within a minute.' : 'Saved')
      navigate('/seller/products')
    } catch (error) {
      setProblem(problemText(error))
      working.current = false
      setBusy('')
    }
  }
  const takeBack = async () => {
    const { data, error } = await move({ id: product.id, step: 'take-back' })
    if (error) return toast(problemText(error), 'error')
    setProduct(data)
    set(contentForm(data))
    toast('Taken back')
  }

  const field = (key, label, props, hint) => <label className="block"><span className="label">{label}</span><input className="input" value={form[key]} onChange={(e) => set({ [key]: e.target.value })} {...props} />{hint && <span className="mt-1 block text-xs text-slate-500">{hint}</span>}</label>
  const money = { type: 'number', min: 1, max: 10000000, step: '0.01', inputMode: 'decimal' }
  const whole = { type: 'number', min: 1, max: 1000000, required: true }
  return (
    <form onSubmit={submit} className="mx-auto max-w-3xl space-y-5">
      <div>
        <Link to="/seller/products" className="inline-flex items-center gap-1 text-sm font-semibold text-brand-700"><ArrowLeft size={15} /> Products</Link>
        <div className="mt-1 flex flex-wrap items-center gap-3"><h1 className="text-2xl font-extrabold">{product ? 'Edit product' : 'Add a product'}</h1>{product && <Chip look={productLook(product.status)} />}</div>
      </div>
      {product && <Notice product={product} onTakeBack={takeBack} busy={!!busy} />}
      <fieldset disabled={locked || !!busy} className={`min-w-0 ${locked ? 'opacity-60' : ''}`}>
        <Card title="What is it?">
          <PhotoPicker photos={form.photos} onChange={(next) => setForm((f) => ({ ...f, photos: next(f.photos) }))} />
          <TextFields names={form.names} descs={form.descs} onChange={set} />
          <label className="block"><span className="label">Category</span>
            <select required className="input" value={form.categoryId} onChange={(e) => set({ categoryId: e.target.value })}>
              <option value="">Choose</option>
              {form.categoryId && !main && <option value={form.categoryId}>The old category, which is closed now</option>}
              {site.categories.map((c) => <optgroup key={c.id} label={pick(c.name, lang)}>{c.children.map((s) => <option key={s.id} value={s.id}>{pick(s.name, lang)}</option>)}</optgroup>)}
            </select>
          </label>
        </Card>
      </fieldset>
      <fieldset disabled={!!busy} className="min-w-0 space-y-5">
        {food && (
          <Card title="Food details">
            <label className="block"><span className="label">Ingredients</span><textarea rows={2} maxLength={2000} className="input" placeholder="e.g. Rice flour, coconut milk, jaggery" value={form.ingredients} onChange={(e) => set({ ingredients: e.target.value })} /></label>
            {field('shelfLife', 'How long does it stay good?', { maxLength: 200, placeholder: 'e.g. 2 weeks in a cool place' })}
          </Card>
        )}
        <Card title="Price">
          <div className="grid gap-4 sm:grid-cols-3">
            {field('price', 'Normal price (Rs.)', { ...money, required: true })}
            {field('discountPrice', 'Lower price now (Rs.)', { ...money, placeholder: 'No discount' })}
            {field('unit', 'For one', { required: true, maxLength: 40, list: 'units', placeholder: 'e.g. piece or kg' })}
            <datalist id="units">{UNITS.map((u) => <option key={u} value={u} />)}</datalist>
            {field('minQty', 'Fewest in one order', whole)}
            {field('maxQty', 'Most in one order', whole)}
          </div>
          <TierEditor form={form} onChange={set} />
        </Card>
        <Card title="Stock and time">
          <AvailabilityEditor form={form} onChange={set} />
          <OptionsEditor form={form} counted={counted} onChange={set} />
        </Card>
        <CustomSettings value={wishes} onChange={setWishes} />
      </fieldset>
      <div className="card space-y-4 p-5">
        <p className="text-sm text-slate-600">{check ? 'We check the new photos, name, description or category first. Customers see the old version until then. Your other changes are in the shop at once.' : approved ? 'Price, stock and time change at once. We check new photos, names, descriptions and categories first.' : locked ? 'Your changes here do not stop our check.' : 'We check every new product before customers can see it.'}</p>
        {problem && <p role="alert" className="text-sm font-semibold text-rose-700">{!start && product && 'Your product is saved as a draft. '}{problem}</p>}
        <div className="flex flex-wrap justify-end gap-2">
          <Link to="/seller/products" className="btn-ghost">Cancel</Link>
          {approved || locked ? <button disabled={!!busy} className="btn-primary">{busy ? 'One moment…' : check ? 'Save and send for checking' : 'Save'}</button> : (
            <>
              <button value="save" disabled={!!busy} className="btn-outline">{busy === 'save' ? 'One moment…' : 'Save for later'}</button>
              <button value="send" disabled={!!busy} className="btn-primary"><Send size={15} /> {busy === 'send' ? 'One moment…' : 'Send for checking'}</button>
            </>
          )}
        </div>
      </div>
    </form>
  )
}

function Edit({ id }) {
  const product = useMyProductQuery(id)
  const custom = useMyCustomSettingsQuery(id)
  const error = product.error ?? custom.error
  const refetch = () => { product.refetch(); custom.refetch() }
  if (product.data && custom.data) return <Form key={id} start={product.data} custom={custom.data} />
  if (!error) return <Wait />
  if ([400, 404].includes(error.status)) return <EmptyState emoji="🔎" title="We can’t find this product" action={<Link to="/seller/products" className="btn-primary">Your products</Link>} />
  return <EmptyState emoji="🌧️" title="We can’t show this now" text={problemText(error)} action={<button className="btn-primary" onClick={refetch}>Try again</button>} />
}
export function SellerProductForm() {
  const { id } = useParams()
  return <ShopGate path={id ? `/seller/products/${id}` : '/seller/products/new'} text="Log in to change the products of your shop.">{id ? <Edit id={id} /> : <Form />}</ShopGate>
}

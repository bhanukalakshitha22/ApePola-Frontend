// Server-rendered local landing pages, e.g. /ratnapura/baskets and /ratnapura.
// Everything Google needs (heading, copy, products, sellers, delivery, FAQ, JSON-LD) is in the first HTML.
import NextLink from 'next/link'
import { MapPin, Truck, Store, Bike, BadgeCheck, ChevronRight, Star, HelpCircle } from 'lucide-react'
import { ProductCard, StoreCard } from '@/components/shop'
import { localize } from '@/lib/i18n-routing'
import { rs } from '@/lib/product'
import { pick } from '@/lib/site'
import { landingCopy, districtCopy, landingFaq, breadcrumbJsonLd, faqJsonLd, itemListJsonLd, JsonLd } from '@/lib/seo'

const ui = {
  en: { seller: 'local seller', product: 'product', home: 'Home', districts: 'Districts', products: 'products', sellers: 'local sellers', avg: 'average rating', from: 'from', getIt: 'How to get it in', deliver: 'Seller delivery', courier: 'Courier', pickup: 'Free self-pickup', sellersIn: 'Sellers near you', moreIn: 'More from', elsewhere: 'Elsewhere in Sri Lanka', faq: 'Questions', reviews: 'reviews', shopAll: 'Browse everything', browse: 'What you can buy in' },
  si: { home: 'මුල් පිටුව', districts: 'දිස්ත්‍රික්ක', products: 'නිෂ්පාදන', sellers: 'දේශීය විකුණුම්කරුවන්', avg: 'සාමාන්‍ය ඇගයීම', from: 'සිට', getIt: 'ලබා ගන්නා ආකාරය —', deliver: 'විකුණුම්කරුගේ බෙදාහැරීම', courier: 'කුරියර්', pickup: 'නොමිලේ ලබාගැනීම', sellersIn: 'ඔබ අසල විකුණුම්කරුවන්', moreIn: 'තවත්', elsewhere: 'ලංකාවේ වෙනත් ප්‍රදේශවල', faq: 'ප්‍රශ්න', reviews: 'සමාලෝචන', shopAll: 'සියල්ල බලන්න', browse: 'මිලදී ගත හැකි දේ —' },
  ta: { home: 'முகப்பு', districts: 'மாவட்டங்கள்', products: 'பொருட்கள்', sellers: 'உள்ளூர் விற்பனையாளர்கள்', avg: 'சராசரி மதிப்பீடு', from: 'முதல்', getIt: 'பெறும் வழிகள் —', deliver: 'விற்பனையாளர் டெலிவரி', courier: 'கூரியர்', pickup: 'இலவச நேரடி பெறுதல்', sellersIn: 'அருகிலுள்ள விற்பனையாளர்கள்', moreIn: 'மேலும்', elsewhere: 'இலங்கையின் பிற பகுதிகளில்', faq: 'கேள்விகள்', reviews: 'மதிப்புரைகள்', shopAll: 'அனைத்தையும் பார்க்க', browse: 'வாங்கக்கூடியவை —' },
}

const L = ({ lang, to, ...rest }) => <NextLink href={localize(to, lang)} {...rest} />
const capital = (x) => x.charAt(0).toUpperCase() + x.slice(1)

function Crumbs({ lang, items }) {
  return (
    <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1 text-sm text-brand-100">
      {items.map(([label, to], i) => (
        <span key={to} className="flex items-center gap-1">
          {i > 0 && <ChevronRight size={14} className="opacity-60" />}
          {i < items.length - 1 ? <L lang={lang} to={to} className="hover:text-white">{label}</L> : <span aria-current="page" className="font-semibold text-white">{label}</span>}
        </span>
      ))}
    </nav>
  )
}

function Hero({ lang, crumbs, h1, intro, stats }) {
  return (
    <section className="relative overflow-hidden bg-gradient-to-br from-brand-800 via-brand-700 to-brand-600 text-white">
      <div className="leaf-pattern absolute inset-0 opacity-30" />
      <div className="container-x relative py-10 md:py-14">
        <Crumbs lang={lang} items={crumbs} />
        <h1 className="mt-4 max-w-3xl text-3xl font-extrabold leading-tight md:text-5xl">{h1}</h1>
        <p className="mt-4 max-w-2xl text-base leading-relaxed text-brand-50 md:text-lg">{intro}</p>
        <div className="mt-6 flex flex-wrap gap-3 text-sm">
          {stats.map(([icon, text]) => (
            <span key={text} className="flex items-center gap-2 rounded-full bg-white/15 px-4 py-1.5 font-semibold backdrop-blur">{icon}{text}</span>
          ))}
        </div>
      </div>
    </section>
  )
}

export function LocationTopicLanding({ lang, facts }) {
  const t = ui[lang]
  const { site, district, topic } = facts
  const copy = landingCopy(facts, lang)
  const faq = landingFaq(facts, lang)
  const dSlug = district.slug
  const D = pick(district.name, lang)
  const short = (slug) => capital(site.categoryShort(slug, lang))
  const crumbs = [[t.home, '/'], [D, `/${dSlug}`], [capital(pick(topic.name, lang)), `/${dSlug}/${topic.slug}`]]
  const siblings = site.topicsOf(district.id).filter((x) => x !== topic.slug)
  const elsewhere = site.activeDistricts().filter((d) => d.id !== district.id && site.productsIn({ districtId: d.id, category: topic.slug }))

  return (
    <>
      <JsonLd data={breadcrumbJsonLd(crumbs, lang)} />
      <JsonLd data={itemListJsonLd(facts.items, lang)} />
      <JsonLd data={faqJsonLd(faq)} />
      <Hero
        lang={lang}
        crumbs={crumbs}
        h1={copy.h1}
        intro={copy.intro}
        stats={[
          [<BadgeCheck key="a" size={16} className="text-sun-300" />, `${facts.total} ${lang === 'en' && facts.total === 1 ? t.product : t.products}`],
          [<Store key="b" size={16} className="text-sun-300" />, `${facts.sellers.length} ${lang === 'en' && facts.sellers.length === 1 ? t.seller : t.sellers}`],
          ...(facts.reviews ? [[<Star key="c" size={16} className="fill-sun-300 text-sun-300" />, `${facts.rating} ${t.avg} · ${facts.reviews} ${t.reviews}`]] : []),
          [<span key="d">🏷️</span>, facts.minPrice === facts.maxPrice ? rs(facts.minPrice) : `${rs(facts.minPrice)} – ${facts.maxPrice.toLocaleString('en-LK')}`],
        ]}
      />

      <div className="container-x py-10">
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
          {facts.items.map((p) => <ProductCard key={p.id} product={p} />)}
        </div>

        <section className="mt-14">
          <h2 className="text-2xl font-extrabold text-slate-900">{t.getIt} {D}</h2>
          <div className="mt-5 grid gap-4 md:grid-cols-3">
            <div className="card p-5">
              <div className="flex items-center gap-2 font-bold text-brand-800"><Bike size={18} /> {t.deliver}</div>
              <ul className="mt-3 space-y-2 text-sm text-slate-600">
                {facts.localDelivery.length ? facts.localDelivery.map(({ store, charge, time }) => (
                  <li key={store.id}><b className="text-slate-800">{store.name}</b> — {rs(charge)} · {time}</li>
                )) : <li>—</li>}
              </ul>
            </div>
            <div className="card p-5">
              <div className="flex items-center gap-2 font-bold text-brand-800"><Truck size={18} /> {t.courier}</div>
              <ul className="mt-3 space-y-2 text-sm text-slate-600">
                {facts.couriers.length ? facts.couriers.map((c) => <li key={c.name}><b className="text-slate-800">{c.name}</b>{c.fromCharge && ` — ${rs(c.fromCharge)}+`}</li>) : <li>—</li>}
              </ul>
            </div>
            <div className="card p-5">
              <div className="flex items-center gap-2 font-bold text-brand-800"><MapPin size={18} /> {t.pickup}</div>
              <ul className="mt-3 space-y-2 text-sm text-slate-600">
                {facts.pickups.length ? facts.pickups.map((p) => (
                  <li key={p.id}><b className="text-slate-800">{p.store.name}, {p.name}</b><br />{p.address}</li>
                )) : <li>—</li>}
              </ul>
            </div>
          </div>
        </section>

        <section className="mt-14">
          <h2 className="text-2xl font-extrabold text-slate-900">{t.sellersIn}</h2>
          <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {facts.sellers.map((s) => <StoreCard key={s.id} store={s} />)}
          </div>
        </section>

        <section className="mt-14 grid gap-8 lg:grid-cols-[1.4fr_1fr]">
          <div>
            <h2 className="flex items-center gap-2 text-2xl font-extrabold text-slate-900"><HelpCircle className="text-brand-600" /> {t.faq}</h2>
            <div className="mt-5 space-y-3">
              {faq.map(([q, a]) => (
                <details key={q} className="card group p-5" open>
                  <summary className="cursor-pointer list-none font-bold text-slate-800">{q}</summary>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">{a}</p>
                </details>
              ))}
            </div>
          </div>
          <aside className="space-y-6">
            {siblings.length > 0 && (
              <div className="card p-5">
                <h2 className="font-bold text-slate-800">{t.moreIn} {D}</h2>
                <div className="mt-3 flex flex-wrap gap-2">
                  {siblings.map((x) => <L key={x} lang={lang} to={`/${dSlug}/${x}`} className="chip bg-brand-50 text-brand-700 hover:bg-brand-100">{short(x)}</L>)}
                </div>
              </div>
            )}
            {elsewhere.length > 0 && (
              <div className="card p-5">
                <h2 className="font-bold text-slate-800">{short(topic.slug)} — {t.elsewhere}</h2>
                <div className="mt-3 flex flex-wrap gap-2">
                  {elsewhere.map((d) => <L key={d.id} lang={lang} to={`/${d.slug}/${topic.slug}`} className="chip bg-sun-100 text-brand-800 hover:bg-sun-200">{pick(d.name, lang)}</L>)}
                </div>
              </div>
            )}
            <L lang={lang} to="/shop" className="btn-outline w-full">{t.shopAll}</L>
          </aside>
        </section>
      </div>
    </>
  )
}

export function DistrictLanding({ lang, facts }) {
  const t = ui[lang]
  const { site, district, products, stores } = facts
  const copy = districtCopy(facts, lang)
  const dSlug = district.slug
  const D = pick(district.name, lang)
  const items = products.items
  const topics = site.topicsOf(district.id)
  const catTopics = topics.filter((x) => !site.category(x).parent)
  const subTopics = topics.filter((x) => site.category(x).parent)
  const short = (slug) => capital(site.categoryShort(slug, lang))
  const crumbs = [[t.home, '/'], [t.districts, '/locations'], [D, `/${dSlug}`]]
  return (
    <>
      <JsonLd data={breadcrumbJsonLd(crumbs, lang)} />
      <JsonLd data={itemListJsonLd(items, lang)} />
      <Hero lang={lang} crumbs={crumbs} h1={copy.h1} intro={copy.intro} stats={[[<BadgeCheck key="a" size={16} className="text-sun-300" />, `${products.total} ${t.products}`], [<Store key="b" size={16} className="text-sun-300" />, `${stores.total} ${t.sellers}`]]} />
      <div className="container-x py-10">
        <h2 className="text-2xl font-extrabold text-slate-900">{t.browse} {D}</h2>
        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {catTopics.map((x) => (
            <L key={x} lang={lang} to={`/${dSlug}/${x}`} className="card flex items-center justify-between p-5 transition hover:-translate-y-0.5 hover:shadow-lg">
              <span><span className="block font-bold text-slate-800">{site.categoryName(x, lang)}</span><span className="text-xs text-slate-500">{site.productsIn({ districtId: district.id, category: x })} {t.products}</span></span>
              <ChevronRight className="text-brand-600" />
            </L>
          ))}
        </div>
        {subTopics.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-2">
            {subTopics.map((x) => <L key={x} lang={lang} to={`/${dSlug}/${x}`} className="chip bg-brand-50 text-brand-700 hover:bg-brand-100">{short(x)}</L>)}
          </div>
        )}
        <div className="mt-10 grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
          {items.map((p) => <ProductCard key={p.id} product={p} />)}
        </div>
        {products.total > items.length && <div className="mt-8 text-center"><L lang={lang} to={`/shop?district=${dSlug}`} className="btn-outline px-6">{t.shopAll}</L></div>}
        <h2 className="mt-14 text-2xl font-extrabold text-slate-900">{t.sellersIn}</h2>
        <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {stores.items.map((s) => <StoreCard key={s.id} store={s} />)}
        </div>
      </div>
    </>
  )
}

export function LocationsIndex({ lang, site }) {
  const t = ui[lang]
  const crumbs = [[t.home, '/'], [t.districts, '/locations']]
  const heading = { en: 'Shop local products by district', si: 'දිස්ත්‍රික්කය අනුව දේශීය නිෂ්පාදන', ta: 'மாவட்ட வாரியாக உள்ளூர் பொருட்கள்' }[lang]
  const intro = { en: 'Pick your district to see farmers, artisans and home businesses near you — with local delivery and free self-pickup.', si: 'ඔබ අසල ගොවීන්, ශිල්පීන් සහ ගෙදර ව්‍යාපාර බැලීමට ඔබේ දිස්ත්‍රික්කය තෝරන්න.', ta: 'உங்களுக்கு அருகிலுள்ள விவசாயிகள் மற்றும் கைவினைஞர்களைக் காண உங்கள் மாவட்டத்தைத் தேர்வுசெய்யுங்கள்.' }[lang]
  return (
    <>
      <JsonLd data={breadcrumbJsonLd(crumbs, lang)} />
      <Hero lang={lang} crumbs={crumbs} h1={heading} intro={intro} stats={[]} />
      <div className="container-x grid gap-5 py-10 sm:grid-cols-2 lg:grid-cols-3">
        {site.activeDistricts().map((d) => (
          <div key={d.id} className="card p-5">
            <L lang={lang} to={`/${d.slug}`} className="flex items-center gap-2 text-lg font-bold text-brand-800 hover:underline"><MapPin size={18} /> {pick(d.name, lang)}</L>
            <p className="mt-1 text-xs text-slate-500">{site.productsIn({ districtId: d.id })} {t.products}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {site.topicsOf(d.id).filter((x) => !site.category(x).parent).map((x) => <L key={x} lang={lang} to={`/${d.slug}/${x}`} className="chip bg-brand-50 text-brand-700 hover:bg-brand-100">{site.categoryName(x, lang)}</L>)}
            </div>
          </div>
        ))}
      </div>
    </>
  )
}

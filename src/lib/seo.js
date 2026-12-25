// Page titles, descriptions and landing-page copy in English, Sinhala and Tamil.
// Written to match how people actually search ("vegetables in Ratnapura", "රත්නපුර එළවළු").
import { availabilityOf } from '@/data/availability'
import {
  sellerById, categoryById, districtName, topicName, topicShort, productsInDistrict, sellersInDistrict, effectivePrice,
  categoryName, subName, townName, sellerTypeName, productName, productDescription, hasTranslation, sellerStory,
} from '@/data/catalog'
import { defaultDeliveryConfigs, courierPartners, zoneBetween } from '@/data/delivery'
import { absoluteUrl } from './i18n-routing'

export const BRAND = 'ApePola'
export const BRAND_SI = 'අපේ පොළ'

export const siteCopy = {
  en: {
    title: 'ApePola – Buy Local Products Online in Sri Lanka | Farmers, Artisans & Home Businesses',
    description: 'Shop fresh vegetables, handmade baskets, batik, spices and homemade food directly from verified Sri Lankan farmers and entrepreneurs. Seller delivery, courier or free self-pickup.',
  },
  si: {
    title: 'අපේ පොළ (ApePola) – දේශීය නිෂ්පාදන මාර්ගගතව මිලදී ගන්න | ගොවීන් සහ ස්වයං රැකියා කරුවන්',
    description: 'ලංකාවේ ගොවීන්, අත්කම් ශිල්පීන් සහ ගෙදර ව්‍යාපාරවලින් නැවුම් එළවළු, අත්කම් කූඩ, බතික්, කුළුබඩු සහ ගෙදර හැදූ ආහාර සෘජුවම මිලදී ගන්න. බෙදාහැරීම, කුරියර් හෝ නොමිලේ ලබාගැනීම.',
  },
  ta: {
    title: 'ApePola – இலங்கையின் உள்ளூர் பொருட்களை ஆன்லைனில் வாங்குங்கள் | விவசாயிகள் & கைவினைஞர்கள்',
    description: 'இலங்கை விவசாயிகள், கைவினைஞர்கள் மற்றும் வீட்டு வணிகங்களிடமிருந்து காய்கறிகள், கூடைகள், பத்திக், மசாலா மற்றும் வீட்டு உணவை நேரடியாக வாங்குங்கள்.',
  },
}

// How each category is described: adjective + who makes it.
const flavour = {
  vegetables: { adj: { en: 'Fresh', si: 'නැවුම්', ta: 'புதிய' }, makers: { en: 'farmers', si: 'ගොවීන්', ta: 'விவசாயிகள்' } },
  dairy: { adj: { en: 'Fresh', si: 'නැවුම්', ta: 'புதிய' }, makers: { en: 'farms', si: 'ගොවිපළ', ta: 'பண்ணைகள்' } },
  handicrafts: { adj: { en: 'Handmade', si: 'අතින් සැදූ', ta: 'கையால் செய்த' }, makers: { en: 'artisans', si: 'ශිල්පීන්', ta: 'கைவினைஞர்கள்' } },
  home: { adj: { en: 'Handmade', si: 'අතින් සැදූ', ta: 'கையால் செய்த' }, makers: { en: 'artisans', si: 'ශිල්පීන්', ta: 'கைவினைஞர்கள்' } },
  clothing: { adj: { en: 'Handmade', si: 'අතින් සැදූ', ta: 'கையால் செய்த' }, makers: { en: 'designers', si: 'නිර්මාණකරුවන්', ta: 'வடிவமைப்பாளர்கள்' } },
  food: { adj: { en: 'Homemade', si: 'ගෙදර හැදූ', ta: 'வீட்டில் தயாரித்த' }, makers: { en: 'home kitchens', si: 'ගෙදර කුස්සි', ta: 'வீட்டுச் சமையலறைகள்' } },
  spices: { adj: { en: 'Pure', si: 'පිරිසිදු', ta: 'தூய' }, makers: { en: 'growers', si: 'වගාකරුවන්', ta: 'விவசாயிகள்' } },
  wellness: { adj: { en: 'Natural', si: 'ස්වභාවික', ta: 'இயற்கை' }, makers: { en: 'producers', si: 'නිෂ්පාදකයින්', ta: 'உற்பத்தியாளர்கள்' } },
}

/** Other spellings people search for — mentioned once in the copy so Google connects them. */
const spellings = { Ratnapura: 'Rathnapura', Kegalle: 'Kegalla', Matale: 'Mathale', 'Nuwara Eliya': 'Nuwaraeliya' }

const list = (xs, lang) => {
  const and = { en: 'and', si: 'සහ', ta: 'மற்றும்' }[lang]
  return xs.length <= 1 ? xs.join('') : `${xs.slice(0, -1).join(', ')} ${and} ${xs.at(-1)}`
}

/** Everything a district/topic landing page needs, computed from the catalogue + seller delivery settings. */
export function locationFacts(district, topic) {
  const items = productsInDistrict(district).filter((p) => (topic ? topic.match(p) : true))
  const sellerIds = [...new Set(items.map((p) => p.sellerId))]
  const sellers = sellerIds.map(sellerById)
  const towns = [...new Set(sellers.map((s) => s.town))]
  const pickups = sellers.flatMap((s) => {
    const cfg = defaultDeliveryConfigs[s.id]
    return cfg?.selfPickup ? cfg.pickupLocations.filter((l) => l.district === district).map((l) => ({ ...l, seller: s })) : []
  })
  const localDelivery = sellers
    .map((s) => ({ seller: s, area: defaultDeliveryConfigs[s.id]?.sellerDelivery?.enabled && defaultDeliveryConfigs[s.id].sellerDelivery.areas.find((a) => a.district === district) }))
    .filter((x) => x.area)
  const couriers = [...new Set(sellers.flatMap((s) => (defaultDeliveryConfigs[s.id]?.courier?.enabled ? defaultDeliveryConfigs[s.id].courier.partners : [])))]
    .map((id) => courierPartners.find((c) => c.id === id))
  const prices = items.map(effectivePrice)
  const rating = items.length ? items.reduce((a, p) => a + p.rating, 0) / items.length : 0
  return {
    items, sellers, towns, pickups, localDelivery, couriers,
    minFee: localDelivery.length ? Math.min(...localDelivery.map((x) => x.area.fee)) : null,
    minPrice: prices.length ? Math.min(...prices) : 0,
    maxPrice: prices.length ? Math.max(...prices) : 0,
    rating: Math.round(rating * 10) / 10,
    reviews: items.reduce((a, p) => a + p.reviews, 0),
    allSellers: sellersInDistrict(district),
  }
}

export function landingCopy(district, topic, lang = 'en') {
  const f = locationFacts(district, topic)
  const fl = flavour[topic.categoryId] ?? flavour.handicrafts
  const D = districtName(district, lang)
  const T = topicName(topic, lang)
  const short = topicShort(topic, lang)
  const n = f.sellers.length
  const towns = list(f.towns, lang)
  const alt = spellings[district]

  if (lang === 'si') {
    const h1 = `${D} ප්‍රදේශයේ ${fl.adj.si} ${T}`
    return {
      h1,
      title: `${D} ${short} – ${fl.makers.si}ගෙන් සෘජුවම | ${BRAND_SI}`,
      description: `${D} ප්‍රදේශයේ තහවුරු කළ ${fl.makers.si}${n > 1 ? ` ${n} දෙනෙකු` : ''}ගෙන් ${short} මිලදී ගන්න. ${f.localDelivery.length ? `${D} තුළ රු. ${f.minFee} සිට බෙදාහැරීම.` : ''} ${f.pickups.length ? 'නොමිලේ ලබාගැනීමේ හැකියාව.' : ''}`.trim(),
      intro: `${towns} වැනි ප්‍රදේශවල ${fl.makers.si}ගෙන් ${short} සෘජුවම ${BRAND_SI} හරහා ඇණවුම් කරන්න. ඔබ ${BRAND_SI} වෙත ආරක්ෂිතව ගෙවන අතර, ${BRAND_SI} විකුණුම්කරුට මුදල් ලබා දෙයි. ${f.localDelivery.length ? `විකුණුම්කරු ${D} තුළ ම බෙදා හරියි.` : ''}`,
    }
  }
  if (lang === 'ta') {
    const h1 = `${D} பகுதியில் ${fl.adj.ta} ${T}`
    return {
      h1,
      title: `${D} ${short} ஆன்லைனில் வாங்குங்கள் – உள்ளூர் ${fl.makers.ta} | ${BRAND}`,
      description: `${D} பகுதியில் சரிபார்க்கப்பட்ட${n > 1 ? ` ${n}` : ''} உள்ளூர் விற்பனையாளர்களிடமிருந்து ${short} வாங்குங்கள். ${f.localDelivery.length ? `${D} முழுவதும் ரூ. ${f.minFee} முதல் டெலிவரி.` : ''} ${f.pickups.length ? 'இலவச நேரடி பெறுதல்.' : ''}`.trim(),
      intro: `${towns} போன்ற இடங்களிலுள்ள உள்ளூர் விற்பனையாளர்களிடமிருந்து ${short} நேரடியாக ${BRAND} மூலம் ஆர்டர் செய்யுங்கள். நீங்கள் ${BRAND}-க்கு பாதுகாப்பாகப் பணம் செலுத்துகிறீர்கள்; ${BRAND} விற்பனையாளருக்குப் பணம் வழங்கும்.`,
    }
  }
  return {
    h1: `${fl.adj.en} ${T} in ${district}`,
    title: `${fl.adj.en} ${T} in ${district} – Buy Direct from Local ${cap(fl.makers.en)} | ${BRAND}`,
    description: `Buy ${short} in ${district}${alt ? ` (${alt})` : ''} directly from ${n > 1 ? `${n} ` : ''}verified local ${fl.makers.en} on ApePola.${f.localDelivery.length ? ` Delivery across ${district} from Rs. ${f.minFee}.` : ''}${f.pickups.length ? ' Free self-pickup available.' : ''}`,
    intro: `Order ${short} straight from ${fl.makers.en} in ${towns}${alt ? `, ${district} district (often spelled ${alt})` : `, ${district} district`}. You pay ${BRAND} securely, and ${BRAND} pays the seller.${f.localDelivery.length ? ` Sellers deliver within ${district} themselves, usually ${f.localDelivery[0].area.eta.toLowerCase()}.` : ''}`,
  }
}

export function districtCopy(district, lang = 'en') {
  const D = districtName(district, lang)
  const towns = list([...new Set(sellersInDistrict(district).map((s) => s.town))], lang)
  if (lang === 'si') return { h1: `${D} දේශීය නිෂ්පාදන`, title: `${D} දේශීය නිෂ්පාදන – එළවළු, අත්කම්, ආහාර | ${BRAND_SI}`, description: `${D} දිස්ත්‍රික්කයේ ගොවීන් සහ ශිල්පීන්ගෙන් සෘජුවම මිලදී ගන්න — ${towns}.`, intro: `${towns} ප්‍රදේශවල දේශීය ව්‍යාපාර ${BRAND_SI} හි.` }
  if (lang === 'ta') return { h1: `${D} உள்ளூர் பொருட்கள்`, title: `${D} உள்ளூர் பொருட்கள் – காய்கறிகள், கைவினை, உணவு | ${BRAND}`, description: `${D} மாவட்டத்தின் விவசாயிகள் மற்றும் கைவினைஞர்களிடமிருந்து நேரடியாக வாங்குங்கள் — ${towns}.`, intro: `${towns} பகுதிகளின் உள்ளூர் வணிகங்கள் ${BRAND} இல்.` }
  const alt = spellings[district]
  return {
    h1: `Local products in ${district}`,
    title: `Local Products in ${district} – Vegetables, Handicrafts & Homemade Food | ${BRAND}`,
    description: `Shop from verified farmers, artisans and home businesses in ${district}${alt ? ` (${alt})` : ''} — ${towns}. Seller delivery, courier or free self-pickup.`,
    intro: `Discover what ${district}${alt ? ` (${alt})` : ''} makes and grows — straight from local entrepreneurs in ${towns}.`,
  }
}

/** FAQ shown on the page and published as FAQPage structured data. */
export function landingFaq(district, topic, lang = 'en') {
  const f = locationFacts(district, topic)
  const D = districtName(district, lang)
  const short = topicShort(topic, lang)
  const deliverers = f.localDelivery.map((x) => x.seller.name)
  const pickupTowns = list([...new Set(f.pickups.map((p) => p.town))], lang)
  const courierNames = list(f.couriers.map((c) => c.name), lang)
  if (lang === 'si') {
    return [
      [`${D} තුළ ${short} ගෙදරටම ගෙන්වා ගත හැකිද?`, deliverers.length ? `ඔව්. ${list(deliverers, 'si')} ${D} තුළ රු. ${f.minFee} සිට බෙදා හරියි.${courierNames ? ` දිවයින පුරා කුරියර් (${courierNames}) හරහාද එවයි.` : ''}` : `${courierNames ? `කුරියර් (${courierNames}) හරහා එවිය හැක.` : 'දැනට ලබාගැනීම පමණි.'}`],
      [`මට ඇණවුම මා විසින්ම ලබා ගත හැකිද?`, f.pickups.length ? `ඔව්, ${pickupTowns} හි ලබාගැනීමේ ස්ථාන වලින් නොමිලේ. ඔබට අංක 4 ක ලබාගැනීමේ කේතයක් ලැබේ.` : 'මෙම විකුණුම්කරුවන් ලබාගැනීම ලබා නොදේ.'],
      ['ගෙවිය හැක්කේ කෙසේද?', 'කාඩ්පත, LankaQR හෝ බැංකු මාරු කිරීම.'],
      ['විකුණුම්කරුවන් විශ්වාසදායකද?', `${BRAND_SI} හි සෑම විකුණුම්කරුවෙකුම ජාතික හැඳුනුම්පත සහ ව්‍යාපාර තොරතුරු පරීක්ෂා කර අනුමත කරයි.`],
    ]
  }
  if (lang === 'ta') {
    return [
      [`${D} பகுதியில் ${short} வீட்டுக்கு டெலிவரி கிடைக்குமா?`, deliverers.length ? `ஆம். ${list(deliverers, 'ta')} ${D} பகுதியில் ரூ. ${f.minFee} முதல் டெலிவரி செய்கின்றனர்.${courierNames ? ` கூரியர் (${courierNames}) மூலம் நாடு முழுவதும் அனுப்பப்படும்.` : ''}` : courierNames ? `கூரியர் (${courierNames}) மூலம் அனுப்பப்படும்.` : 'தற்போது நேரடி பெறுதல் மட்டும்.'],
      ['நானே நேரடியாக பெற முடியுமா?', f.pickups.length ? `ஆம், ${pickupTowns} ஆகிய இடங்களில் இலவசமாக. 4 இலக்க குறியீடு வழங்கப்படும்.` : 'இந்த விற்பனையாளர்கள் நேரடி பெறுதலை வழங்கவில்லை.'],
      ['எப்படி பணம் செலுத்துவது?', 'அட்டை, LankaQR அல்லது வங்கி பரிமாற்றம்.'],
      ['விற்பனையாளர்கள் நம்பகமானவர்களா?', `${BRAND} இல் ஒவ்வொரு விற்பனையாளரின் அடையாள அட்டை மற்றும் வணிக விவரங்கள் சரிபார்க்கப்படுகின்றன.`],
    ]
  }
  return [
    [`Can I get ${short} delivered in ${district}?`, deliverers.length ? `Yes. ${list(deliverers, 'en')} deliver${deliverers.length === 1 ? 's' : ''} within ${district} from Rs. ${f.minFee}, usually ${f.localDelivery[0].area.eta.toLowerCase()}.${courierNames ? ` Orders outside ${district} go by courier (${courierNames}).` : ''}` : courierNames ? `Yes, by courier (${courierNames}).` : `These sellers currently offer self-pickup only.`],
    ['Can I collect my order myself?', f.pickups.length ? `Yes — self-pickup is free from ${pickupTowns}. You get a 4-digit pickup code to show the seller.` : 'Not for these sellers; choose delivery at checkout.'],
    ['How can I pay?', 'By card, LankaQR or bank transfer (upload your slip). You pay when you order.'],
    [`Are the ${district} sellers verified?`, 'Our team checks each entrepreneur’s NIC. Sellers with a “Verified business” badge have also had their business registration checked.'],
  ]
}

const cap = (x) => x.charAt(0).toUpperCase() + x.slice(1)
const rs = (n) => n.toLocaleString('en-LK')

// ---------- Product & store pages ----------
/** Title + description for /products/<slug>. Product names stay as the seller wrote them;
 *  the Sinhala/Tamil versions add the local word for the item, town and district so local-language searches match. */
export function productCopy(product, lang = 'en') {
  const s = sellerById(product.sellerId)
  const price = `${rs(effectivePrice(product))} / ${product.unit}`
  const sub = subName(product.sub, lang)
  const town = townName(s.town, lang)
  const D = districtName(s.district, lang)
  // With the seller's own translation: "අතින් වියූ පන් කූඩය – …"; without it: "Handwoven Reed Basket (කූඩ) – …"
  const name = hasTranslation(product, lang) ? productName(product, lang) : `${product.name} (${sub})`
  const own = hasTranslation(product, lang) && product.i18n?.[lang]?.description ? `${productDescription(product, lang)} ` : ''
  if (lang === 'si') {
    return {
      title: `${name} – ${s.name}, ${town}, ${D} | ${BRAND_SI}`,
      description: `${own}${town}, ${D} හි ${s.name} වෙතින් ${sub} මාර්ගගතව මිලදී ගන්න. මිල රු. ${price}. ⭐ ${product.rating} (සමාලෝචන ${product.reviews}). විකුණුම්කරුගේ බෙදාහැරීම, කුරියර් හෝ නොමිලේ ලබාගැනීම.`,
    }
  }
  if (lang === 'ta') {
    return {
      title: `${name} – ${s.name}, ${town}, ${D} | ${BRAND}`,
      description: `${own}${D} மாவட்டம், ${town} இலுள்ள ${s.name} இடமிருந்து ${sub} ஆன்லைனில் வாங்குங்கள். விலை ரூ. ${price}. ⭐ ${product.rating} (${product.reviews} மதிப்புரைகள்). விற்பனையாளர் டெலிவரி, கூரியர் அல்லது இலவச நேரடி பெறுதல்.`,
    }
  }
  return {
    title: `${product.name} – ${s.name}, ${s.town} (${s.district}) | ${BRAND}`,
    description: `${product.description} Rs. ${price}. From ${s.name} in ${s.town}, ${s.district}. Seller delivery, courier or free self-pickup.`,
  }
}

/** Title + description for /stores/<slug>. */
export function storeCopy(seller, lang = 'en') {
  const town = townName(seller.town, lang)
  const D = districtName(seller.district, lang)
  const type = sellerTypeName(seller.type, lang)
  const cats = seller.categories.map((c) => categoryName(c, lang)).join(', ')
  if (lang === 'si') {
    return {
      title: `${seller.name} – ${town}, ${D} ${type} | ${BRAND_SI}`,
      description: `${seller.i18n?.si?.story ? `${sellerStory(seller, 'si')} ` : ''}${seller.name} (${type}, ${town}, ${D}) වෙතින් ${cats} මාර්ගගතව මිලදී ගන්න. ⭐ ${seller.rating} (පාරිභෝගිකයින් ${seller.reviews}). තහවුරු කළ විකුණුම්කරු.`,
    }
  }
  if (lang === 'ta') {
    return {
      title: `${seller.name} – ${town}, ${D} ${type} | ${BRAND}`,
      description: `${seller.i18n?.ta?.story ? `${sellerStory(seller, 'ta')} ` : ''}${D} மாவட்டம், ${town} இலுள்ள ${type} ${seller.name} இடமிருந்து ${cats} ஆன்லைனில் வாங்குங்கள். ⭐ ${seller.rating} (${seller.reviews} வாடிக்கையாளர்கள்). சரிபார்க்கப்பட்ட விற்பனையாளர்.`,
    }
  }
  return {
    title: `${seller.name} – ${seller.type} in ${seller.town}, ${seller.district} | ${BRAND}`,
    description: `${seller.story} Shop online from ${seller.name}, ${seller.town} — rated ${seller.rating}/5 by ${seller.reviews} customers.`,
  }
}

/** Breadcrumb labels in the page's language. */
export const crumbLabels = {
  en: { home: 'Home', stores: 'Stores' },
  si: { home: 'මුල් පිටුව', stores: 'වෙළඳසැල්' },
  ta: { home: 'முகப்பு', stores: 'கடைகள்' },
}

// ---------- Structured data (schema.org JSON-LD) ----------
export function productJsonLd(product, lang = 'en') {
  const seller = sellerById(product.sellerId)
  const cat = categoryById(product.category)
  const url = absoluteUrl(`/products/${product.slug}`, lang)
  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: productName(product, lang),
    description: productDescription(product, lang),
    inLanguage: `${lang}-LK`,
    sku: product.id,
    category: `${cat.name} > ${product.sub}`,
    brand: { '@type': 'Brand', name: seller.name },
    image: [absoluteUrl(`/api/og/${product.slug}`)],
    url,
    ...(product.reviews > 0 && { aggregateRating: { '@type': 'AggregateRating', ratingValue: product.rating, reviewCount: product.reviews } }),
    offers: {
      '@type': 'Offer',
      url,
      priceCurrency: 'LKR',
      price: effectivePrice(product),
      availability: `https://schema.org/${!availabilityOf(product, new Date()).canOrder ? 'OutOfStock' : ['in-stock', 'season'].includes(product.type) ? 'InStock' : 'PreOrder'}`,
      itemCondition: 'https://schema.org/NewCondition',
      seller: { '@type': 'Organization', name: seller.name },
      areaServed: { '@type': 'Country', name: 'Sri Lanka' },
    },
  }
}

export function storeJsonLd(seller, lang = 'en') {
  const cfg = defaultDeliveryConfigs[seller.id]
  const loc = cfg?.pickupLocations?.[0]
  return {
    '@context': 'https://schema.org',
    '@type': 'Store',
    name: seller.name,
    description: sellerStory(seller, lang),
    url: absoluteUrl(`/stores/${seller.slug}`, lang),
    image: absoluteUrl('/icon.svg'),
    address: { '@type': 'PostalAddress', streetAddress: loc?.address, addressLocality: seller.town, addressRegion: `${seller.district} District`, addressCountry: 'LK' },
    areaServed: (cfg?.sellerDelivery?.areas ?? []).map((a) => ({ '@type': 'AdministrativeArea', name: `${a.district} District` })),
    aggregateRating: { '@type': 'AggregateRating', ratingValue: seller.rating, reviewCount: seller.reviews },
    openingHours: seller.hours,
  }
}

export function breadcrumbJsonLd(crumbs, lang = 'en') {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: crumbs.map(([name, path], i) => ({ '@type': 'ListItem', position: i + 1, name, item: absoluteUrl(path, lang) })),
  }
}

export function faqJsonLd(faq) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })),
  }
}

export function itemListJsonLd(items, lang = 'en') {
  return {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    itemListElement: items.map((p, i) => ({ '@type': 'ListItem', position: i + 1, url: absoluteUrl(`/products/${p.slug}`, lang), name: productName(p, lang) })),
  }
}

export const organizationJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'Organization',
  name: 'ApePola',
  alternateName: ['අපේ පොළ', 'Ape Pola'],
  url: absoluteUrl('/'),
  logo: absoluteUrl('/icon.svg'),
  slogan: 'Local products. Our marketplace.',
  areaServed: 'LK',
  contactPoint: { '@type': 'ContactPoint', telephone: '+94-11-234-5678', contactType: 'customer service', availableLanguage: ['en', 'si', 'ta'] },
}

export const websiteJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'WebSite',
  name: 'ApePola',
  url: absoluteUrl('/'),
  inLanguage: ['en-LK', 'si-LK', 'ta-LK'],
  potentialAction: { '@type': 'SearchAction', target: `${absoluteUrl('/shop')}?q={search_term_string}`, 'query-input': 'required name=search_term_string' },
}

/** <script type="application/ld+json"> — escapes "<" so data can't break out of the tag. */
export function JsonLd({ data }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, '\\u003c') }} />
}

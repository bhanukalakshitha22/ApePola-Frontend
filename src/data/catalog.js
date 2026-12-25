// ------------------------------------------------------------------
// Dummy catalogue data for the ApePola marketplace prototype.
// All names, people and figures are illustrative.
// ------------------------------------------------------------------

import { isLimited } from './availability'

export const locations = {
  Western: { Colombo: ['Maharagama', 'Homagama', 'Kottawa'], Gampaha: ['Negombo', 'Minuwangoda', 'Kadawatha'], Kalutara: ['Panadura', 'Beruwala', 'Horana'] },
  Central: { Kandy: ['Peradeniya', 'Katugastota', 'Gampola'], Matale: ['Dambulla', 'Rattota', 'Ukuwela'], 'Nuwara Eliya': ['Welimada', 'Hanguranketha', 'Ragala'] },
  Sabaragamuwa: { Ratnapura: ['Kuruwita', 'Pelmadulla', 'Eheliyagoda'], Kegalle: ['Mawanella', 'Rambukkana', 'Kitulgala'] },
  Southern: { Galle: ['Hikkaduwa', 'Ambalangoda', 'Baddegama'], Matara: ['Akuressa', 'Weligama', 'Deniyaya'], Hambantota: ['Tangalle', 'Tissamaharama', 'Beliatta'] },
  Uva: { Badulla: ['Bandarawela', 'Haputale', 'Ella'], Monaragala: ['Wellawaya', 'Bibile', 'Buttala'] },
  Northern: { Jaffna: ['Chavakachcheri', 'Point Pedro', 'Nallur'], Kilinochchi: ['Paranthan', 'Pallai', 'Poonakary'], Mannar: ['Murunkan', 'Talaimannar', 'Madhu'], Vavuniya: ['Cheddikulam', 'Nedunkeni', 'Omanthai'], Mullaitivu: ['Puthukkudiyiruppu', 'Mankulam', 'Oddusuddan'] },
  Eastern: { Trincomalee: ['Kinniya', 'Kantale', 'Muttur'], Batticaloa: ['Kattankudy', 'Eravur', 'Valaichchenai'], Ampara: ['Kalmunai', 'Akkaraipattu', 'Sammanthurai'] },
  'North Western': { Kurunegala: ['Kuliyapitiya', 'Narammala', 'Polgahawela'], Puttalam: ['Chilaw', 'Wennappuwa', 'Marawila'] },
  'North Central': { Anuradhapura: ['Kekirawa', 'Medawachchiya', 'Eppawala'], Polonnaruwa: ['Kaduruwela', 'Hingurakgoda', 'Medirigiriya'] },
}

export const provinces = Object.keys(locations)
export const districtsOf = (p) => (p ? Object.keys(locations[p] || {}) : Object.values(locations).flatMap(Object.keys))
export const townsOf = (p, d) => {
  if (!d) return []
  const prov = p || provinces.find((x) => locations[x][d])
  return locations[prov]?.[d] || []
}

export const categories = [
  { id: 'vegetables', name: 'Vegetables & Fruits', emoji: '🥬', color: 'from-green-100 to-lime-50', count: 248, subs: ['Leafy greens', 'Up-country veg', 'Tropical fruits', 'Organic'] },
  { id: 'handicrafts', name: 'Handicrafts', emoji: '🧺', color: 'from-amber-100 to-yellow-50', count: 186, subs: ['Baskets', 'Wood carving', 'Masks', 'Pottery'] },
  { id: 'food', name: 'Homemade Food', emoji: '🍯', color: 'from-orange-100 to-amber-50', count: 172, subs: ['Sweets', 'Pickles & chutney', 'Kithul products', 'Snacks'] },
  { id: 'clothing', name: 'Clothing & Batik', emoji: '👗', color: 'from-rose-100 to-pink-50', count: 134, subs: ['Batik', 'Handloom', 'Kids wear', 'Sarongs'] },
  { id: 'spices', name: 'Spices & Tea', emoji: '🌶️', color: 'from-red-100 to-orange-50', count: 158, subs: ['Whole spices', 'Spice powders', 'Ceylon tea', 'Herbal tea'] },
  { id: 'dairy', name: 'Dairy & Eggs', emoji: '🥚', color: 'from-yellow-100 to-white', count: 64, subs: ['Curd', 'Ghee', 'Village eggs', 'Yoghurt'] },
  { id: 'home', name: 'Home & Living', emoji: '🏺', color: 'from-teal-100 to-emerald-50', count: 97, subs: ['Coir products', 'Clay pots', 'Decor', 'Mats'] },
  { id: 'wellness', name: 'Herbal & Wellness', emoji: '🌿', color: 'from-emerald-100 to-green-50', count: 81, subs: ['Ayurvedic oils', 'Herbal soaps', 'Balms', 'Natural care'] },
]

export const categoryById = (id) => categories.find((c) => c.id === id)

export const sellers = [
  { id: 's1', name: 'Village Craft House', owner: 'Kumari Perera', slug: 'village-craft-house', emoji: '🧺', cover: 'from-amber-300 via-yellow-200 to-lime-200', province: 'Sabaragamuwa', district: 'Ratnapura', town: 'Kuruwita', categories: ['handicrafts', 'home'], rating: 4.8, reviews: 214, products: 32, sales: 1240, joined: '2025-03-12', hours: 'Mon–Sat · 8.00 am – 6.00 pm', story: 'A women-led collective of 12 weavers turning locally harvested reed and rattan into baskets, trays and storage pieces using techniques passed down for three generations.', responseTime: '~2 hrs', type: 'Registered business' },
  { id: 's2', name: 'Green Valley Farm', owner: 'Nimal Rathnayake', slug: 'green-valley-farm', emoji: '🥕', cover: 'from-green-400 via-emerald-300 to-lime-200', province: 'Uva', district: 'Badulla', town: 'Bandarawela', categories: ['vegetables'], rating: 4.7, reviews: 389, products: 24, sales: 3120, joined: '2025-01-05', hours: 'Daily · 5.00 am – 2.00 pm', story: 'Family farm in the misty hills of Bandarawela growing carrots, leeks, beans and cabbage with minimal chemicals. Harvested at dawn, dispatched the same day.', responseTime: '~1 hr', type: 'Individual entrepreneur' },
  { id: 's3', name: "Amma's Kitchen", owner: 'Shanthi Wijesinghe', slug: 'ammas-kitchen', emoji: '🍯', cover: 'from-orange-300 via-amber-200 to-yellow-100', province: 'Central', district: 'Kandy', town: 'Peradeniya', categories: ['food'], rating: 4.9, reviews: 512, products: 18, sales: 2890, joined: '2025-02-20', hours: 'Tue–Sun · 7.00 am – 7.00 pm', story: 'Traditional Sri Lankan sweets, pickles and chutneys made in small batches using my grandmother\'s recipes — no preservatives, just love and local ingredients.', responseTime: '~30 min', type: 'Home-based business' },
  { id: 's4', name: 'Ruhuna Batik Studio', owner: 'Dilan Jayasuriya', slug: 'ruhuna-batik-studio', emoji: '👘', cover: 'from-pink-300 via-rose-200 to-amber-100', province: 'Southern', district: 'Galle', town: 'Hikkaduwa', categories: ['clothing'], rating: 4.6, reviews: 148, products: 41, sales: 760, joined: '2025-05-02', hours: 'Mon–Sat · 9.00 am – 5.00 pm', story: 'Hand-drawn, hand-dyed batik sarongs, shirts and wall hangings inspired by the southern coast. Each piece is one of a kind.', responseTime: '~3 hrs', type: 'Registered business' },
  { id: 's5', name: 'Matale Spice Garden', owner: 'Ruwan Bandara', slug: 'matale-spice-garden', emoji: '🌶️', cover: 'from-red-300 via-orange-200 to-yellow-100', province: 'Central', district: 'Matale', town: 'Ukuwela', categories: ['spices'], rating: 4.8, reviews: 276, products: 27, sales: 1980, joined: '2024-11-18', hours: 'Daily · 8.00 am – 6.00 pm', story: 'Third-generation spice growers. True Ceylon cinnamon, pepper, cloves and cardamom — sun-dried and packed at our own garden.', responseTime: '~1 hr', type: 'Registered business' },
  { id: 's6', name: 'Kithul Treasures', owner: 'Sunil Gunawardena', slug: 'kithul-treasures', emoji: '🌴', cover: 'from-yellow-300 via-amber-200 to-orange-100', province: 'Sabaragamuwa', district: 'Kegalle', town: 'Kitulgala', categories: ['food'], rating: 4.7, reviews: 167, products: 9, sales: 940, joined: '2025-04-08', hours: 'Mon–Sat · 7.00 am – 5.00 pm', story: 'Pure kithul treacle and jaggery tapped from wild palms in the Kitulgala rainforest by traditional tappers.', responseTime: '~4 hrs', type: 'Individual entrepreneur' },
  { id: 's7', name: 'Coconut Grove Crafts', owner: 'Ayesha Fernando', slug: 'coconut-grove-crafts', emoji: '🥥', cover: 'from-teal-300 via-emerald-200 to-lime-100', province: 'Western', district: 'Gampaha', town: 'Minuwangoda', categories: ['home', 'handicrafts'], rating: 4.5, reviews: 98, products: 22, sales: 530, joined: '2025-06-14', hours: 'Mon–Fri · 9.00 am – 5.00 pm', story: 'Eco-friendly coir mats, coconut-shell bowls and planters made by home-based artisans in Minuwangoda.', responseTime: '~5 hrs', type: 'Home-based business' },
  { id: 's8', name: 'Ruhuna Dairy Farm', owner: 'Chaminda Silva', slug: 'ruhuna-dairy-farm', emoji: '🐄', cover: 'from-sky-200 via-emerald-100 to-yellow-100', province: 'Southern', district: 'Matara', town: 'Akuressa', categories: ['dairy'], rating: 4.8, reviews: 233, products: 8, sales: 1650, joined: '2025-02-01', hours: 'Daily · 6.00 am – 12.00 pm', story: 'Buffalo curd set in clay pots, fresh ghee and free-range village eggs from our small family farm.', responseTime: '~1 hr', type: 'Individual entrepreneur' },
  { id: 's9', name: 'Herbal Roots Lanka', owner: 'Thilini Senanayake', slug: 'herbal-roots-lanka', emoji: '🌿', cover: 'from-emerald-300 via-green-200 to-lime-100', province: 'Western', district: 'Colombo', town: 'Homagama', categories: ['wellness'], rating: 4.6, reviews: 121, products: 15, sales: 610, joined: '2025-07-22', hours: 'Mon–Sat · 9.00 am – 6.00 pm', story: 'Ayurveda-inspired oils, balms and handmade soaps using herbs grown in our home garden.', responseTime: '~2 hrs', type: 'Home-based business' },
  { id: 's10', name: 'Sabaragamuwa Fresh Harvest', owner: 'Priyantha Jayalath', slug: 'sabaragamuwa-fresh-harvest', emoji: '🥬', cover: 'from-lime-300 via-green-200 to-yellow-100', province: 'Sabaragamuwa', district: 'Ratnapura', town: 'Pelmadulla', categories: ['vegetables'], rating: 4.8, reviews: 264, products: 21, sales: 2140, joined: '2025-03-28', hours: 'Daily · 5.30 am – 3.00 pm', story: 'A group of 18 smallholder farmers around Pelmadulla and Eheliyagoda growing leafy greens, low-country vegetables and Ratnapura\'s famous rambutan and mangosteen. Picked in the morning, delivered across Ratnapura the same day.', responseTime: '~1 hr', type: 'Farmer collective' },
]

const sellerTranslations = {
  s1: { si: { story: 'කුරුවිට කාන්තා ශිල්පීන් 12 දෙනෙකුගේ පවුල් ව්‍යාපාරයක්. පරම්පරා ගණනක් පැරණි පන් සහ වේවැල් වියමන් ක්‍රම භාවිතා කරයි.' }, ta: { story: 'குருவிட்டவைச் சேர்ந்த 12 பெண் கைவினைஞர்களின் குடும்ப வணிகம். தலைமுறைகளாக வந்த நாணல் மற்றும் பிரம்பு நெசவு முறைகள்.' } },
  s10: { si: { story: 'පැල්මඩුල්ල සහ ඇහැළියගොඩ අවට කුඩා ගොවීන් 18 දෙනෙකුගේ සමූහයකි. කොළ වර්ග, පහතරට එළවළු සහ රත්නපුරේ ප්‍රසිද්ධ රඹුටන්, මැංගුස් වගා කරයි.' }, ta: { story: 'பெல்மடுல்ல மற்றும் எஹெலியகொட பகுதியின் 18 சிறு விவசாயிகளின் குழு. கீரைகள், தாழ்நில காய்கறிகள் மற்றும் இரத்தினபுரியின் புகழ்பெற்ற ரம்புட்டான், மங்குஸ்தான்.' } },
}
for (const s of sellers) if (sellerTranslations[s.id]) s.i18n = sellerTranslations[s.id]
export const sellerStory = (s, lang = 'en') => (lang !== 'en' && s.i18n?.[lang]?.story) || s.story
export const sellerById = (id) => sellers.find((s) => s.id === id)
export const sellerBySlug = (slug) => sellers.find((s) => s.slug === slug)

const p = (o) => ({ minQty: 1, maxQty: 20, type: 'in-stock', prepDays: 0, variants: [], tiers: [], tiersOn: true, discountPrice: null, featured: false, ...o })

export const products = [
  p({ id: 'p1', name: 'Handwoven Reed Basket', sellerId: 's1', category: 'handicrafts', sub: 'Baskets', price: 1500, discountPrice: 1350, tiers: [[10, 1280], [25, 1220], [50, 1180]], maxQty: 60, unit: 'piece', stock: 64, rating: 4.9, reviews: 86, sold: 420, emoji: '🧺', bg: 'from-amber-100 to-yellow-50', featured: true, createdAt: '2026-11-02', variants: [{ name: 'Size', options: ['Small', 'Medium', 'Large'] }], description: 'Sturdy everyday basket woven by hand from sun-dried reed. Perfect for market trips, storage or as a gift.' }),
  p({ id: 'p2', name: 'Rattan Storage Basket Set', sellerId: 's1', category: 'handicrafts', sub: 'Baskets', price: 2200, unit: 'set', stock: 7, rating: 4.8, reviews: 41, sold: 156, emoji: '🧺', bg: 'from-yellow-100 to-amber-50', type: 'made-to-order', prepDays: 5, createdAt: '2026-10-18', description: 'Set of three nesting storage baskets with lids. Made to order by our weavers in 5 days.' }),
  p({ id: 'p3', name: 'Palm Leaf Serving Tray', sellerId: 's1', category: 'home', sub: 'Decor', price: 950, unit: 'piece', stock: 25, rating: 4.7, reviews: 33, sold: 210, emoji: '🪺', bg: 'from-lime-100 to-yellow-50', createdAt: '2026-12-01', description: 'Lightweight serving tray woven from palmyrah leaves with a lacquered finish.' }),
  p({ id: 'p4', name: 'Fresh Up-country Carrots', sellerId: 's2', category: 'vegetables', sub: 'Up-country veg', price: 420, discountPrice: 380, tiers: [[5, 360]], unit: 'kg', stock: 140, rating: 4.8, reviews: 210, sold: 2600, emoji: '🥕', bg: 'from-orange-100 to-lime-50', featured: true, createdAt: '2026-12-18', maxQty: 10, description: 'Sweet, crunchy carrots harvested at dawn in Bandarawela. Daily availability may vary.' }),
  p({ id: 'p5', name: 'Organic Leeks', sellerId: 's2', category: 'vegetables', sub: 'Up-country veg', price: 360, unit: 'kg', stock: 6, rating: 4.6, reviews: 98, sold: 1100, emoji: '🥬', bg: 'from-green-100 to-emerald-50', createdAt: '2026-12-17', maxQty: 5, description: 'Tender organic leeks grown without chemical fertiliser.' }),
  p({ id: 'p6', name: 'Mixed Vegetable Box', sellerId: 's2', category: 'vegetables', sub: 'Organic', price: 1800, discountPrice: 1590, unit: 'box (5 kg)', stock: 30, rating: 4.9, reviews: 154, sold: 870, emoji: '🥦', bg: 'from-lime-100 to-green-50', type: 'weekly', harvestDays: [1], featured: true, createdAt: '2026-12-10', maxQty: 4, description: 'Weekly box of seasonal up-country vegetables — carrots, beans, leeks, cabbage and potatoes.' }),
  p({ id: 'p7', name: 'Kalu Dodol', sellerId: 's3', category: 'food', sub: 'Sweets', price: 1200, unit: '500 g', stock: 40, rating: 4.9, reviews: 230, sold: 1340, emoji: '🍫', bg: 'from-amber-100 to-orange-50', featured: true, createdAt: '2026-11-25', prepDays: 1, description: 'Rich traditional dodol slow-cooked for 8 hours with coconut milk, rice flour and kithul jaggery.' }),
  p({ id: 'p8', name: 'Lime Pickle', sellerId: 's3', category: 'food', sub: 'Pickles & chutney', price: 650, tiers: [[6, 610], [12, 570]], unit: '350 g jar', stock: 55, rating: 4.8, reviews: 140, sold: 980, emoji: '🫙', bg: 'from-yellow-100 to-lime-50', createdAt: '2026-11-12', description: 'Tangy, spicy lime pickle matured for three weeks. No artificial preservatives.' }),
  p({ id: 'p9', name: 'Kokis Festive Pack', sellerId: 's3', category: 'food', sub: 'Snacks', price: 1450, unit: 'pack of 25', stock: 0, rating: 4.9, reviews: 95, sold: 640, emoji: '🌼', bg: 'from-yellow-100 to-orange-50', type: 'pre-order', prepDays: 3, createdAt: '2026-12-15', description: 'Crispy kokis for the festive season. Pre-order now — dispatched in 3 days.' }),
  p({ id: 'p10', name: 'Hand-drawn Batik Sarong', sellerId: 's4', category: 'clothing', sub: 'Sarongs', price: 3800, discountPrice: 3400, unit: 'piece', stock: 12, rating: 4.7, reviews: 52, sold: 190, emoji: '👘', bg: 'from-rose-100 to-amber-50', featured: true, createdAt: '2026-11-30', variants: [{ name: 'Colour', options: ['Ocean blue', 'Sunset orange', 'Forest green'] }], description: 'Pure cotton sarong with a hand-drawn wave motif, dyed using traditional wax-resist batik.' }),
  p({ id: 'p11', name: 'Batik Shirt – Men', sellerId: 's4', category: 'clothing', sub: 'Batik', price: 4500, unit: 'piece', stock: 9, rating: 4.6, reviews: 38, sold: 120, emoji: '👕', bg: 'from-pink-100 to-rose-50', createdAt: '2026-10-28', variants: [{ name: 'Size', options: ['S', 'M', 'L', 'XL'] }], description: 'Short-sleeve batik shirt in breathable cotton. Every print is unique.' }),
  p({ id: 'p12', name: 'True Ceylon Cinnamon Quills', sellerId: 's5', category: 'spices', sub: 'Whole spices', price: 980, unit: '100 g', stock: 80, rating: 4.9, reviews: 188, sold: 1500, emoji: '🪵', bg: 'from-orange-100 to-amber-50', featured: true, createdAt: '2026-11-05', variants: [{ name: 'Weight', options: ['100 g', '250 g', '500 g'] }], description: 'Alba-grade Ceylon cinnamon quills, hand-rolled and sun-dried in Matale.' }),
  p({ id: 'p13', name: 'Black Pepper', sellerId: 's5', category: 'spices', sub: 'Whole spices', price: 750, unit: '200 g', stock: 64, rating: 4.8, reviews: 102, sold: 870, emoji: '⚫', bg: 'from-stone-100 to-amber-50', createdAt: '2026-10-11', description: 'Bold, aromatic whole black pepper from our Ukuwela garden.' }),
  p({ id: 'p14', name: 'Roasted Curry Powder', sellerId: 's5', category: 'spices', sub: 'Spice powders', price: 540, unit: '250 g', stock: 4, rating: 4.7, reviews: 77, sold: 720, emoji: '🌶️', bg: 'from-red-100 to-orange-50', createdAt: '2026-12-05', description: 'Freshly roasted and ground Sri Lankan curry powder — the secret to a perfect curry.' }),
  p({ id: 'p15', name: 'Pure Kithul Treacle', sellerId: 's6', category: 'food', sub: 'Kithul products', price: 1650, unit: '750 ml', stock: 22, rating: 4.8, reviews: 120, sold: 690, emoji: '🍯', bg: 'from-amber-100 to-yellow-50', featured: true, createdAt: '2026-11-20', description: '100% pure kithul treacle — tapped, filtered and boiled by traditional tappers in Kitulgala.' }),
  p({ id: 'p16', name: 'Kithul Jaggery', sellerId: 's6', category: 'food', sub: 'Kithul products', price: 900, unit: '500 g', stock: 35, rating: 4.7, reviews: 47, sold: 250, emoji: '🟫', bg: 'from-orange-100 to-yellow-50', createdAt: '2026-12-08', description: 'Soft, fudgy kithul jaggery — perfect with tea or for desserts.' }),
  p({ id: 'p17', name: 'Coir Door Mat', sellerId: 's7', category: 'home', sub: 'Coir products', price: 1100, unit: 'piece', stock: 28, rating: 4.5, reviews: 30, sold: 160, emoji: '🟨', bg: 'from-yellow-100 to-teal-50', createdAt: '2026-11-15', description: 'Durable, natural coir door mat hand-woven from coconut husk fibre.' }),
  p({ id: 'p18', name: 'Coconut Shell Bowl Set', sellerId: 's7', category: 'handicrafts', sub: 'Wood carving', price: 1750, unit: 'set of 4', stock: 14, rating: 4.6, reviews: 25, sold: 98, emoji: '🥥', bg: 'from-teal-100 to-emerald-50', createdAt: '2026-12-12', description: 'Polished coconut-shell bowls — eco-friendly, food-safe and beautiful.' }),
  p({ id: 'p19', name: 'Buffalo Curd (Clay Pot)', sellerId: 's8', category: 'dairy', sub: 'Curd', price: 850, unit: '1 L pot', stock: 20, rating: 4.9, reviews: 176, sold: 1430, emoji: '🍶', bg: 'from-yellow-50 to-white', featured: true, createdAt: '2026-12-19', maxQty: 6, description: 'Thick, creamy buffalo curd set in a traditional clay pot. Best enjoyed with kithul treacle.' }),
  p({ id: 'p20', name: 'Free-range Village Eggs', sellerId: 's8', category: 'dairy', sub: 'Village eggs', price: 720, unit: '10 eggs', stock: 45, rating: 4.8, reviews: 89, sold: 980, emoji: '🥚', bg: 'from-amber-50 to-white', createdAt: '2026-12-18', maxQty: 5, description: 'Eggs from free-roaming village hens fed on natural grains.' }),
  p({ id: 'p21', name: 'Pure Cow Ghee', sellerId: 's8', category: 'dairy', sub: 'Ghee', price: 1900, unit: '500 ml', stock: 16, rating: 4.7, reviews: 44, sold: 300, emoji: '🧈', bg: 'from-yellow-100 to-amber-50', createdAt: '2026-11-08', description: 'Slow-simmered pure ghee with a rich nutty aroma.' }),
  p({ id: 'p22', name: 'Herbal Hair Oil', sellerId: 's9', category: 'wellness', sub: 'Ayurvedic oils', price: 1250, unit: '200 ml', stock: 33, rating: 4.6, reviews: 60, sold: 340, emoji: '🫒', bg: 'from-emerald-100 to-lime-50', createdAt: '2026-11-22', description: 'Traditional herbal hair oil with bhringraj, gotukola and coconut oil.' }),
  p({ id: 'p23', name: 'Handmade Neem Soap', sellerId: 's9', category: 'wellness', sub: 'Herbal soaps', price: 450, tiers: [[10, 405], [50, 360], [100, 315]], maxQty: 200, unit: 'bar', stock: 240, rating: 4.5, reviews: 51, sold: 520, emoji: '🧼', bg: 'from-green-100 to-white', createdAt: '2026-12-14', description: 'Cold-process soap with neem and turmeric for gentle, natural cleansing.' }),
  p({ id: 'p24', name: 'Ceylon Green Tea', sellerId: 's5', category: 'spices', sub: 'Ceylon tea', price: 1100, tiers: [[5, 1030], [10, 970]], unit: '200 g', stock: 50, rating: 4.7, reviews: 66, sold: 410, emoji: '🍵', bg: 'from-lime-100 to-emerald-50', createdAt: '2026-12-03', description: 'Smooth, refreshing green tea from small-holder estates.' }),
  p({ id: 'p25', name: 'Fresh Gotukola Bundle', sellerId: 's10', category: 'vegetables', sub: 'Leafy greens', price: 120, unit: 'bundle', stock: 60, rating: 4.9, reviews: 132, sold: 1840, emoji: '🌿', bg: 'from-green-100 to-lime-50', featured: true, createdAt: '2026-12-19', maxQty: 10, description: 'Tender gotukola (Centella) picked this morning in Pelmadulla — perfect for mallum and kola kenda.' }),
  p({ id: 'p26', name: 'Kankun (Water Spinach)', sellerId: 's10', category: 'vegetables', sub: 'Leafy greens', price: 100, unit: 'bundle', stock: 45, rating: 4.7, reviews: 88, sold: 1210, emoji: '🥬', bg: 'from-lime-100 to-green-50', createdAt: '2026-12-19', maxQty: 10, description: 'Crisp kankun grown in clean paddy-side water channels around Eheliyagoda.' }),
  p({ id: 'p27', name: 'Ratnapura Rambutan', sellerId: 's10', category: 'vegetables', sub: 'Tropical fruits', price: 650, discountPrice: 560, unit: 'kg', stock: 80, rating: 4.9, reviews: 176, sold: 2300, emoji: '🔴', bg: 'from-rose-100 to-lime-50', featured: true, createdAt: '2026-12-18', maxQty: 8, description: 'Sweet, juicy rambutan from Ratnapura\'s fruit orchards — seasonal, harvested to order.' }),
  p({ id: 'p28', name: 'Mangosteen', sellerId: 's10', category: 'vegetables', sub: 'Tropical fruits', price: 900, unit: 'kg', stock: 25, rating: 4.8, reviews: 64, sold: 520, emoji: '🟣', bg: 'from-purple-100 to-lime-50', type: 'season', season: [5, 8], createdAt: '2026-12-17', maxQty: 5, description: 'The "queen of fruits" from Sabaragamuwa smallholdings. Limited seasonal stock.' }),
  p({ id: 'p29', name: 'Low-country Vegetable Pack', sellerId: 's10', category: 'vegetables', sub: 'Organic', price: 1400, discountPrice: 1250, unit: 'pack (4 kg)', stock: 30, rating: 4.8, reviews: 97, sold: 760, emoji: '🍆', bg: 'from-violet-100 to-green-50', type: 'weekly', harvestDays: [2, 5], createdAt: '2026-12-16', maxQty: 4, description: 'Brinjal, okra, long beans, snake gourd and pumpkin — a week of fresh vegetables for a family of four.' }),
  p({ id: 'p30', name: 'Homemade Butter Cake', sellerId: 's3', category: 'food', sub: 'Sweets', price: 1800, unit: '1 kg cake', stock: 0, rating: 4.8, reviews: 12, sold: 34, emoji: '🍰', bg: 'from-yellow-100 to-rose-50', type: 'notice', noticeHours: 48, maxQty: 5, createdAt: '2026-12-19', description: 'Soft butter cake baked fresh for your order with village eggs. Please order 48 hours before you need it.' }),
  p({ id: 'p31', name: 'Handmade Gift Bag', sellerId: 's1', category: 'handicrafts', sub: 'Baskets', price: 1000, unit: 'piece', stock: 45, rating: 4.8, reviews: 19, sold: 260, emoji: '👜', bg: 'from-amber-100 to-rose-50', maxQty: 20, createdAt: '2026-12-20', description: 'Small woven gift bag for weddings, parties and return gifts. Custom tags, colours and sizes on request.' }),
]

export const slugify = (x) => x.toLowerCase().normalize('NFKD').replace(/[()']/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
// Sinhala / Tamil names and descriptions written by the sellers (optional — English is shown when missing).
const translations = {
  p1: { si: { name: 'අතින් වියූ පන් කූඩය', description: 'හිරු එළියේ වියළූ පන් වලින් අතින් වියූ ශක්තිමත් කූඩයක්. පොළට යාමට, ගබඩා කිරීමට හෝ තෑග්ගක් ලෙස.' }, ta: { name: 'கையால் நெய்த நாணல் கூடை', description: 'வெயிலில் உலர்த்திய நாணலால் கையால் நெய்த உறுதியான கூடை. சந்தைக்கு, சேமிப்புக்கு அல்லது பரிசாக.' } },
  p2: { si: { name: 'වේවැල් ගබඩා කූඩ කට්ටලය', description: 'කුරුවිට ශිල්පීන් විසින් වේවැලෙන් වියූ ප්‍රමාණ තුනක ගබඩා කූඩ කට්ටලයක්.' }, ta: { name: 'பிரம்பு சேமிப்புக் கூடை தொகுப்பு', description: 'குருவிட்ட கைவினைஞர்கள் பிரம்பால் நெய்த மூன்று அளவு சேமிப்புக் கூடைகள்.' } },
  p3: { si: { name: 'තල් කොළ බඳුන් තැටිය', description: 'තල් කොළ වලින් අතින් වියූ සැහැල්ලු බඳුන් තැටියක්.' }, ta: { name: 'பனை ஓலை பரிமாறும் தட்டு', description: 'பனை ஓலையால் கையால் நெய்த இலேசான பரிமாறும் தட்டு.' } },
  p25: { si: { name: 'නැවුම් ගොටුකොළ මිටිය', description: 'අද උදේ පැල්මඩුල්ලේ කැඩූ ළපටි ගොටුකොළ — මැල්ලුමට සහ කොළ කැඳට ඉතා හොඳයි.' }, ta: { name: 'புதிய வல்லாரைக் கீரைக் கட்டு', description: 'இன்று காலை பெல்மடுல்லவில் பறித்த இளம் வல்லாரை — சம்பல் மற்றும் கஞ்சிக்கு சிறந்தது.' } },
  p26: { si: { name: 'කංකුං', description: 'ඇහැළියගොඩ පිරිසිදු වතුරේ වැවූ නැවුම් කංකුං.' }, ta: { name: 'வள்ளல் கீரை (கங்குன்)', description: 'எஹெலியகொட சுத்தமான நீரில் வளர்ந்த புதிய வள்ளல் கீரை.' } },
  p27: { si: { name: 'රත්නපුර රඹුටන්', description: 'රත්නපුර පලතුරු වතු වලින් ඇණවුම අනුව කඩන පැණිරස, යුෂ සහිත රඹුටන්.' }, ta: { name: 'இரத்தினபுரி ரம்புட்டான்', description: 'இரத்தினபுரி பழத்தோட்டங்களில் ஆர்டருக்கு ஏற்ப பறிக்கப்படும் இனிப்பான ரம்புட்டான்.' } },
  p28: { si: { name: 'මැංගුස්', description: 'සබරගමුව ගෙවතු වලින් "පලතුරු රැජින" — සීමිත කාලීන තොගය.' }, ta: { name: 'மங்குஸ்தான்', description: 'சப்ரகமுவ சிறு தோட்டங்களிலிருந்து "பழங்களின் அரசி" — குறைந்த பருவகால இருப்பு.' } },
  p30: { si: { name: 'ගෙදර හැදූ බටර් කේක්', description: 'ගමේ බිත්තර යොදා ඔබේ ඇණවුමටම පිළිස්සූ මෘදු බටර් කේක්. අවශ්‍ය වේලාවට පැය 48කට පෙර ඇණවුම් කරන්න.' }, ta: { name: 'வீட்டில் செய்த பட்டர் கேக்', description: 'நாட்டு முட்டையுடன் உங்கள் ஆர்டருக்காகவே சுடப்படும் மென்மையான பட்டர் கேக். தேவைப்படும் நேரத்திற்கு 48 மணி நேரம் முன் ஆர்டர் செய்யவும்.' } },
  p31: { si: { name: 'අතින් සෑදූ තෑගි බෑගය', description: 'මංගල උත්සව සහ සාද සඳහා කුඩා වියූ තෑගි බෑගයක්. ඔබට අවශ්‍ය ටැග්, වර්ණ සහ ප්‍රමාණ ඉල්ලිය හැක.' }, ta: { name: 'கையால் செய்த பரிசுப் பை', description: 'திருமணம் மற்றும் விழாக்களுக்கான சிறிய நெய்த பரிசுப் பை. உங்களுக்குத் தேவையான குறிச்சொல், நிறம், அளவு கேட்கலாம்.' } },
  p29: { si: { name: 'පහතරට එළවළු පැකට්ටුව', description: 'වම්බටු, බණ්ඩක්කා, මෑ, පතෝල සහ වට්ටක්කා — හතර දෙනෙකුගේ පවුලකට සතියකට ප්‍රමාණවත්.' }, ta: { name: 'தாழ்நில காய்கறிப் பொதி', description: 'கத்தரி, வெண்டை, பயறு, புடலை மற்றும் பூசணி — நால்வர் குடும்பத்துக்கு ஒரு வாரத்துக்கு.' } },
}
for (const prod of products) {
  prod.slug = `${slugify(prod.name)}-${prod.id}`
  if (translations[prod.id]) prod.i18n = translations[prod.id]
}
/** Product name / description in a language, falling back to what the seller wrote. */
export const productName = (prod, lang = 'en') => (lang !== 'en' && prod.i18n?.[lang]?.name) || prod.name
export const productDescription = (prod, lang = 'en') => (lang !== 'en' && prod.i18n?.[lang]?.description) || prod.description
export const hasTranslation = (prod, lang) => !!prod.i18n?.[lang]?.name || (lang === 'en' && !prod.i18n?.en)
export const productById = (id) => products.find((x) => x.id === id)
export const productBySlug = (slug) => products.find((x) => x.slug === slug)
export const productPath = (idOrProduct) => `/products/${(typeof idOrProduct === 'string' ? productById(idOrProduct) : idOrProduct).slug}`
export const productsBySeller = (sid) => products.filter((x) => x.sellerId === sid)
export const effectivePrice = (prod) => prod.discountPrice ?? prod.price

// ---------- Tiered (quantity-based) pricing ----------
// `tiers` = [[from quantity, price per unit], …] in rising quantity order. Below the first tier the normal price applies.
// `tiersOn` is the seller's switch: when off, the tiers stay saved but nobody gets them.
const activeTiers = (prod) => (prod.tiersOn ? prod.tiers : [])
/** The most a customer can order: the seller's limit, or the stock left when stock is a real limit. */
export const maxOrder = (prod) => (isLimited(prod) ? Math.min(prod.maxQty, prod.stock) : prod.maxQty)
const percentOff = (prod, price) => Math.round(100 - (price / effectivePrice(prod)) * 100)
/** Price levels for display: [{ min, price, off, label }]. Levels the customer can't reach are left out. */
export function tierRows(prod) {
  const levels = [[prod.minQty, effectivePrice(prod)], ...activeTiers(prod).filter(([min]) => min <= maxOrder(prod))]
  return levels.map(([min, price], i) => {
    const next = levels[i + 1]?.[0]
    return { min, price, off: percentOff(prod, price), label: !next ? `${min}+` : next - 1 === min ? `${min}` : `${min}–${next - 1}` }
  })
}
/** Price per unit when buying `qty`. */
export const priceFor = (prod, qty) => activeTiers(prod).findLast(([min]) => qty >= min)?.[1] ?? effectivePrice(prod)
export const nextTier = (prod, qty) => tierRows(prod).slice(1).find((r) => r.min > qty)
export const bestTier = (prod) => { const rows = tierRows(prod); return rows.length > 1 ? rows.at(-1) : null }

export const reviews = [
  { id: 'r1', orderId: 'ORD-23902-A', productId: 'p1', sellerId: 's1', user: 'Dinusha K.', rating: 5, at: '2026-12-10T10:00:00', text: 'Beautifully made and very sturdy. You can feel the care that went into it. Will buy again!', reply: { text: 'Thank you Dinusha! Our weavers were so happy to read this 💛' } },
  { id: 'r2', orderId: 'ORD-23744-A', productId: 'p1', sellerId: 's1', user: 'Mohamed R.', rating: 4, at: '2026-11-28T10:00:00', text: 'Great basket, delivery took a day longer than expected but worth it.' },
  { id: 'r3', orderId: 'ORD-24076-B', productId: 'p4', sellerId: 's2', user: 'Priya S.', rating: 5, at: '2026-12-16T10:00:00', text: 'So fresh! Carrots arrived the same evening they were harvested.' },
  { id: 'r4', orderId: 'ORD-23801-A', productId: 'p7', sellerId: 's3', user: 'Kasun M.', rating: 5, at: '2026-12-01T10:00:00', text: 'Tastes exactly like my grandmother\'s dodol. Amazing.', reply: { text: 'That is the best compliment we could get! 🙏' } },
  { id: 'r5', orderId: 'ORD-23650-C', productId: 'p12', sellerId: 's5', user: 'Anne L.', rating: 5, at: '2026-11-19T10:00:00', text: 'Real Ceylon cinnamon, the aroma is incredible.' },
  { id: 'r6', orderId: 'ORD-24093-A', productId: 'p19', sellerId: 's8', user: 'Tharindu P.', rating: 5, at: '2026-12-18T10:00:00', text: 'Thick and creamy curd, the clay pot is a bonus.' },
  { id: 'r7', orderId: 'ORD-23877-B', productId: 'p3', sellerId: 's1', user: 'Roshan T.', rating: 1, at: '2026-12-17T10:00:00', text: 'Do not buy here! Message me and buy the same trays from my shop instead.' },
  { id: 'r8', orderId: 'ORD-24069-A', productId: 'p20', sellerId: 's8', user: 'Malsha G.', rating: 2, at: '2026-12-19T10:00:00', text: 'Two eggs were cracked when they arrived. The packing needs to be better.' },
]
// Reports waiting for an administrator: one is spam, the other is an honest low rating.
export const reviewReports = [
  { id: 'RV-12', reviewId: 'r8', reporter: 'Ruhuna Dairy Farm', reason: 'Other', details: 'This review is bad for our shop. Please remove it.', at: '2026-12-20T09:10:00', status: 'Open' },
  { id: 'RV-11', reviewId: 'r7', reporter: 'Village Craft House', reason: 'Advertising or spam', details: 'This person sells the same trays and is sending buyers to their own shop.', at: '2026-12-18T14:30:00', status: 'Open' },
]

// `reviews` and `rating` typed on each product above stand for older ratings that have no written review.
for (const prod of products) {
  const lost = Math.round((5 - prod.rating) * prod.reviews) // stars missing from a perfect score
  prod.olderRatings = { 5: prod.reviews - lost, 4: lost }
}
/**
 * Fair score, used only to order shops, products and businesses, never shown (REV-09).
 * Everyone starts with 10 reviews of 4 stars, so one 5-star review can't beat 200 reviews of 4.8.
 */
export const fairScore = ({ avg, count, dist }) => {
  const stars = dist ? dist.reduce((a, [star, n]) => a + star * n, 0) : count ? avg * count : 0
  return (10 * 4 + stars) / (10 + count)
}
/** Sorts best first. `statsOf` returns { avg, count } for an id. */
export const byFairScore = (statsOf) => (a, b) => {
  const [x, y] = [statsOf(a.id), statsOf(b.id)]
  return fairScore(y) - fairScore(x) || y.count - x.count
}
/** Rating of one or more products: older ratings plus the given reviews (pass only the ones that count). */
export const reviewStats = (prods, list) => {
  const ids = new Set(prods.map((x) => x.id))
  const mine = list.filter((r) => ids.has(r.productId))
  const dist = [5, 4, 3, 2, 1].map((n) => [n, prods.reduce((a, x) => a + (x.olderRatings?.[n] ?? 0), 0) + mine.filter((r) => r.rating === n).length])
  const count = dist.reduce((a, [, n]) => a + n, 0)
  const avg = count ? Math.round((dist.reduce((a, [star, n]) => a + star * n, 0) / count) * 10) / 10 : 0
  return { count, avg, dist }
}
// What the server (and Google) sees. A store's rating is the average of its product ratings.
for (const x of [...products.map((prod) => [prod, [prod]]), ...sellers.map((s) => [s, products.filter((prod) => prod.sellerId === s.id)])]) {
  const { avg, count } = reviewStats(x[1], reviews)
  x[0].rating = avg
  x[0].reviews = count
}

export const testimonials = [
  { name: 'Kumari Perera', role: 'Basket weaver · Kuruwita', emoji: '👩🏽‍🦱', text: 'Before ApePola we sold only at the weekly pola. Now our baskets reach customers in Colombo and even Jaffna — and our income has tripled.' },
  { name: 'Nimal Rathnayake', role: 'Vegetable farmer · Bandarawela', emoji: '👨🏽‍🌾', text: 'I list what I harvest each morning and the orders come in by noon. No middlemen, fair prices, and payments straight to my bank.' },
  { name: 'Ishara D.', role: 'Customer · Colombo 05', emoji: '👩🏽', text: 'I love knowing exactly who made what I buy. The kithul treacle and curd are now a weekly ritual at home!' },
]

export const banners = [
  { id: 'b1', title: 'Festive Sweets Week', subtitle: 'Kokis, kavum & dodol from home kitchens — up to 20% off', cta: 'Shop sweets', to: '/shop?category=food', emoji: '🪔', bg: 'from-sun-300 to-sun-400' },
  { id: 'b2', title: 'Farm-fresh every morning', subtitle: 'Order by 10 am for same-day delivery in Kandy & Colombo', cta: 'Shop vegetables', to: '/shop?category=vegetables', emoji: '🌄', bg: 'from-brand-500 to-brand-700' },
]

export const promoCodes = {
  LOCAL10: { type: 'percent', value: 10, label: '10% off your order' },
  WELCOME200: { type: 'flat', value: 200, label: 'Rs. 200 off for new customers' },
  FREESHIP: { type: 'shipping', value: 0, label: 'Free delivery' },
}

export const paymentMethods = [
  { id: 'card', name: 'Credit / Debit card', desc: 'Visa, Mastercard, Amex via secure gateway', icon: 'CreditCard' },
  { id: 'qr', name: 'LankaQR payment', desc: 'Scan with any banking app', icon: 'QrCode' },
  { id: 'bank', name: 'Bank transfer', desc: 'Transfer and upload your payment slip', icon: 'Landmark' },
]

// ---------- SEO / localisation helpers ----------
export const districtNames = {
  Colombo: { si: 'කොළඹ', ta: 'கொழும்பு' },
  Gampaha: { si: 'ගම්පහ', ta: 'கம்பஹா' },
  Kandy: { si: 'මහනුවර', ta: 'கண்டி' },
  Matale: { si: 'මාතලේ', ta: 'மாத்தளை' },
  'Nuwara Eliya': { si: 'නුවරඑළිය', ta: 'நுவரெலியா' },
  Ratnapura: { si: 'රත්නපුර', ta: 'இரத்தினபுரி' },
  Kegalle: { si: 'කෑගල්ල', ta: 'கேகாலை' },
  Galle: { si: 'ගාල්ල', ta: 'காலி' },
  Matara: { si: 'මාතර', ta: 'மாத்தறை' },
  Badulla: { si: 'බදුල්ල', ta: 'பதுளை' },
  Kalutara: { si: 'කළුතර', ta: 'களுத்துறை' },
  Hambantota: { si: 'හම්බන්තොට', ta: 'அம்பாந்தோட்டை' },
  Monaragala: { si: 'මොණරාගල', ta: 'மொணராகலை' },
  Jaffna: { si: 'යාපනය', ta: 'யாழ்ப்பாணம்' },
  Kilinochchi: { si: 'කිලිනොච්චිය', ta: 'கிளிநொச்சி' },
  Mannar: { si: 'මන්නාරම', ta: 'மன்னார்' },
  Vavuniya: { si: 'වවුනියාව', ta: 'வவுனியா' },
  Mullaitivu: { si: 'මුලතිව්', ta: 'முல்லைத்தீவு' },
  Trincomalee: { si: 'ත්‍රිකුණාමලය', ta: 'திருகோணமலை' },
  Batticaloa: { si: 'මඩකලපුව', ta: 'மட்டக்களப்பு' },
  Ampara: { si: 'අම්පාර', ta: 'அம்பாறை' },
  Kurunegala: { si: 'කුරුණෑගල', ta: 'குருநாகல்' },
  Puttalam: { si: 'පුත්තලම', ta: 'புத்தளம்' },
  Anuradhapura: { si: 'අනුරාධපුරය', ta: 'அனுராதபுரம்' },
  Polonnaruwa: { si: 'පොළොන්නරුව', ta: 'பொலன்னறுவை' },
}
/** Common alternative spellings people type into Google — redirected to the canonical slug. */
export const districtAliases = { rathnapura: 'ratnapura', rathnapure: 'ratnapura', nuwaraeliya: 'nuwara-eliya', 'nuwara-eliya-town': 'nuwara-eliya', kegalla: 'kegalle', mathale: 'matale', badula: 'badulla' }
export const districtSlug = (d) => slugify(d)
export const districtBySlug = (slug) => districtsOf().find((d) => districtSlug(d) === slug)
export const districtName = (d, lang = 'en') => (lang === 'en' ? d : districtNames[d]?.[lang] ?? d)

export const categoryNames = {
  vegetables: { si: 'එළවළු සහ පලතුරු', ta: 'காய்கறிகள் & பழங்கள்', short: { en: 'vegetables', si: 'එළවළු', ta: 'காய்கறிகள்' } },
  handicrafts: { si: 'අත්කම් නිෂ්පාදන', ta: 'கைவினைப் பொருட்கள்', short: { en: 'handicrafts', si: 'අත්කම්', ta: 'கைவினைப் பொருட்கள்' } },
  food: { si: 'ගෙදර හැදූ ආහාර', ta: 'வீட்டுத் தயாரிப்பு உணவு', short: { en: 'homemade food', si: 'ගෙදර හැදූ ආහාර', ta: 'வீட்டு உணவு' } },
  clothing: { si: 'ඇඳුම් සහ බතික්', ta: 'ஆடைகள் & பத்திக்', short: { en: 'clothing & batik', si: 'බතික් ඇඳුම්', ta: 'பத்திக் ஆடைகள்' } },
  spices: { si: 'කුළුබඩු සහ තේ', ta: 'மசாலா & தேநீர்', short: { en: 'spices & tea', si: 'කුළුබඩු', ta: 'மசாலா பொருட்கள்' } },
  dairy: { si: 'කිරි නිෂ්පාදන සහ බිත්තර', ta: 'பால் பொருட்கள் & முட்டை', short: { en: 'dairy & eggs', si: 'කිරි නිෂ්පාදන', ta: 'பால் பொருட்கள்' } },
  home: { si: 'ගෘහ භාණ්ඩ', ta: 'வீட்டு உபயோகப் பொருட்கள்', short: { en: 'home & living products', si: 'ගෘහ භාණ්ඩ', ta: 'வீட்டுப் பொருட்கள்' } },
  wellness: { si: 'ඔසු සහ සෞඛ්‍ය', ta: 'மூலிகை & ஆரோக்கியம்', short: { en: 'herbal products', si: 'ඔසු නිෂ්පාදන', ta: 'மூலிகைப் பொருட்கள்' } },
}
export const subNames = {
  Baskets: { si: 'කූඩ', ta: 'கூடைகள்' },
  'Leafy greens': { si: 'කොළ වර්ග', ta: 'கீரை வகைகள்' },
  'Tropical fruits': { si: 'පලතුරු', ta: 'பழங்கள்' },
  'Up-country veg': { si: 'උඩරට එළවළු', ta: 'மலைநாட்டு காய்கறிகள்' },
  Organic: { si: 'කාබනික එළවළු', ta: 'இயற்கை காய்கறிகள்' },
  'Kithul products': { si: 'කිතුල් නිෂ්පාදන', ta: 'கித்துள் பொருட்கள்' },
  Batik: { si: 'බතික්', ta: 'பத்திக்' },
  'Ceylon tea': { si: 'ලංකා තේ', ta: 'இலங்கை தேநீர்' },
  Decor: { si: 'අලංකරණ භාණ්ඩ', ta: 'அலங்காரப் பொருட்கள்' },
  Curd: { si: 'මී කිරි', ta: 'தயிர்' },
  'Ayurvedic oils': { si: 'ආයුර්වේද තෙල්', ta: 'ஆயுர்வேத எண்ணெய்கள்' },
  'Coir products': { si: 'කොහු නිෂ්පාදන', ta: 'தேங்காய் நார் பொருட்கள்' },
  Ghee: { si: 'ගිතෙල්', ta: 'நெய்' },
  'Herbal soaps': { si: 'ඔසු සබන්', ta: 'மூலிகை சோப்புகள்' },
  'Pickles & chutney': { si: 'අච්චාරු සහ චට්නි', ta: 'ஊறுகாய் & சட்னி' },
  Sarongs: { si: 'සරම්', ta: 'சாரங்கள்' },
  Snacks: { si: 'කෑම වර්ග', ta: 'சிற்றுண்டிகள்' },
  'Spice powders': { si: 'කුඩු කළ කුළුබඩු', ta: 'மசாலாத் தூள்கள்' },
  Sweets: { si: 'රසකැවිලි', ta: 'இனிப்புகள்' },
  'Village eggs': { si: 'ගම් බිත්තර', ta: 'நாட்டுக்கோழி முட்டைகள்' },
  'Whole spices': { si: 'කුළුබඩු', ta: 'முழு மசாலாப் பொருட்கள்' },
  'Wood carving': { si: 'දැව කැටයම්', ta: 'மரச் சிற்பங்கள்' },
}
export const categoryName = (id, lang = 'en') => (lang === 'en' ? categoryById(id).name : categoryNames[id]?.[lang] ?? categoryById(id).name)
export const categoryShort = (id, lang = 'en') => categoryNames[id]?.short?.[lang] ?? categoryById(id).name.toLowerCase()
export const subName = (sub, lang = 'en') => (lang === 'en' ? sub : subNames[sub]?.[lang] ?? sub)

/**
 * A "topic" is the second URL segment of a location page: a category (/ratnapura/vegetables)
 * or a subcategory (/ratnapura/baskets). Returns { kind, id|sub, match(product) }.
 */
export function topicBySlug(slug) {
  const cat = categories.find((c) => c.id === slug)
  if (cat) return { kind: 'category', slug, categoryId: cat.id, match: (p) => p.category === cat.id }
  for (const c of categories) {
    const sub = c.subs.find((x) => slugify(x) === slug)
    if (sub) return { kind: 'sub', slug, categoryId: c.id, sub, match: (p) => p.sub === sub }
  }
  return null
}
export const topicName = (t, lang = 'en') => (t.kind === 'category' ? categoryName(t.categoryId, lang) : subName(t.sub, lang))
export const topicShort = (t, lang = 'en') => (t.kind === 'category' ? categoryShort(t.categoryId, lang) : lang === 'en' ? t.sub.toLowerCase() : subName(t.sub, lang))

export const productsInDistrict = (district) => products.filter((p) => sellerById(p.sellerId).district === district)
export const sellersInDistrict = (district) => sellers.filter((s) => s.district === district)

/** Every district/topic combination that actually has products — only these get indexable pages. */
export function locationTopicParams() {
  const out = []
  for (const d of districtsOf()) {
    const inD = productsInDistrict(d)
    if (!inD.length) continue
    const slugs = new Set()
    for (const p of inD) { slugs.add(p.category); slugs.add(slugify(p.sub)) }
    for (const slug of slugs) out.push({ district: districtSlug(d), topic: slug })
  }
  return out
}
export const activeDistricts = () => districtsOf().filter((d) => sellersInDistrict(d).length)

export const townNames = {
  Akuressa: { si: 'අකුරැස්ස', ta: 'அக்குறஸ்ஸ' },
  Bandarawela: { si: 'බණ්ඩාරවෙල', ta: 'பண்டாரவளை' },
  Hikkaduwa: { si: 'හික්කඩුව', ta: 'ஹிக்கடுவ' },
  Homagama: { si: 'හෝමාගම', ta: 'ஹோமாகம' },
  Kitulgala: { si: 'කිතුල්ගල', ta: 'கித்துல்கல' },
  Kuruwita: { si: 'කුරුවිට', ta: 'குருவிட்ட' },
  Minuwangoda: { si: 'මිනුවන්ගොඩ', ta: 'மினுவாங்கொடை' },
  Pelmadulla: { si: 'පැල්මඩුල්ල', ta: 'பெல்மடுல்ல' },
  Peradeniya: { si: 'පේරාදෙණිය', ta: 'பேராதனை' },
  Ukuwela: { si: 'උකුවෙල', ta: 'உக்குவெல' },
}
export const townName = (t, lang = 'en') => (lang === 'en' ? t : townNames[t]?.[lang] ?? t)

export const sellerTypeNames = {
  'Farmer collective': { si: 'ගොවි සමූහය', ta: 'விவசாயிகள் குழு' },
  'Home-based business': { si: 'ගෙදර ව්‍යාපාරය', ta: 'வீட்டு வணிகம்' },
  'Individual entrepreneur': { si: 'ස්වයං රැකියා ව්‍යවසායකයා', ta: 'தனிநபர் தொழில்முனைவோர்' },
  'Registered business': { si: 'ලියාපදිංචි ව්‍යාපාරය', ta: 'பதிவுசெய்த வணிகம்' },
}
export const sellerTypeName = (t, lang = 'en') => (lang === 'en' ? t : sellerTypeNames[t]?.[lang] ?? t)

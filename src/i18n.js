// UI strings for English, Sinhala and Tamil (FR-20).
// Translations are a first draft and should be reviewed by native speakers.

export const languages = [
  { code: 'en', label: 'English', short: 'EN' },
  { code: 'si', label: 'සිංහල', short: 'සි' },
  { code: 'ta', label: 'தமிழ்', short: 'த' },
]

export const strings = {
  en: {
    verBusiness: 'Verified business', verIdentity: 'ID verified', verNone: 'Not verified yet',
    avDaily: 'Harvested every day', avWeekly: 'Harvested every {days}', avMade: 'Made to order, takes {n} days', avNotice: 'Needs {n} hours’ notice', avSeason: 'In season {from} to {to}', avMonth: 'In season in {from}', avPreOrder: 'Pre-order, ready in {n} days', avReady: 'Ready from {date}', avOff: 'Not in season. Back in {month}',
    customAvailable: 'Custom orders available', customRequest: 'Request a custom order',
    tierTitle: 'Buy more, save more', tierQty: 'Quantity', tierPrice: 'Price per unit', tierSave: 'You save', tierSaved: 'You save {amount} ({off}%)',
    tierNext: 'Add {n} more to pay {price} each and save {off}%', tierUpTo: 'Save up to {off}% on {n}+', tierDiscount: 'Quantity discount',
    home: 'Home', shop: 'Shop', stores: 'Stores', categories: 'Categories', sell: 'Sell on ApePola',
    search: 'Search products, stores or villages…', cart: 'Cart', login: 'Log in', favourites: 'Favourites', myOrders: 'My orders',
    heroTitle1: 'Local products.', heroTitle2: 'Our marketplace.',
    heroSub: 'Buy directly from farmers, artisans and home-based businesses across Sri Lanka — fresh, handmade and fairly priced.',
    shopNow: 'Shop now', startSelling: 'Start selling — it\'s free', addToCart: 'Add to cart',
    featured: 'Featured products', byCategory: 'Shop by category', nearYou: 'Fresh near you', topStores: 'Top entrepreneurs',
    newArrivals: 'New arrivals', viewAll: 'View all',
  },
  si: {
    verBusiness: 'තහවුරු කළ ව්‍යාපාරය', verIdentity: 'හැඳුනුම්පත තහවුරු කර ඇත', verNone: 'තවම තහවුරු කර නැත',
    avDaily: 'දිනපතා අස්වනු නෙළයි', avWeekly: 'අස්වනු නෙළන දින: {days}', avMade: 'ඇණවුමට සාදයි, දින {n}ක් ගතවේ', avNotice: 'පැය {n}කට පෙර ඇණවුම් කරන්න', avSeason: 'වාරය: {from} සිට {to} දක්වා', avMonth: 'වාරය: {from}', avPreOrder: 'පෙර ඇණවුම, දින {n}කින් සූදානම්', avReady: '{date} සිට ලබාගත හැක', avOff: 'දැන් වාරය නොවේ. නැවත {month} මාසයේ',
    customAvailable: 'විශේෂ ඇණවුම් ලබාගත හැක', customRequest: 'විශේෂ ඇණවුමක් ඉල්ලන්න',
    tierTitle: 'වැඩියෙන් ගන්න, වැඩියෙන් ඉතිරි කරන්න', tierQty: 'ප්‍රමාණය', tierPrice: 'ඒකකයක මිල', tierSave: 'ඉතිරිය', tierSaved: 'ඔබට {amount} ක් ඉතිරියි ({off}%)',
    tierNext: 'තව {n} ක් එක් කළොත් එකක් {price} යි — {off}% ක් ඉතිරියි', tierUpTo: '{n}+ ගන්න විට {off}% දක්වා ඉතිරි', tierDiscount: 'ප්‍රමාණ වට්ටම',
    home: 'මුල් පිටුව', shop: 'භාණ්ඩ', stores: 'වෙළඳසැල්', categories: 'කාණ්ඩ', sell: 'අපේ පොළේ විකුණන්න',
    search: 'නිෂ්පාදන, වෙළඳසැල් හෝ ගම් සොයන්න…', cart: 'කරත්තය', login: 'පිවිසෙන්න', favourites: 'ප්‍රියතම', myOrders: 'මගේ ඇණවුම්',
    heroTitle1: 'අපේ නිෂ්පාදන.', heroTitle2: 'අපේ වෙළඳපොළ.',
    heroSub: 'ශ්‍රී ලංකාව පුරා ගොවීන්, ශිල්පීන් සහ ගෘහ ව්‍යාපාර වෙතින් සෘජුවම මිලදී ගන්න.',
    shopNow: 'දැන් මිලදී ගන්න', startSelling: 'නොමිලේ විකිණීම අරඹන්න', addToCart: 'කරත්තයට එක් කරන්න',
    featured: 'විශේෂාංග නිෂ්පාදන', byCategory: 'කාණ්ඩය අනුව සොයන්න', nearYou: 'ඔබ අසල නැවුම් භාණ්ඩ', topStores: 'ප්‍රමුඛ ව්‍යවසායකයින්',
    newArrivals: 'නව නිෂ්පාදන', viewAll: 'සියල්ල බලන්න',
  },
  ta: {
    verBusiness: 'சரிபார்க்கப்பட்ட வணிகம்', verIdentity: 'அடையாளம் சரிபார்க்கப்பட்டது', verNone: 'இன்னும் சரிபார்க்கப்படவில்லை',
    avDaily: 'தினமும் அறுவடை', avWeekly: 'அறுவடை நாட்கள்: {days}', avMade: 'ஆர்டருக்குப் பின் தயாரிப்பு, {n} நாட்கள்', avNotice: '{n} மணி நேரத்திற்கு முன் ஆர்டர் செய்யவும்', avSeason: 'பருவம்: {from} முதல் {to} வரை', avMonth: 'பருவம்: {from}', avPreOrder: 'முன் ஆர்டர், {n} நாட்களில் தயார்', avReady: '{date} முதல் கிடைக்கும்', avOff: 'இப்போது பருவம் இல்லை. மீண்டும் {month} மாதம்',
    customAvailable: 'சிறப்பு ஆர்டர்கள் கிடைக்கும்', customRequest: 'சிறப்பு ஆர்டர் கேட்கவும்',
    tierTitle: 'அதிகம் வாங்குங்கள், அதிகம் சேமியுங்கள்', tierQty: 'அளவு', tierPrice: 'ஒன்றின் விலை', tierSave: 'சேமிப்பு', tierSaved: 'நீங்கள் {amount} சேமிக்கிறீர்கள் ({off}%)',
    tierNext: 'இன்னும் {n} சேர்த்தால் ஒன்று {price} — {off}% சேமிப்பு', tierUpTo: '{n}+ வாங்கினால் {off}% வரை சேமிப்பு', tierDiscount: 'அளவு தள்ளுபடி',
    home: 'முகப்பு', shop: 'பொருட்கள்', stores: 'கடைகள்', categories: 'வகைகள்', sell: 'ApePola இல் விற்கவும்',
    search: 'பொருட்கள், கடைகள் அல்லது கிராமங்களைத் தேடுங்கள்…', cart: 'கூடை', login: 'உள்நுழைக', favourites: 'பிடித்தவை', myOrders: 'எனது ஆர்டர்கள்',
    heroTitle1: 'உள்ளூர் தயாரிப்புகள்.', heroTitle2: 'எங்கள் சந்தை.',
    heroSub: 'இலங்கை முழுவதும் உள்ள விவசாயிகள், கைவினைஞர்கள் மற்றும் வீட்டு வணிகங்களிடமிருந்து நேரடியாக வாங்குங்கள்.',
    shopNow: 'இப்போது வாங்குங்கள்', startSelling: 'இலவசமாக விற்கத் தொடங்குங்கள்', addToCart: 'கூடையில் சேர்',
    featured: 'சிறப்பு தயாரிப்புகள்', byCategory: 'வகை வாரியாக வாங்குங்கள்', nearYou: 'உங்கள் அருகில்', topStores: 'சிறந்த தொழில்முனைவோர்',
    newArrivals: 'புதிய வரவுகள்', viewAll: 'அனைத்தையும் காண்க',
  },
}

# ApePola (අපේ පොළ) — Next.js frontend

The ApePola website, built for search engines. It reads products, shops, places and categories from the backend (`../backend`).

```bash
npm install
cp .env.example .env.local   # the address of the backend, http://localhost:4000/api by default
npm run dev                  # http://localhost:3000
npm run build && npm start
```

Start the backend first. For an empty development database, run `npm run sample-data` in `backend/` to get sample shops and products.
In the backend, `WEB_URL` must be the address of this website. On the server, the website and the backend must be on the same main domain, for example `apepola.lk` and `api.apepola.lk`, or the login cookie will not work.

## What is connected

| Uses the backend | Still sample data (the page says so) |
|---|---|
| Home, shop, product, shop pages, district pages, terms and policy pages, sitemap | |
| Reviews: read, report, write (`/account/reviews`), answer (`/seller/reviews`), check (`/admin/reviews`, admin role) | |
| Custom orders: the box on the product page, the request, question, offer and payment (`/account/custom-orders`, `/checkout/custom/:id`), the shop's side (`/seller/custom-orders`), and the switch in the product form | |
| Register, login, forgotten password, profile | The courier portal (`/delivery`) |
| Wholesale (`/seller/b2b`): businesses, offers, buying requests, chat with files, quotations, orders and reviews, the plan and its payment (`/seller/subscription`), reported businesses (`/admin/b2b`, admin or support role) | |
| Cart, favourites, checkout, gifts, payment, orders, invoice, cancelling, money back, returns, support tickets, addresses | Changing the owner, NIC or BR details after approval |
| Opening a shop, or registering a business that only buys (no shop, no bank account): application, documents, status | Staff filling in the form for someone |
| Entrepreneur portal: dashboard, storefront (name, story, photos, opening hours, closing for a while, QR code), orders (accept, reject, send, deliver with proof, cancel, packing slip), products with photos, options and quantity prices, stock with its history, delivery and pickup places, returns, help from ApePola, earnings, bank account and payouts | |
| Administration: entrepreneurs and their documents, product approvals, couriers and their charges, terms and policy texts (these need the admin role), returns that need a decision and support tickets (admin or support role), checking bank slips, refunds, courier claims, seller payouts and their bank accounts (these need the finance role) | |
| Administration: overview (admin and finance also see the sales), all orders (all staff, read only), commission and the Business price, people and roles, categories, towns, promo codes, home page, and who did what (admin role) | |

## How it is connected

- **Public pages**: the Next.js server reads the backend (`src/lib/api.js`), so the first HTML has everything for Google. Answers are kept for one minute. A new product has its page at once, without a new build. If the backend stops, pages that were already made keep working.
- **Private parts**: the browser talks to the backend with RTK Query (`src/store/api.js`). Slices hold only two things: who is logged in, and the cart of a visitor. Do not copy backend data into a slice.
- **Login**: the access token is only in memory. The refresh token is in a cookie that page scripts cannot read.
- **Portals**: the menus are in `src/components/portals.jsx`. Staff see only the pages for their roles (`adminNav`). A business that only buys sees only wholesale. Only the courier portal shows invented data. To try it, get a sample shop with `npm run sample-owner` in the backend, or the finance, support or admin role with `npm run grant-role`.
- **Payment**: card and LankaQR open PayHere's own page. The customer coming back is not proof: the page asks the backend until it says "paid". The website shows only the ways to pay that are set up in the backend's `.env`.
- **Files**: the browser sends a file straight to Azure (`upload` in `src/store/api.js`), and only its key goes to the backend. The Azure account must allow this website (CORS, see the backend README). Product photos are first made smaller in the browser (`src/lib/photo.js`), which also removes the place where they were taken.
- **Product form**: `src/lib/myProduct.js` changes the backend's answer into form fields and back. It sends the name, photos, description and category only when they are different, because an administrator checks those again.
- **Custom orders**: the words for each step are in `src/lib/customOrders.js`. The backend says whose turn it is and works out the commission. The page never does.
- **Wholesale**: requests are in `src/store/wholesale.js`, the words for each status in `src/lib/wholesale.js`. The chat opens Socket.IO (`src/store/chatLive.js`) only for a business that can use it. A Socket.IO message only says "something is new", and the page then loads it with RTK Query. If the connection stops, an open chat still looks every 30 seconds.
- **Cart**: a visitor's cart is in the browser. At login it moves to the account. Prices always come from the backend.

## URLs

| Page | English | Sinhala / Tamil |
|---|---|---|
| Home | `/` | `/si`, `/ta` |
| District landing | `/ratnapura` | `/si/ratnapura` |
| District + category / subcategory | `/ratnapura/vegetables`, `/ratnapura/baskets` | `/si/ratnapura/baskets` |
| All districts | `/locations` | `/si/locations` |
| Product | `/products/handwoven-reed-basket-1001` | `/si/products/…` |
| Store | `/stores/village-craft-house` | `/si/stores/…` |
| Shop, cart, checkout, account | `/shop`, `/cart`, `/checkout`, `/account/…` | prefixed |
| Portals (noindex) | `/seller/…`, `/admin/…`, `/delivery` | prefixed |

`/en/…` redirects to the un-prefixed URL, `/rathnapura/…` (and other common misspellings) redirect to `/ratnapura/…`.
District/topic pages exist only where there are products, so Google never sees empty pages.

## SEO features

- Every public page is complete HTML from the server, with title, description, canonical, hreflang (en-LK / si-LK / ta-LK), Open Graph.
- Structured data: Organization, WebSite (search box), Product (LKR price, stock, and rating when there are reviews), Store (address, area served), BreadcrumbList, ItemList, FAQPage.
- `sitemap.xml` (all languages, with alternates) and `robots.txt` (private pages blocked).
- Product preview images at `/api/og/<product-slug>` for products without a photo.

## Where things live

- `src/app/[lang]/…` — routes (pages only set metadata and render a view)
- `src/views/` — page components; `src/views/LocationLanding.jsx` — district landing pages (server components)
- `src/lib/seo.js` — titles, descriptions, landing copy, FAQ and JSON-LD in three languages
- `src/lib/i18n-routing.js`, `src/proxy.js` — language URLs
- `src/lib/api.js`, `src/lib/site.js`, `src/lib/landing.js` — reading the backend on the server
- `src/store/` — Redux Toolkit: login, visitor's cart, RTK Query
- `src/components/shop.jsx` — product card, shop card, review, as the backend sends them
- `src/context/` — language, the person and short messages
- `src/data/` — sample data for the courier portal, and the words for product availability

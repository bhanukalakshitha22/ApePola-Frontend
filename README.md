# ApePola (අපේ පොළ) — Next.js frontend

Server-rendered version of the ApePola marketplace prototype (dummy data), built for search engines.

```bash
npm install
npm run dev        # http://localhost:3000
npm run build && npm start
```

Set `NEXT_PUBLIC_SITE_URL` (default `https://apepola.lk`) and, once you have it, `GOOGLE_SITE_VERIFICATION` (Search Console).

## URLs

| Page | English | Sinhala / Tamil |
|---|---|---|
| Home | `/` | `/si`, `/ta` |
| District landing | `/ratnapura` | `/si/ratnapura` |
| District + category / subcategory | `/ratnapura/vegetables`, `/ratnapura/baskets` | `/si/ratnapura/baskets` |
| All districts | `/locations` | `/si/locations` |
| Product | `/products/handwoven-reed-basket-p1` | `/si/products/…` |
| Store | `/stores/village-craft-house` | `/si/stores/…` |
| Shop, cart, checkout, account | `/shop`, `/cart`, `/checkout`, `/account/…` | prefixed |
| Portals (noindex) | `/seller/…`, `/admin/…`, `/delivery` | prefixed |

`/en/…` redirects to the un-prefixed URL, `/rathnapura/…` (and other common misspellings) redirect to `/ratnapura/…`.
District/topic pages exist only where there are products, so Google never sees empty pages.

## SEO features

- Every public page is pre-rendered HTML (350 static pages) with title, description, canonical, hreflang (en-LK / si-LK / ta-LK), Open Graph.
- Structured data: Organization, WebSite (search box), Product (LKR price, stock, rating), Store (address, area served), BreadcrumbList, ItemList, FAQPage.
- `sitemap.xml` (all languages, with alternates) and `robots.txt` (private pages blocked).
- Product preview images at `/api/og/<product-slug>` until real photos are uploaded.

## Where things live

- `src/app/[lang]/…` — routes (pages only set metadata and render a view)
- `src/views/` — page components; `src/views/LocationLanding.jsx` — district landing pages (server components)
- `src/lib/seo.js` — titles, descriptions, landing copy, FAQ and JSON-LD in three languages
- `src/lib/i18n-routing.js`, `src/proxy.js` — language URLs
- `src/data/` — dummy catalogue, delivery and operations data

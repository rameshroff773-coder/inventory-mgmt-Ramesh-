# Motobond Industries: Inventory Management System (MERN)

Company website, Employee portal and Admin portal for tracking adhesive tape rolls, stock receipts, cuts and low-stock alerts.

**Stack:** MongoDB, Express, React (Vite), Node.js. No authentication, by design (see PRD).

## Prerequisites
- Node.js 18+
- MongoDB running locally (`mongodb://127.0.0.1:27017`) or a MongoDB Atlas connection string

## Setup
```bash
# 1. install both apps
npm run install:all

# 2. configure the API
cp server/.env.example server/.env        # edit MONGO_URI if not using local MongoDB

# 3. load sample data (200 products, 6 vendors, ~800 rolls, history)
npm run seed

# 4. run (two terminals)
npm run dev:server     # API on http://localhost:5000
npm run dev:client     # App on http://localhost:5173
```

## Production (single server)
```bash
npm run build          # builds client/dist
npm start              # Express serves the API and the built site on :5000
```

## Entry points
| URL | What |
|---|---|
| `/`, `/products`, `/industries`, `/capabilities`, `/contact` | Company website (separate SEO URLs and meta per page) |
| `/employee` | Employee portal: Inventory, Add stock, Cut tape, Stock history |
| `/admin` | Admin portal: Dashboard, all employee screens, Products, Vendors |

## Inventory rules (all enforced in `server/routes.js`)
- Every roll is its own document with a unique ID (`MB-R000001`...) and its own `remaining` length.
- **Cutting** uses one atomic conditional update (`remaining >= length`), so a roll can never be overdrawn, even with two people cutting at once. The leftover stays on the same roll; a roll reaching 0 m becomes `depleted`.
- **Receipts** create one roll per physical roll and one ledger entry each. The product can come from any vendor.
- **Damaged** rolls are flagged (Inventory > expand product > Mark damaged), excluded from all availability totals and recorded in history.
- All receipts, cuts and damage adjustments are written to an append-only `transactions` collection.
- **Low stock:** a product is flagged when total available metres < its minimum stock level (set per product, in metres).
- **Inventory value** = sum of (remaining metres x purchase price per metre paid for that roll).
- Deactivated products and vendors stay in history but disappear from stock entry and cutting.

## API summary
`GET/POST /api/products`, `PUT /api/products/:id`, `PATCH /api/products/:id/active` | `GET /api/rolls?product=` | `POST /api/rolls/:id/damage` | `POST /api/stock` | `POST /api/cut` | `GET /api/transactions` | `GET/POST/PUT /api/vendors`, `GET /api/vendors/:id/history` | `GET /api/dashboard` | `POST /api/enquiries`

## SEO and analytics
- Per-route titles and meta descriptions, canonical, Open Graph and Twitter tags, JSON-LD organisation data (`client/index.html`, `usePageMeta`).
- `client/public/robots.txt` and `sitemap.xml` (portals are disallowed and `noindex`).
- **Before launch:** replace `www.motobondindustries.example` in `index.html`, `robots.txt` and `sitemap.xml` with the real domain; add a Search Console verification tag in `index.html`; set `VITE_GA_ID` in `client/.env` to enable Google Analytics.
- Note: this is a client-rendered SPA. For the strongest SEO, prerender the five public routes (for example with `vite-plugin-ssr` or a prerender service) when deploying.
- `og-image.svg` works for most previews; export a 1200x630 PNG for platforms that need raster images.

## Structure
```
server/  models.js  routes.js  seed.js  server.js  utils.js
client/  src/App.jsx  src/lib.js  src/styles.css
         src/components/{ui,PortalLayout}.jsx
         src/pages/Landing.jsx  pages/portal/*  pages/admin/*
```

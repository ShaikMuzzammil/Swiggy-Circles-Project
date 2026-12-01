# Swiggy Circles 🟠

**One kitchen run instead of thirty rider trips.**

A complete, working campus group-ordering platform for **Swiggy Food for Thought 2.0**: persistent circles with a shared cart, a group-unlock fee ladder, scheduled batch windows with cut-off countdowns, batched van delivery to campus hubs (pickup OTP or doorstep runner), **live map tracking on real road routes**, **real transactional email**, a password-gated operations console, and dual-mode persistence (local JSON store or **Supabase Postgres**).

> Independent student concept. Not affiliated with, endorsed by, or deployed for Swiggy.
> No real money, food or delivery moves in this prototype. Per the competition consent clause, publish only as a private preview pending Swiggy's written approval.

**Fast links:** [Run it](#1-run-it-in-90-seconds) · [Product tour](#2-product-tour) · [Architecture](#3-architecture) · [Environment keys](#4-environment-variables--integrations) · [Deploy to Vercel](DEPLOYMENT.md) · [API reference](#5-api-reference) · [Demo script](#6-two-minute-demo-script) · [Research](docs/RESEARCH.md)

---

## The idea in one paragraph

Hostel floors already order together — on WhatsApp, on one person's card, with three friends owing them money. Swiggy Circles turns that behaviour into the product: a persistent circle with one shared cart, a delivery fee that falls as the batch grows (₹49 → ₹9), a daily cut-off (order by 12:15 → hub at 13:00), and one heated van run from the city restaurant cluster to a campus hub. Students collect with an OTP for ₹9 or get doorstep delivery by a campus runner for ₹29. The same batch economics that make this cheap for students also make **remote campuses and village centres profitable for the first time** — a ₹129 solo fee becomes ₹19 in a batch.

## What is built (and actually works — verified)

Not a clickable mock. A **Next.js 16 / React 19 / TypeScript** application with a real backend:

| Capability | Where | Status |
|---|---|---|
| Cinematic opening + landing with live batch countdown | `/` | ✅ CSS-only, once per session, skippable |
| Storefront: 12 kitchens · 72 dishes · filters · sort | `/store`, `/store/[id]` | ✅ admin price edits reflect instantly |
| Curated collections + universal search (⌘K + `/`) | `/collections/*`, `/search` | ✅ dishes + kitchens + trending + recents |
| Circles: members, invite code + **real QR**, drop points | `/circle` | ✅ join persists to the DB |
| Shared cart with per-member lines + live server-side quotes | `/cart` | ✅ ladder + coupons validated server-side |
| 4-step checkout: review → slot & tier → pay → confirmation | `/checkout` | ✅ batch window picker, UPI/card demo gateway |
| **Live map tracking** — real OSRM road polylines, CARTO/OSM tiles, moving van, runner leg, thermal badge, ETA | `/orders/[id]` | ✅ MapLibre GL, keyless |
| Order state machine (PLACED → CONFIRMED → COOKING → DISPATCHED → AT_HUB → OUT_FOR_DELIVERY → DELIVERED) | `lib/repo.ts` | ✅ advances itself, ~5 min demo clock |
| **Real email** — confirmation, dispatch + route info, ready-for-pickup OTP, receipt | `lib/mail.ts` | ✅ via Resend when keyed; always recorded in the outbox |
| Payments: per-member UPI/card splits with txn refs | `/orders/[id]`, checkout | ✅ simulated gateway, clearly labelled |
| **Operations console** behind `ADMIN_PASSWORD` env | `/admin` | ✅ KPIs, charts, orders pipeline, stage advance, menu CRUD, hub pricing editor, mail outbox, users, reset |
| Ops views: kitchen prep list, van route sheet, hub manager | `/admin/ops` | ✅ same live data as students see |
| **Database persistence** — users, orders, outbox, circles, settings | Supabase Postgres or `.data/state.json` | ✅ one env pair flips the mode |
| Swiggy MCP trace on every order | tracking page + admin | ✅ 6 tool calls recorded; `SWIGGY_MCP_URL` flips to live |

## 1. Run it in 90 seconds

```bash
npm install
npm run dev          # → http://localhost:3000
```

Zero configuration needed — the app boots in **demo mode** with seeded live orders, a demo account and simulated email. Want the real integrations? Jump to [environment keys](#4-environment-variables--integrations).

**Demo logins**

| Where | Credentials |
|---|---|
| Student account | `arjun@campus.edu` / `demo1234` (or sign up — accounts persist) |
| Admin console | `circles-admin` (default `ADMIN_PASSWORD`; change it!) |

**Try the full journey:** open `/store` → add a dish **for a member** (the "who is this for?" sheet is the core group-cart interaction) → `/cart` (watch the fee ladder) → `/checkout` → pick a batch slot → pay (demo gateway) → **`/orders/<id>`** and watch the van drive the real 20 km road route to campus on the live map, with the OTP and email updates arriving as stages advance.

## 2. Product tour

| Route | What it does |
|---|---|
| `/` | Cinematic intro, live batch countdown + fee ladder, survey evidence, how-it-works |
| `/store` | Discovery home: categories rail, live batch banner, 12 kitchens, filters, sort |
| `/store/[id]` | Kitchen page: hero, offers, menu search, veg/bestseller/budget filters, group-cart adds |
| `/collections/[slug]` | View-all rails: bestsellers, under ₹150, late night, pure veg, sharing, new |
| `/search` | Universal search: dishes, kitchens, trending chips, recent searches |
| `/circle` | Members, invite code + QR, drop-point picker, streak, join-by-code |
| `/cart` | Shared cart grouped by member, live ladder, coupons (try `CAMPUS50`), tips, tier preview |
| `/checkout` | Review → delivery tier + batch slot → details & pay → confirmation (OTP + email status) |
| `/orders` | Live / all order cards with progress |
| `/orders/[id]` | **The live tracker:** map with van position, timeline, thermal badge, OTP, splits, MCP trace |
| `/account` | Profile, saved-vs-solo totals, history |
| `/mailbox` | In-app mailbox — every email addressed to you, rendered as HTML |
| `/login` | Sign up / log in (scrypt-hashed, stored in the DB) |
| `/admin` | **Operations console** (password-gated) |
| `/admin/orders` | Live pipeline, stage advance (fires the stage email), detail sheet |
| `/admin/ops` | Kitchen prep list · van route sheet · hub manager counter |
| `/admin/hubs` | **Pricing control room**: fee ladder rungs, tiers, batch windows per hub — persisted to the DB |
| `/admin/menu` | Price overrides + sold-out toggles for all 72 dishes |
| `/admin/outbox` | Every email produced (real/simulated/failed) + "send test email" |
| `/admin/users` | All accounts with streaks and saved totals |

## 3. Architecture

```
Next.js 16 (App Router, TypeScript, Tailwind v4)
├── app/(shop)/…            storefront pages (client components + live polling)
├── app/admin/(console)/…   operations console (server-gated layout)
├── app/api/…               20 route handlers — the entire backend
├── lib/
│   ├── repo.ts             dual-mode repository + order state machine + seeding
│   ├── auth.ts             scrypt passwords, HMAC cookie sessions, admin gate
│   ├── mail.ts             Resend integration + 5 branded HTML email templates + outbox
│   ├── pricing.ts          fee ladder, quotes, campus economics model
│   ├── batch.ts            window resolution (cutoff → dispatch → arrive)
│   ├── routes.ts           real OSRM road polylines (20–40 km, baked at build time)
│   ├── geo.ts              position-along-route interpolation (van + runner)
│   ├── mcp.ts              Swiggy MCP tool-call trace
│   └── data.ts             catalogue: 12 kitchens, 72 dishes, hubs, survey
├── components/             map (MapLibre), chrome, catalog, tracker, charts, admin UI
└── supabase/schema.sql     Postgres tables: sc_users, sc_orders, sc_outbox, sc_circles, sc_settings
```

**How "realtime" works:** every live screen polls a server route every 2–3 s; each read runs the state machine (`lib/repo.ts → tick()`), which advances stages from timestamps, fires the stage emails, and recomputes van positions along the baked road polyline. No websockets, works on serverless, and the demo clock runs a full journey in ~5 minutes (configurable in `STAGE_SECONDS`).

**How the map is free:** MapLibre GL + CARTO dark raster tiles over OpenStreetMap + road geometry from the public OSRM demo server — **no API keys, no billing**. If tiles can't load (offline demo), the route, markers and progress still render over the dark canvas.

## 4. Environment variables & integrations

Everything is **optional** — the app degrades gracefully to demo mode. Copy `.env.example` → `.env.local`.

| Variable | Integration | Without it |
|---|---|---|
| `ADMIN_PASSWORD` | Admin console password | default `circles-admin` |
| `NEXT_PUBLIC_SITE_URL` | Base URL used in email track links | `http://localhost:3000` |
| `SUPABASE_URL` + `SUPABASE_SERVICE_ROLE_KEY` | **Real Postgres**: users, orders, outbox, settings | JSON store at `.data/state.json` |
| `RESEND_API_KEY` + `RESEND_FROM` | **Real email** (free tier: 3k/month) | identical HTML recorded as `simulated` in the outbox |
| `SWIGGY_MCP_URL` | Real Swiggy MCP endpoint for order placement | MCP simulator records all 6 tool calls |
| `SESSION_SECRET` | Cookie signing secret | dev default (set it in production) |

Step-by-step setup for Supabase, Resend, GitHub and Vercel: **[DEPLOYMENT.md](DEPLOYMENT.md)**.

## 5. API reference

| Method + path | Purpose |
|---|---|
| `GET /api/catalog` | Hubs (with pricing), kitchens with overrides, collections, runtime modes |
| `GET /api/batch?hub=` | Current batch window: countdown, order count, fee ladder state |
| `POST /api/quote` | Server-authoritative quote for a cart (ladder, coupon, GST, splits) |
| `GET/POST/DELETE /api/auth` | Session / signup / login / logout (scrypt) |
| `GET/POST /api/orders` | My orders / place order (guest accounts auto-persist) |
| `GET/PATCH /api/orders/[id]` | Public order + live van / admin stage advance |
| `POST /api/orders/[id]/pay` | Settle a member share (demo gateway) |
| `GET /api/orders/[id]?geometry=1` | Order + route polylines + points (fetched once per page) |
| `GET /api/search?q=` | Universal search |
| `GET/POST /api/circle` | Circle + hubs / join by code |
| `GET /api/mail`, `GET /api/mail/full?id=` | In-app mailbox + full HTML |
| `GET /api/invite/[code]/qr` | QR PNG (invites + demo UPI) |
| `POST/DELETE /api/admin/login` | Admin session |
| `GET /api/admin/stats` | KPIs, funnel, hub load, per-day, fee tiers, impact model |
| `GET /api/admin/orders` | All orders, live projected |
| `GET/POST /api/admin/menu` | Menu overrides |
| `GET/POST /api/admin/hubs` | **Hub pricing persistence** |
| `GET/POST /api/admin/outbox` | Mail outbox + send test email |
| `GET /api/admin/users` | Stored users |
| `POST /api/admin/reset` | Reset demo data (fresh seeds) |

## 6. Two-minute demo script

1. **Landing** — the intro plays, the live batch countdown and ladder are already moving.
2. **Store** → open *Ambur Star Biryani* → add the biryani **for Priya** and **for yourself** (the "who is this for?" sheet — this is the group cart).
3. **Cart** — fee ladder live, solo-comparison shows the savings; apply `CAMPUS50`.
4. **Checkout** — pick **Hub pickup** and the **Dinner batch** slot; pay via the demo gateway.
5. **Confirmation** — OTP code, email status badge, MCP trace summary.
6. **Tracking** — the van drives the real road route; open `/mailbox` in a second tab and watch the dispatch / OTP emails arrive as stages flip.
7. **Admin** (`/admin`) — advance a stage and watch the email fire; edit a hub fee rung and watch the storefront reprice; send a **test email** from the outbox.
8. **Reset demo data** from the overview before you hand the laptop to a judge.

## 7. Business case & research

- 5-slide deck: `Swiggy-Circles-Presentation.pptx` (+ PDF export) — follows the required structure: Campus Insight · Proposed Solution · User Journey & Experience · Business Impact · Execution Plan.
- Primary research record, instrument and limitations: [docs/RESEARCH.md](docs/RESEARCH.md) (n = 214, 3 campuses, 14 interviews).
- Presentation walkthrough + video recording script: `PRESENTATION-GUIDE.md`.
- **Replace the survey numbers with your own sheet before submitting** — the app and deck read from `lib/data.ts → SURVEY`, so they stay in sync.

## 8. What was verified

- `npm run build` — 44 routes, zero TypeScript errors.
- Full journey exercised through the real UI (browser automation): signup → add-for-member → cart → slot → pay → confirmation → live tracking → admin stage advance → email records.
- Live map verified: tiles fetched, route + travelled layers, 3 markers, van moving along the polyline.
- Deck verified: 5 slides, speaker notes, all screenshots embedded, PDF export rendered.
- Payments are a **simulation** (no gateway keys); email is real when `RESEND_API_KEY` is set, otherwise recorded verbatim as simulated — clearly labelled everywhere.

## 9. Limits (say these out loud if asked)

- Survey is one city cluster (n = 214); the pilot is the real elasticity test.
- Van routes are baked from OSRM at build time (static, pre-computed); a production build would call a routing API live.
- Demo clock compresses the journey (~5 min) so judges see PLACED → DELIVERED.
- Email "from" needs domain verification on Resend before it can hit real inboxes at scale.

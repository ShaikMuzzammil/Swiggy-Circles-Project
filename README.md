# Swiggy Circles

**A personal cart inside a time-limited campus run — one direct payment, one rider, one OTP handover.**

Swiggy Circles is a working three-app product built for **Swiggy Food for Thought 2.0**. Campus food ordering today is thirty separate scooters converging on one hostel gate at 1 pm. Circles turns that into **one scheduled kitchen run**: students order from their own account inside a shared time window, one partner carries the sealed batch to a campus counter, and every student closes their own handover with a 4-digit OTP.

There is **no split bill, no shared payment, no member list and no floor directory**. One account owns one cart; one direct payment covers it; the batch only lowers the delivery fee.

> Independent student entry. Not affiliated with, endorsed by, or deployed for Swiggy. Payments, riders and the Swiggy MCP integration are simulated by default. Publish only as a private preview pending Swiggy's written approval.

---

## The three apps

| Surface | Route | Who uses it | What it does |
| --- | --- | --- | --- |
| **Customer app** | `/` | Students | Menu, timed runs, personal cart, direct checkout, receipt email, live map, chat, OTP, order history, favourites, account |
| **Partner app** | `/delivery` | Delivery partners | Separate phone + PIN sign-in, nearby open runs, atomic claim, GPS sharing, stage updates, per-order chat, OTP handover, earnings |
| **God-mode admin** | `/admin` | Campus ops | Password-gated control room: live orders, partner fleet, messages, outbox, customers, pricing rules, pause switch, CSV/JSON export |

The partner and admin surfaces render their own minimal chrome (app switcher only) instead of the customer storefront header.

---

## What actually works

| Area | Behaviour |
| --- | --- |
| **Accounts** | Sign up / sign in with salted **scrypt** hashes, HTTP-only session cookies, durable sessions, rate-limited auth, sign-out. Seeded demo student. |
| **Catalogue** | 12 kitchens, 72 dishes across 8 categories and collections, ranked search, per-dish caps, sold-out states, food photography, "book" cards with dish sheets. |
| **Timed runs** | Fastest run (~32 min) plus three scheduled 30-minute campus runs. Cart seals **15 min before dispatch**; after the cut-off an admin-tunable **late fee** (₹25 default) applies; after dispatch the run is closed and rejected server-side. |
| **Personal cart** | One cart per account, up to 12 dishes and 6 units of one dish. No member list, no shares, no payer rotation. |
| **Direct payment** | One UPI/card authorisation per order at checkout. Server re-prices every line, fee, GST and the late fee; the browser cannot invent a total. |
| **Live tracking** | Server-owned 8-stage machine (PLACED → BATCHING → COOKING → RIDER_ASSIGNED → PICKED_UP → EN_ROUTE → AT_DROP → DELIVERED), Leaflet map with a canvas fallback, rider GPS, event feed, ETA countdown. |
| **OTP handover** | A random 4-digit OTP per order, visible only to the owner and their claimed rider. Delivery completes **only** when the rider types it. Wrong OTP is rejected. |
| **Delivery app** | Open-run pool with one-tap claim; claiming a whole run atomically hides it from every other partner. GPS via `watchPosition` (or a manual "share my location" fallback). Per-order stage buttons and chat. |
| **Messages** | Per-order customer ↔ rider thread, scoped to the two parties (plus admin), delivered through the live SSE stream. |
| **Email** | Real Resend delivery when `RESEND_API_KEY` is set; otherwise every template renders in `/mailbox` and the admin outbox. Receipt, handover, paid, welcome and ops templates. |
| **Admin** | Every order with assign-partner, advance, cancel, resend, handover-mail; fleet status/earnings; all messages; test email + resend; create/reset/delete customers; open-runs pause; late-fee and per-item controls; announcement banner; CSV exports; JSON snapshot. |
| **Privacy** | Owner / claimed-partner / admin order views, private bearer token for guest tracking, aggregate-only public pulse. See [Privacy](#privacy-and-security). |
| **Persistence** | Postgres (`DATABASE_URL`) or an atomic JSON file. v3 group-cart orders migrate to the direct-payment model on first boot without deleting users. |
| **Resilience** | SSE with polling fallback, optimistic chat, map fallback, simulated email/MCP when keys are absent. |

---

## The rules, in one screen

1. **A run is a time window.** Cut-off → dispatch → arrival. Ids embed the dispatch epoch, so the server validates the window; a client timestamp is never trusted.
2. **Late is explicit.** A scheduled run between cut-off and dispatch is still joinable, with the late fee shown before payment and stored on the order. The express run is never late.
3. **One person, one cart, one payment.** No split, no shares, no dues. Batching reduces the delivery fee, nothing else.
4. **OTP closes the loop.** Only the assigned partner can complete the handover, and only with the 4 digits on the student's tracker.
5. **A run belongs to one partner.** Claims are atomic: the first partner wins; the run disappears from everyone else's pool.
6. **Admin can stop the world.** Pausing runs blocks new checkouts immediately, server-side.

---

## Quick start

```bash
npm ci
cp .env.example .env.local     # optional — everything runs without keys
npm run dev                    # http://localhost:3000
```

Production:

```bash
npm run build
npm run start                  # binds 0.0.0.0:3000
```

Node 20+. No database needed for a demo: the JSON store is created at `data/db.json`.

### Demo accounts

| Role | Credentials | Where |
| --- | --- | --- |
| Student | `arjun@campus.edu` / `circles123` | `/login` (or the demo button) |
| Partner | `9000041122` / `rider123` | `/delivery` |
| Partner 2/3 | `9000041123`, `9000041124` / `rider123` | `/delivery` |
| Admin | password `circles2026` | `/admin` |

The seed creates three live orders (one per partner-claimable state) and three delivered history orders for the demo student. Seeded handover OTPs are shown on the tracker and in admin.

> Change `ADMIN_PASSWORD` and `DELIVERY_PIN` before any real deployment. The defaults exist only so a fresh clone works.

---

## Environment

| Variable | Required | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | no | Postgres connection string. Unset → JSON store. |
| `PG_POOL_MAX` | no | Pool size per instance (default 5). |
| `SC_DB_DIR` | no | Override the JSON store directory (default `./data`). |
| `ADMIN_PASSWORD` | production | Staff console password. |
| `ADMIN_SESSION_SECRET` | recommended | HMAC key for the admin cookie (falls back to the password). |
| `DELIVERY_PIN` | production | Shared partner PIN (default `rider123`). |
| `RESEND_API_KEY` | no | Real transactional email. |
| `EMAIL_FROM` | with Resend | Verified sender, e.g. `Swiggy Circles <circles@yourdomain.in>`. |
| `EMAIL_REPLY_TO` | no | Reply-to address. |
| `APP_URL` | recommended | Public origin for links/QR. |
| `SWIGGY_MCP_URL` / `SWIGGY_MCP_ACCESS_TOKEN` | no | Live Swiggy MCP; otherwise deterministic simulator. |
| `OPENAI_API_KEY` / `OPENAI_BASE_URL` / `OPENAI_MODEL` | no | Optional phrasing for the copilot; numbers always come from tools. |

Full deployment walkthrough: **[docs/DEPLOY.md](docs/DEPLOY.md)**.

---

## API surface

| Route | Methods | Access |
| --- | --- | --- |
| `/api/auth` | POST, GET, DELETE | public (rate-limited) |
| `/api/orders` | GET, POST | owner / private token / signed-in checkout |
| `/api/orders/[id]` | GET, PATCH | owner, claimed partner, admin |
| `/api/runs` | GET | public (aggregate counts only) |
| `/api/stream` | GET (SSE) | public pulse, owner, partner, admin scopes |
| `/api/messages` | GET, POST | owner + claimed partner |
| `/api/delivery/auth` | POST, GET, DELETE | partner phone + PIN |
| `/api/delivery/accept` | POST | partner session, atomic claim |
| `/api/delivery/update` | POST | partner session: stage, location, OTP |
| `/api/mail` | GET | own receipts / admin |
| `/api/email` | GET, POST | own address / admin |
| `/api/admin/login` | POST, GET, DELETE | password gate |
| `/api/admin/overview` | GET | admin |
| `/api/admin/orders` | PATCH | admin actions |
| `/api/admin/settings` | PUT, POST | admin rules + snapshot |
| `/api/admin/users` | POST, PATCH, DELETE | admin |
| `/api/admin/mail` | GET, POST | admin outbox |
| `/api/admin/export` | GET | admin CSV/JSON |
| `/api/stats` | GET | aggregate platform stats |

All responses are `no-store`. Mutating routes are same-origin and rate-limited.

---

## Privacy and security

- **Order views are computed server-side** in `lib/privacy.ts`: `publicOrder` strips `accessToken`, email, payment reference, OTP and exact rider coordinates from anyone who is not the owner, the claimed partner or an admin.
- **A tracker needs proof**: the signed-in owner, the claimed partner, an admin session, or the private token returned once at order creation. A wrong token returns an empty list — never another student's order.
- **The public feed is aggregate**: active/ready counts, batches, riders, meals saved. No names, ids, emails, rooms or money.
- **Partner scoping**: a partner sees only their own claimed run in `/api/stream?scope=delivery`; the open pool is aggregate run metadata (slot, count, meals) until claimed.
- **Passwords** use scrypt with per-user salts; sessions are HTTP-only, SameSite=Lax, `Secure` in production, with durable server-side records.
- **Admin cookies** are HMAC-signed (`ADMIN_SESSION_SECRET`), HTTP-only, and expire in 12 hours.
- **Headers** (CSP, frame-ancestors, nosniff, referrer policy, permissions policy) are set in `next.config.mjs`.
- **No PII in the client bundle**: keys live only in server env.

---

## Project layout

```
app/
  page.tsx                 landing + live campus pulse
  store/                   menu, categories, filters
  checkout/                review → pay → confirmation (late fee, OTP)
  track/                   live map, chat, OTP, receipt
  account/                 orders, saved, payments, settings
  dashboard/               student home
  delivery/                partner app (claim, GPS, stages, chat)
  admin/                   god-mode console (password gate)
  docs/                    in-product guide
  api/                     auth, orders, runs, stream, messages, delivery, admin
components/                Shell, cart, quote, dish cards, maps, admin console
lib/                       domain: pricing, slots, orders, privacy, email, auth, db
  types.ts  pricing.ts  slots.ts  orders.ts  delivery.ts  seed.ts
  privacy.ts  limits.ts  email.ts  db.ts  pg.ts  auth.ts  admin.ts  mcp.ts
docs/DEPLOY.md             production deployment guide
tools/                     deck builder + verification scripts
```

---

## Scripts

```bash
npm run dev        # development
npm run build      # production build
npm run start      # production server
npx tsc --noEmit   # type check
```

---

## Verification performed

- `npx tsc --noEmit` — clean.
- `npm run build` — production build succeeds (all routes compiled).
- Live API smoke test on the production server: demo sign-in; order placement with server pricing; open-run claim; wrong OTP rejected; correct OTP marks delivery; customer/rider chat both directions; private token required for tracking; foreign token returns no orders; anonymous admin API returns 401; admin overview returns totals, fleet, messages and mail.
- Pages `/`, `/store`, `/checkout`, `/track`, `/delivery`, `/admin`, `/docs`, `/login` return 200.

Not verified: real Resend delivery (no key), a live Swiggy MCP session (no token), and a real Postgres instance (JSON store used locally). Browser visuals were checked through the local preview, not on a deployed host.

---

## Known limitations

- Payments are authorisation **simulations**; no PSP is wired. The interface is ready for a real UPI collect flow.
- Rider GPS in production requires the browser permission; the fallback is a manual coordinate capture.
- The JSON store is single-instance. Use Postgres (`DATABASE_URL`) for multi-instance/serverless deployments; the schema is created automatically.
- SSE on serverless platforms is time-limited; the client falls back to polling automatically.
- Email requires a verified Resend domain; the default `onboarding@resend.dev` only delivers to the account owner.

---

## Credits

Built by a student team for Swiggy Food for Thought 2.0. Campus: A.V.V. Chennai — Block C. Primary research, assumptions and sources are in the pitch deck and `docs/`.

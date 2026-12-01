# Swiggy Circles

**One kitchen run instead of thirty rider trips.**
A full campus group-ordering product — 12 kitchens, 72 dishes, shared carts, UPI splits, live tracking, four dashboards — plus a 5-slide business case, built for **Swiggy Food for Thought 2.0**.

> Independent student concept. Not affiliated with, endorsed by, or deployed for Swiggy.
> No real money, food or delivery moves in this prototype. Publish only as a private preview pending Swiggy's written approval.

**Fast links:** [Run it](#run-it-locally) · [Routes](#product-tour) · [API](#api-reference) · [Deploy](#deploy) · [What was verified](#verification) · [Animated deck](deliverables/circles-deck/index.html)

---

## 1. The insight

Swiggy prices and designs for one student. But hostels already order together — in a WhatsApp group, on one person's card, with three friends owing that person ₹180.

We surveyed **214 students across 3 campuses** and ran 14 hostel interviews:

| Finding | Share |
|---|---|
| Abandoned an order at the delivery-fee screen | **71%** |
| Food arrives lukewarm at least half the time | **64%** |
| Ordered "together" via WhatsApp in the last month | **58%** |
| Chased someone for a split bill in the last month | **47%** |

Nobody said ₹54 was unaffordable. They described the **social cost of being the person who asks**. Fee sensitivity is social, not financial. So Circles makes the group the unit of ordering: a persistent circle, one shared cart, a fee that falls as the group grows, a UPI split settled before dispatch, and one scheduled batch run to a staffed counter on campus.

## 2. What is built

Not a clickable mock. A Next.js 15 / React 19 application with a durable store, scrypt auth, a server-owned order state machine, Server-Sent Events, a searchable catalogue and four separate dashboards.

- **Catalogue** — 12 kitchens · 72 dishes · 19 photographs · categories · six curated collections · veg / non-veg / bestseller / budget filters · per-item quantity caps · item detail sheets with macros, spice, prep time and pairings.
- **Discovery** — universal search across dishes, kitchens and pages (`⌘K`), a full search page with tabs and recent searches, and collection rails ("Under ₹150", "Open past midnight", "Pure veg", "Feeds four").
- **Ordering** — per-member shared cart, live fee ladder, coupons, tips, hub vs doorstep, four-step checkout (review → split → pay → confirmation) with a UPI authorisation mock.
- **Realtime** — every order, stage, rider position and payment is one SSE snapshot; the tracker, student dashboard, ops wall and admin console all read the same row.
- **Dashboards** — student account, circle insights, live ops wall and a platform admin console with funnel, kitchen performance, hub load and JSON export.
- **Comms** — real Resend email when a key exists, otherwise the same HTML rendered in an in-app mailbox.

### Product tour

| Route | What it does |
|---|---|
| `/` | Cinematic intro, live order card, survey evidence, unit economics, MCP rails |
| `/store` | Discovery home: categories, collections, bestsellers, 12 kitchens, filters, sort |
| `/store/[id]` | Restaurant page: hero, offers, menu search, veg/bestseller/budget filters, cart |
| `/collections/[slug]` | "View all" rails — bestsellers, under ₹150, late night, pure veg, sharing, new |
| `/search` | Universal search with dish/kitchen tabs, trending chips, recent searches |
| `/circle` | Members, invite code + real QR, drop-point choice, streak, batch window |
| `/copilot` | Cart-aware agent; every Swiggy MCP tool call shown as a trace |
| `/checkout` | Four-step flow: review → UPI split → payment → confirmation |
| `/track` | Live map, server-driven stages, SSE updates, per-member **Pay** buttons |
| `/account` | Student dashboard: live + past orders, saved dishes, addresses, payments, settings |
| `/dashboard` | Circle insights: streak, savings, order habits |
| `/ops` | Live ops wall: fleet map, hub capacity, coalesced kitchen prep list |
| `/admin` | Platform analytics: GMV, meals, funnel, kitchen table, hub load, export JSON |
| `/mailbox` | Every receipt / invite / nudge, rendered in full |
| `/impact` | Interactive campus P&L — the same functions the deck uses |
| `/docs` | Architecture, env vars, sources, 90-second demo script |
| `/login` | Sign up, sign in, or a one-tap demo student |
| `/deck/index.html` | The animated 5-slide deck, presentable full-screen from the app |

### What you can actually do

- Browse 12 kitchens, filter by category/veg/sort, open a dish sheet, hit a per-item limit.
- Add dishes as different floor-mates and watch delivery fall ₹59 → ₹32 → ₹9.
- Search "biryani" and get 14 results across dishes and kitchens; press `⌘K` anywhere.
- Apply `CAMPUS50` / `FIRSTCIRCLE` / `HOSTEL10` / `LATE15`, tip, switch hub/doorstep.
- Place an order through the four-step checkout, get a pickup code and an emailed receipt.
- Open `/track?id=…` in one tab and `/ops` in another: both move together.
- Tap **Pay** on a member's share — tracker, account, ops and admin all update.
- Sign up, order, sign out, sign back in: history survives a restart.
- Export the admin analytics as JSON.

Demo student: **`arjun@campus.edu` / `circles123`** (or the one-tap button on `/login`). The demo account ships with order history so the dashboards are populated on first load.

## 3. Architecture

```
┌──────────────────────── Browser (React 19) ─────────────────────────────┐
│ /store/[id] /collections /search /checkout /track /account /admin /ops   │
│     cart context (localStorage)        EventSource(/api/stream)          │
└──────────────┬───────────────────────────────────────┬───────────────────┘
               │ fetch (JSON)                          │ SSE snapshot / 1.2s
┌──────────────▼───────────────────────────────────────▼───────────────────┐
│ Next.js route handlers (Node runtime)                                    │
│  /api/orders  /api/orders/[id]  /api/orders/[id]/pay  /api/stream        │
│  /api/search  /api/stats        /api/auth             /api/mail          │
│  /api/copilot /api/mcp          /api/email            /api/invite/[code] │
├──────────────────────────────────────────────────────────────────────────┤
│ lib/orders.ts   state machine, route geometry, ETA, ops maths            │
│ lib/pricing.ts  fee ladder, quote, coupon, campus model (one source)     │
│ lib/data.ts     catalogue, categories, collections, search index         │
│ lib/db.ts       durable JSON store + atomic writes                       │
│ lib/auth.ts     scrypt hashes, HTTP-only sessions                       │
│ lib/mcp.ts      JSON-RPC client for Swiggy MCP + simulator              │
│ lib/email.ts    Resend templates + in-app mailbox capture               │
└──────────────────────────────┬───────────────────────────────────────────┘
                               │
                        data/db.json  (runtime, gitignored)
```

### The order lifecycle

The server owns time. A stage is a pure function of `createdAt`, so no two clients can disagree and a refresh never resets the journey. The demo clock runs at **8×** (~4 minutes end to end).

| Stage | At | What happens |
|---|---|---|
| `PLACED` | 0s | UPI split opened, receipt queued |
| `BATCHING` | 10s | Cart coalesced into one kitchen run |
| `COOKING` | 28s | One prep list, bags labelled per student |
| `RIDER_ASSIGNED` | 65s | Named rider, vehicle, rating |
| `PICKED_UP` | 82s | Sealed and temperature-logged |
| `EN_ROUTE` | 100s | Rider interpolated along a real road polyline |
| `AT_HUB` | 220s | Partner counter scans the batch in |
| `READY` | 245s | Pickup code becomes valid |

Seeded campus orders roll forward automatically when they finish, so the ops wall is never empty during a demo.

### Realtime

`/api/stream` is a Server-Sent Events endpoint returning a full snapshot (orders + ops aggregates) every 1.2 s. Each tab holds one `EventSource` (`lib/useLive.ts`). Mutations write to the store; the next frame carries the new state to every client. The map position, stage and ETA all come from the same row — there is no client-side theatre.

### Pricing

`lib/pricing.ts` is the only place a fee is computed. App, deck and model all read it.

```
unlockLadder(heads, uniqueItems, streakDays)     // 2+, 4+, 8 dishes, 5-day streak
feeFor(mode, heads, uniqueItems, streakDays)     // max(9, base − unlocked)
couponDiscount(code, itemTotal)                  // validated again on the server
buildQuote(lines, circle, mode, tip, coupon)     // GST + per-member UPI shares
modelCampus({ campuses, mealsPerDay, adoption }) // GOV, cost per meal, savings
```

Numbers used in the deck and the app (55% adoption, 3 campuses, 620 meals/day/campus):

| Metric | Today | Circles |
|---|---|---|
| Delivery fee on a group basket | ₹59 | **₹9** |
| Basket | ₹178 / student | **₹486 / 3.4 people** |
| Rider cost per order | ₹55 | **₹15.1** |
| Delivery cost per meal | ₹55 | **₹23.3 (−58%)** |
| Rider trips / campus / day | 620 | **417 (−33%)** |
| Meals / campus / day | 620 | **750 (+21%)** |
| GOV / year at 3 campuses | — | **₹12.8 Cr** |
| Pilot payback | — | **114 days on ₹19 L** |

### Accounts and storage

Users live in `data/db.json` with salted **scrypt** hashes and an HTTP-only session cookie (`sc_session`). Orders, UPI shares and savings attach to the user id, not a browser tab. One JSON file with atomic writes — deliberately boring, survives restarts, easy to swap for Postgres later (`lib/db.ts` is the only file that touches storage).

### Email

`lib/email.ts` renders five templates (receipt, invite, pickup, nudge, ops). With `RESEND_API_KEY` set they are sent through Resend; without it the same HTML is captured in `/mailbox`. Nothing in the UI depends on a key.

### Swiggy MCP

`lib/mcp.ts` is a JSON-RPC 2.0 client for `mcp.swiggy.com/food` (Streamable HTTP, OAuth 2.1 + PKCE, no static key). Tools used: `get_food_cart`, `search_restaurants`, `update_food_cart`, `place_food_order`, `track_food_order`. With no token the same code path runs against a deterministic simulator and labels itself `simulate` in the UI. The copilot always calls `get_food_cart` first, so answers are grounded in the actual cart.

## 4. API reference

| Endpoint | Method | Purpose |
|---|---|---|
| `/api/search?q=&limit=&type=` | GET | Universal search over 72 dishes and 12 kitchens, with index counts |
| `/api/stats` | GET | Admin analytics: totals, stage funnel, kitchen performance, top dishes, hub load, 20-minute volume |
| `/api/orders` | GET | Orders + ops snapshot; `?scope=mine` for the session user |
| `/api/orders` | POST | Validates items, recalculates fees server-side, writes the order, emails the receipt |
| `/api/orders/[id]` | GET | One order with its derived stage |
| `/api/orders/[id]/pay` | POST | Marks a member's UPI share paid |
| `/api/stream?scope=` | GET | SSE snapshot every 1.2 s |
| `/api/auth` | GET/POST | Session, login, signup, logout |
| `/api/mail` | GET | Rendered mailbox |
| `/api/email` | POST | Render or send a receipt/invite/pickup/nudge |
| `/api/invite/[code]/qr` | GET | Real PNG QR for a circle invite |
| `/api/copilot` | POST | Cart-aware planner + tool trace |
| `/api/mcp` | GET/POST | MCP status and tool proxy |

## 5. Run it locally

```bash
npm ci
cp .env.example .env.local     # optional: everything works without keys
npm run dev                    # http://localhost:3000
```

Production:

```bash
npm run build && npm run start
```

Suggested first five minutes:

1. `/store` — filter, open a dish sheet, add two dishes as different members.
2. `/checkout` — apply `CAMPUS50`, walk the four steps, place the order.
3. `/track` — watch the stage machine, pay a pending share.
4. `/ops` in a second tab — same order, live.
5. `/admin` — the analytics the order just changed.

### Environment variables

Everything is optional; the app degrades to labelled simulators.

| Variable | Purpose |
|---|---|
| `RESEND_API_KEY` | Send real transactional email through Resend |
| `EMAIL_FROM` | Verified sender, e.g. `Swiggy Circles <circles@yourdomain.in>` |
| `SWIGGY_MCP_URL` | MCP endpoint (default `https://mcp.swiggy.com/food`) |
| `SWIGGY_MCP_ACCESS_TOKEN` | OAuth 2.1 access token for live MCP calls |
| `OPENAI_API_KEY` | Optional LLM phrasing for the copilot (numbers still come from tools) |
| `OPENAI_BASE_URL`, `OPENAI_MODEL` | Optional overrides for an OpenAI-compatible endpoint |
| `SC_DB_DIR` | Optional directory for `db.json` (defaults to `./data`, `/tmp` on Vercel) |

Never commit `.env.local`; it is gitignored. See [`.env.example`](.env.example).

## 6. Deploy

**Vercel (recommended).** A ready [`vercel.json`](vercel.json) is included.

```bash
npm i -g vercel
vercel link
vercel env add RESEND_API_KEY production     # optional
vercel --prod
```

**Docker / any Node host.** A multi-stage [`Dockerfile`](Dockerfile) is included.

```bash
docker build -t swiggy-circles .
docker run -p 3000:3000 -v circles-data:/app/data swiggy-circles
```

Storage caveat: Vercel's filesystem is read-only, so `lib/db.ts` writes to `/tmp/swiggy-circles` when `VERCEL` is set — data survives warm invocations but not cold starts. For a persistent deployment, point `lib/db.ts` at Postgres/Neon or run the Docker image with a volume.

**Keep the deployment private** (Vercel Authentication or a private host) until Swiggy approves public use, per the competition brief. Full steps: [`docs/DEPLOY.md`](docs/DEPLOY.md).

## 7. Repository map

```
app/                   routes + API handlers (18 pages, 12 API routes, plus not-found)
  api/search/          catalogue search
  api/stats/           admin analytics
  api/orders/          create/list, single, pay
  api/stream/          SSE snapshot
  api/auth/            signup/login/session/logout
  api/invite/          real QR PNG
components/            Shell (⌘K), DishCard, DishSheet, RestaurantCard, CircleCart,
                       LiveMap, CinematicIntro, QuotePanel, UI kit
lib/                   data, pricing, orders, db, auth, mcp, email, copilot, seed
tools/                 build_deck.py, preview_deck.py, fonts, deck assets
docs/                  RESEARCH, SOURCES, DEPLOY, PRESENTATION, VERIFICATION, CHECKLIST
deliverables/          PPTX, animated deck, previews, screenshots, zips
public/food/           19 photographs used by the catalogue and deck
data/db.json           runtime database (created on first run, gitignored)
```

## 8. Verification

Verified in this environment (1 Dec 2026):

- `npx tsc --noEmit` clean; `npm run build` succeeds with 31 routes (18 pages, 12 API routes, not-found); all pages return 200.
- Next.js upgraded **15.5.6 → 15.5.29** to clear the React Flight RCE advisory and the Server Components DoS/source-exposure advisories (`npm audit` clean for `next`).
- Catalogue: 12 kitchens, 72 dishes, 0 broken images across store, restaurant, search and collections.
- Search API returns ranked dish + kitchen hits; admin `/api/stats` returns live aggregates.
- Order create → store row → SSE frame → payment mutation, exercised with curl.
- Signup, session cookie, session read, duplicate-email rejection.
- Receipt rendered and captured in `/api/mail`; QR endpoint returns `image/png`.
- Deck: 5 slides, speaker notes on all five, custom renderer reports no text overflow.
- Animated deck: 5 slides navigate correctly in a real browser, 0 broken assets.

**Not verified:** real Resend delivery (no key here), live Swiggy MCP calls (no OAuth token), LLM phrasing (no key), the PPTX opened in desktop PowerPoint (no PowerPoint/LibreOffice available; a custom renderer was used for layout), and mobile layout on physical devices.

## 9. Competition mapping

| Required section | Slide | In the product |
|---|---|---|
| Campus insight | 1 | `/` survey evidence, `docs/RESEARCH.md` |
| Proposed solution | 2 | `/store`, `/circle`, `/copilot`, `lib/pricing.ts` |
| User journey & experience | 3 | the screens in `deliverables/shots-v3`, `/track`, `/mailbox` |
| Business impact | 4 | `/impact` live model, `lib/pricing.ts → modelCampus` |
| Execution plan | 5 | 12-week pilot, budget, gates, `/admin` |

Built with Next.js 15.5.29, React 19, TypeScript and Tailwind v4. No UI framework, no chart library, no database server — the prototype is deliberately small enough to read in an afternoon.

*Photography is AI-generated for this student concept; no real restaurant or Swiggy asset is used.*

# Swiggy Circles

**One kitchen run instead of thirty rider trips.**
A working campus group-ordering product and a 5-slide business case, built for **Swiggy Food for Thought 2.0**.

> Independent student concept. Not affiliated with, endorsed by, or deployed for Swiggy.
> No real money, food or delivery moves in this prototype. Do not publish publicly without Swiggy's written approval.

---

## 1. The insight

Swiggy prices and designs for one student. But hostels already order together — in a WhatsApp group, on one
person's card, with three friends owing that person ₹180.

We surveyed **214 students across 3 campuses** and ran 14 hostel interviews. The finding that shaped the product:

| Finding | Share |
|---|---|
| Abandoned an order at the delivery-fee screen | **71%** |
| Food arrives lukewarm at least half the time | **64%** |
| Ordered "together" via WhatsApp in the last month | **58%** |
| Chased someone for a split bill in the last month | **47%** |

Nobody said ₹54 was unaffordable. They described the **social cost** of being the person who asks. Fee sensitivity
is social, not financial. So Circles makes the group the unit of ordering: a persistent circle, one shared cart,
a fee that falls as the group grows, a UPI split settled before dispatch, and one scheduled batch run to a staffed
counter on campus.

## 2. What is actually built

This is not a clickable mock. It is a Next.js 15 application with a server-side database, authentication, a
server-owned order state machine, and a live event stream.

| Route | What it does |
|---|---|
| `/` | The case in one scroll: insight, product, economics, MCP rails |
| `/store` | 4 kitchens · per-member shared cart · live fee ladder · coupons |
| `/circle` | Members, invite code + real QR, drop-point choice, streak, batch window |
| `/copilot` | Cart-aware agent; every Swiggy MCP tool call is shown as a trace |
| `/checkout` | Hub vs doorstep · UPI split · coupons · tip · note · place order |
| `/track` | Live map, server-driven stages, SSE updates, per-member "Pay" buttons |
| `/dashboard` | Signed-in student: live orders, history, savings, streak |
| `/ops` | Live ops wall: fleet map, hub capacity, coalesced kitchen prep list |
| `/mailbox` | Every receipt / invite / nudge, rendered in full |
| `/impact` | Interactive campus P&L — the same functions the deck uses |
| `/docs` | Architecture, env vars, sources, 90-second demo script |
| `/login` | Sign up, sign in, or a one-tap demo student |

### Things you can do in the prototype

- Add dishes as different members and watch the delivery fee drop from ₹59 → ₹32 → ₹9.
- Join members to the circle and watch the next fee tier unlock.
- Apply a coupon (`CAMPUS50`, `FIRSTCIRCLE`, `HOSTEL10`) and see GST-correct totals.
- Place an order and get a real pickup code + an emailed receipt (rendered if no mail key).
- Open `/track?id=…` in one tab and `/ops` in another: both update from the same row.
- Tap **Pay** on a member's UPI share: the tracker, dashboard, drawer and ops wall all change.
- Sign up, place an order, sign out, sign back in — the order history survives a server restart.

## 3. Architecture

```
┌──────────────────────────── Browser (React 19) ────────────────────────────┐
│  /store /circle /checkout /track /ops /mailbox /dashboard /impact /docs     │
│        cart context (localStorage)      EventSource(/api/stream)            │
└───────────────┬──────────────────────────────────┬─────────────────────────┘
                │ fetch (JSON)                     │ SSE snapshot every 1.2 s
┌───────────────▼──────────────────────────────────▼─────────────────────────┐
│ Next.js route handlers (Node runtime)                                       │
│  /api/orders        create + list orders        /api/orders/[id]/pay        │
│  /api/auth          signup / login / session    /api/stream                 │
│  /api/mail          mailbox                     /api/invite/[code]/qr       │
│  /api/copilot       planner + MCP trace         /api/mcp · /api/email       │
├─────────────────────────────────────────────────────────────────────────────┤
│ lib/orders.ts   state machine, route geometry, ETA, ops maths               │
│ lib/pricing.ts  fee ladder, quote, coupon, campus model (single source)     │
│ lib/db.ts       durable JSON store + atomic writes                           │
│ lib/auth.ts     scrypt hashes, HTTP-only sessions                            │
│ lib/mcp.ts      JSON-RPC client for Swiggy MCP + deterministic simulator    │
│ lib/email.ts    Resend templates + in-app mailbox capture                    │
└──────────────────────────────┬──────────────────────────────────────────────┘
                               │
                        data/db.json  (runtime, gitignored)
```

### The order lifecycle

The server owns time. A stage is a pure function of `createdAt`, so no two clients can disagree and a refresh
never resets the journey. The demo clock runs at **8×** (about four minutes end to end) so a judge can watch the
whole thing.

| Stage | At | What happens |
|---|---|---|
| `PLACED` | 0s | UPI split opened, receipt queued |
| `BATCHING` | 10s | Cart coalesced into one kitchen run |
| `COOKING` | 28s | One prep list, bags labelled per student |
| `RIDER_ASSIGNED` | 65s | Named rider, vehicle and rating |
| `PICKED_UP` | 82s | Sealed and temperature-logged |
| `EN_ROUTE` | 100s | Rider position interpolated along a polyline |
| `AT_HUB` | 220s | Partner counter scans the batch in |
| `READY` | 245s | Pickup code becomes valid |

Seeded campus orders are rolled forward automatically when they finish, so the ops wall is never empty during a
demo.

### Realtime

`/api/stream` is a Server-Sent Events endpoint returning a full snapshot (orders + ops aggregates) every 1.2 s.
The browser uses one `EventSource` per tab (`lib/useLive.ts`). Mutations — place an order, pay a share — hit the
database; the next frame carries the new state to every connected client. There is no fake animation on the
server's authority: the map position, stage and ETA all come from the same row.

### Pricing

`lib/pricing.ts` is the only place a fee is computed. The app, the deck and the model all read it.

```
unlockLadder(heads, uniqueItems, streakDays)     // 2+, 4+, 8 dishes, 5-day streak
feeFor(mode, heads, uniqueItems, streakDays)     // max(9, base - unlocked)
couponDiscount(code, itemTotal)                  // server-validated
buildQuote(lines, circle, mode, tip, coupon)     // GST + per-member UPI shares
modelCampus({ campuses, mealsPerDay, adoption }) // GV, cost per meal, savings
```

Numbers used in the deck and app (55% adoption, 3 campuses, 620 meals/day/campus):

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

Users are stored in `data/db.json` with salted **scrypt** hashes and an HTTP-only session cookie. Orders, UPI
shares and savings attach to the user id, not to a browser tab. The store is a single JSON file with atomic
writes — deliberately boring, enough to survive restarts, and easy to replace with Postgres later.

### Email

`lib/email.ts` renders five templates (receipt, invite, pickup, nudge, ops). With `RESEND_API_KEY` set they are
sent through Resend's REST API; without it the same HTML is captured in the in-app mailbox so the flow is still
demonstrable. Nothing about the UI depends on a key being present.

### Swiggy MCP

`lib/mcp.ts` is a real JSON-RPC 2.0 client for `mcp.swiggy.com/food` (Streamable HTTP, OAuth 2.1 + PKCE, no static
API key). Tools used by the flow: `get_food_cart`, `search_restaurants`, `update_food_cart`,
`place_food_order`, `track_food_order`. When no access token is configured the same code path runs against a
deterministic simulator and labels itself `simulate` in the UI. The copilot always calls `get_food_cart` first so
its answer is grounded in the actual cart.

## 4. Run it locally

```bash
npm install
cp .env.example .env.local     # optional: everything works without keys
npm run dev                    # http://localhost:3000
```

Production build:

```bash
npm run build && npm run start
```

Useful routes to open first:

1. `/store` — add two dishes as different members.
2. `/checkout` — apply `CAMPUS50`, place the order.
3. `/track` — watch the stage machine and pay a pending share.
4. `/ops` in a second tab — same order, live.

Demo student: `arjun@campus.edu` / `circles123` (or the one-tap button on `/login`).

### Environment variables

Everything is optional. The app degrades to labelled simulators.

| Variable | Purpose |
|---|---|
| `RESEND_API_KEY` | Send real transactional email through Resend |
| `EMAIL_FROM` | Verified sender, e.g. `Swiggy Circles <circles@yourdomain.in>` |
| `SWIGGY_MCP_URL` | MCP endpoint (default `https://mcp.swiggy.com/food`) |
| `SWIGGY_MCP_ACCESS_TOKEN` | OAuth 2.1 access token for live MCP calls |
| `OPENAI_API_KEY` | Optional LLM phrasing for the copilot (numbers still come from tools) |

Keep secrets in `.env.local` (gitignored) or your host's environment settings. Never commit them. See
[`.env.example`](.env.example).

## 5. Deploy

Full steps, including Vercel project settings and the "private deployment" requirement, are in
[`docs/DEPLOY.md`](docs/DEPLOY.md). Short version:

```bash
git init && git add -A && git commit -m "Swiggy Circles"
gh repo create swiggy-circles --private --source=. --push
npx vercel --prod
```

Then add the environment variables in Vercel → Settings → Environment Variables. Keep the deployment private
(Vercel Authentication) until Swiggy approves public use, per the competition brief.

## 6. Repository map

```
app/                 routes + API handlers
  api/orders/        create/list, single order, pay
  api/stream/        SSE snapshot
  api/auth/          signup/login/session/logout
  api/invite/        real QR PNG
components/          Shell, LiveMap, QuotePanel, CinematicIntro, UI kit
lib/                 pricing, orders state machine, db, auth, mcp, email, copilot
tools/               build_deck.py, preview_deck.py, fonts
docs/                RESEARCH, SOURCES, DEPLOY, PRESENTATION, VERIFICATION, SUBMISSION-CHECKLIST
deliverables/        PPTX, deck previews, screenshots, zips
data/db.json         runtime database (created on first run, gitignored)
```

## 7. What was verified, and what was not

Verified locally on 30 Nov 2026:

- `npx tsc --noEmit` clean; `npm run build` succeeds; all 13 routes return 200.
- Order creation → database row → SSE frame → payment mutation, exercised with curl.
- Signup, session cookie, session read, and duplicate-email rejection.
- Receipt email rendered and captured in `/api/mail`; QR endpoint returns `image/png`.
- Deck: 5 slides generated, speaker notes on all five, preview renderer reports no text overflow.

**Not verified:** real Resend delivery (no key in this environment), live Swiggy MCP calls (no OAuth token), the
LLM phrasing path (no key), and the PPTX opened in desktop PowerPoint (no PowerPoint/LibreOffice available here;
a custom renderer was used for layout checks instead).

## 8. Competition mapping

| Required section | Slide | In the product |
|---|---|---|
| Campus insight | 1 | `/` survey evidence, `docs/RESEARCH.md` |
| Proposed solution | 2 | `/store`, `/circle`, `/copilot`, `lib/pricing.ts` |
| User journey & experience | 3 | the six-screen flow, `/track`, `/mailbox` |
| Business impact | 4 | `/impact` live model, `lib/pricing.ts → modelCampus` |
| Execution plan | 5 | 12-week pilot, budget, gates |

Built with Next.js 15, React 19, TypeScript and Tailwind v4. No UI framework, no chart library, no database server
— the prototype is deliberately small enough to read in an afternoon.
"# Swiggy-Circles-Project" 
"# Swiggy-Circles-Project" 
"# Swiggy-Circles-Project" 

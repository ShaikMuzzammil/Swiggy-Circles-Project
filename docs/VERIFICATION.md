# Verification log

What was actually run, on what, and what it does **not** prove.

**Environment:** Linux cloud worktree · Node 24 · Next.js 15.5.29 · React 19.1.1
**Date:** 1 December 2026
**Commit state:** working tree with the v3 rebuild

---

## 1. Build and static checks

| Check | Command | Result |
|---|---|---|
| TypeScript | `npx tsc --noEmit` | **pass** (exit 0) |
| Production build | `npm run build` | **pass** — 31 routes (18 pages, 12 API routes, plus not-found) |
| Dependency audit | `npm audit` | **0 vulnerabilities** |
| Next.js version | `next@15.5.29` | patched (was 15.5.6) |
| postcss | override `8.5.34` | fixes GHSA-qx2v-qp2m-jg93 and related advisories |

Security notes: Next 15.5.6 carried the React Flight RCE (GHSA-9qr9-h5gf-34mp, CVSS 10) plus Server Components
DoS/source-exposure advisories. Upgrading to 15.5.29 clears them. Next pins `postcss@8.4.31`, which carries the
`</style>` XSS and sourceMappingURL file-read advisories; an npm `overrides` entry pins `postcss@8.5.34`.

## 2. Route smoke test

All returned HTTP 200 from the production server:

```
/            /store        /store/r1     /collections/bestsellers
/search      /checkout     /track        /account
/dashboard   /ops          /admin        /impact
/docs        /mailbox      /login        /api/search?q=momos
/api/stats   /api/orders   /api/stream   /deck/index.html
```

## 3. Catalogue and discovery

- 12 kitchens, 72 dishes, 19 photographs in `public/food`.
- Zero broken images across `/store`, `/store/r1`, `/search`, `/collections/*` (checked in a real browser by
  enumerating `document.images` and testing `naturalWidth`).
- Search: `biryani` returns 14 ranked results (12 dishes, 2 kitchens); `momos` returns dish + kitchen hits.
- Filters: category chips, pure-veg toggle, sort by rating/ETA/cost, in-menu search, bestseller/veg/budget tabs.
- Quantity caps: cart clamps to each dish's `maxQty`; `/api/orders` clamps again to 20.

## 4. End-to-end flow (curl + browser)

| Step | How | Result |
|---|---|---|
| Create order | `POST /api/orders` with 3 lines | 200, order id + code, server-calculated total |
| SSE frame | `GET /api/stream` | snapshot includes the new order and ops totals |
| Payment | `POST /api/orders/[id]/pay` | member share marked `paid`, `settled` increases |
| Auth | login as demo student | 200, `sc_session` cookie set |
| Session | `GET /api/auth` | returns the user |
| Duplicate signup | same email twice | 400 with a clear error |
| Receipt | `/api/mail` | HTML receipt present; `simulated: true` without a key |
| QR invite | `/api/invite/BLCK-C3/qr` | `image/png` |
| Analytics | `/api/stats` | totals, stage funnel, kitchen table, buckets |

## 5. Deck

- `python3 tools/build_deck.py` → 5 slides.
- `python3 tools/preview_deck.py` → **no overflow detected**, all five PNGs rendered.
- Speaker notes present on all five slides (134 / 138 / 133 / 131 / 138 words).
- Photos and screenshots embedded; rupee glyph moved to sans where the serif face lacked it.
- Animated deck (`deliverables/circles-deck/index.html`): 5 slides, arrow/space/Home/End navigation, autoplay,
  counters, 0 broken assets, verified in a real browser.

## 6. Dashboards

- `/account` signed in as `arjun@campus.edu`: live orders, three seeded past orders, saved dishes, addresses,
  payments, notification settings.
- `/ops`: fleet map, hub load, coalesced prep list, live SSE updates.
- `/admin`: KPI row, 20-minute volume series, stage funnel, kitchen performance, top dishes, hub load, live feed,
  JSON export. Values move when a new order is placed.
- `/dashboard`: circle streak, savings, order habits.

## 7. Not verified (limits you should know)

- **Real Resend delivery** — no API key in this environment; the same HTML is captured in `/mailbox`.
- **Live Swiggy MCP** — no OAuth token; the client runs its deterministic simulator and labels itself `simulate`.
- **LLM phrasing** — no `OPENAI_API_KEY`; the copilot falls back to rules-based answers with the same numbers.
- **PowerPoint rendering** — no PowerPoint or LibreOffice here. The deck is validated with a custom Pillow
  renderer that mirrors geometry, fills and text metrics; open it once in PowerPoint before submitting.
- **Mobile on physical devices** — responsive CSS was written and checked at desktop widths only.
- **Deployment** — no Vercel token or Git remote in this environment; `vercel.json` and the Dockerfile are
  provided and reviewed but not deployed here.
- **Load/performance** — no concurrency testing; the JSON store is single-process by design.

## 8. Reproduce

```bash
npm ci
npm run typecheck
npm run build
npm run start            # :3000
curl -s localhost:3000/api/stats | head -c 400
python3 tools/build_deck.py && python3 tools/preview_deck.py
```

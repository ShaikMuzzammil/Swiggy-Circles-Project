# Verification record

What was actually checked on this build, and what was not. Written so nobody claims more than was measured.
Date: 30 November 2026.

## Passed

| Check | Command / method | Result |
|---|---|---|
| TypeScript (strict, no emit) | `npx tsc --noEmit` | clean |
| Production build | `npm run build` | compiled; 13 pages + 9 API route groups |
| Every page serves | `curl` on `/ /store /circle /checkout /track /track?id=… /ops /dashboard /mailbox /login /impact /docs /copilot` | all `200` |
| Order creation | `POST /api/orders` with a 2-member cart, coupon and tip | row created, totals + UPI shares computed server-side |
| Order read | `GET /api/orders` (seeds 3 campus orders) | 3 active + 1 ready, stages derived from server time |
| Payment mutation | `POST /api/orders/:id/pay` | member marked `paid`, `collected` updated |
| Realtime stream | `curl -N /api/stream` | first SSE frame contains orders + ops aggregates |
| Accounts | signup → session cookie → `GET /api/auth` | user returned; duplicate email rejected |
| Email render + capture | place an order, `GET /api/mail` | receipt HTML stored, subject and pickup code present |
| Invite QR | `GET /api/invite/BLCK-C3/qr` | `200 image/png` (2744 bytes) |
| Deck generation | `python3 tools/build_deck.py` | 5 slides, notes on all five (117–130 words each) |
| Deck layout | `python3 tools/preview_deck.py` | 5 renders, **no overflow detected** |
| Visual check | Chromium at 1440×1000 via Playwright | landing, store, ops, track inspected; collisions found and fixed (overlapping hero chips, cropped map, dead seed orders) |

## Fixed during this pass

1. **Hero stat chips overlapped the live order card** — removed; the map and rider are all in the panel.
2. **Map cropped the campus** — switched from `xMidYMid slice` to `meet`, removed the rider bar that covered the
   hub marker.
3. **Seeded orders aged out**, leaving the ops wall at 0 live after ~4 minutes. Seeded batches now roll forward
   automatically.
4. **Copy drift** — the landing page claimed 68% lower cost, 38-day payback and 855 meals. The model says 58%,
   114 days and 750 meals. Copy corrected to the model; the deck uses the same figures.
5. **Deck glyph reliability** — rupee/arrow/≥ characters replaced or moved to a sans face so the file does not
   depend on a specific font's symbol coverage.

## Not verified (state this honestly)

- **Real email delivery.** No `RESEND_API_KEY` here, so sends report `simulated: true` and land in `/mailbox`.
  The Resend request path is implemented and type-checked; no message reached a real inbox.
- **Live Swiggy MCP.** No OAuth access token, so all calls ran the deterministic simulator. The JSON-RPC client is
  real code but has not been exercised against `mcp.swiggy.com`.
- **LLM phrasing.** No `OPENAI_API_KEY`; the rule-based planner answered every time.
- **The PPTX in desktop PowerPoint / Google Slides.** No PowerPoint or LibreOffice in this environment. Layout was
  checked with a custom geometry renderer and an overflow report, and the five preview PNGs were inspected. Open the
  file once in your presenter's software before submitting.
- **Cross-browser.** One Chromium build only.
- **Phone widths.** Layout is responsive by construction but was not screenshotted below 936 px.
- **Vercel hosting.** No Vercel token in this environment, so the deployment itself is untested. On Vercel the JSON
  database is written to `/tmp` and is best-effort; use a hosted database for anything longer than a demo.

## Reproduce the checks

```bash
npm install
npx tsc --noEmit
npm run build
npm run start &                 # port 3000
curl -s localhost:3000/api/orders | head -c 400
curl -sN localhost:3000/api/stream | head -c 200
python3 tools/build_deck.py && python3 tools/preview_deck.py
```

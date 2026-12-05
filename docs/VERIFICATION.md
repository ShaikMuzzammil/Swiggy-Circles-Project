# Verification — current build

Date: 3 December 2026 · Next.js 15.5.29 · Node 22 · JSON store (fresh)

## Commands

| Command | Result |
| --- | --- |
| `npx tsc --noEmit` | exit 0 |
| `npm run build` | compiled, all routes |
| `npm run start` | listening on `0.0.0.0:3000` |
| `python3 tools/build_deck.py` | 5 slides |
| `python3 tools/preview_deck.py` | no overflow detected |
| `unzip -tq` on both zips | no errors |

## Pages

All returned HTTP 200 against the production server: `/`, `/store`, `/checkout`, `/track`, `/delivery`, `/admin`, `/docs`, `/login`.

## API checks (live server, fresh store)

| Scenario | Expected | Observed |
| --- | --- | --- |
| Anonymous order list | no orders | `orders: []` |
| Public SSE scope | counts only, no rows | `orders: []` + aggregate pulse |
| Demo student sign-in | 200 + cookie | 200, `u_demo_arjun` |
| Place order (signed in) | 200, server-priced total, token | 200, `CIR-…`, OTP, ₹547.05 |
| Order rate limit / open-run caps | enforced | present in `app/api/orders` |
| `GET /api/runs` | aggregate counts | 4 runs, no names or money |
| Express run late fee | 0 | `lateFee: 0` |
| Partner sign-in | 200 + cookie | Karthik, `available` |
| Partner delivery snapshot | only claimed run | seeded run present |
| Claim run `now` | atomic, whole run | `{ok:true, claimed:3}` |
| Rider stage update | 200 | `EN_ROUTE` |
| Wrong OTP | rejected | 400 with readable error |
| Correct OTP | delivered | 200, `deliveredAt` set |
| Customer message | 200 | persisted |
| Rider reply | 200 | persisted |
| Owner tracker with token | own order | 200 |
| Foreign token | no data | 200 with `orders: []` |
| Anonymous admin overview | 401 | 401 |
| Admin login + overview | 200 | totals, fleet, messages, mail |
| Runs after delivery | count excludes delivered | `orders: 2`, `meals: 4` |

## Behaviour verified beyond the API

- Server re-prices the basket; totals and late fee are stored on the order.
- OTP is generated per order and never included in the public feed.
- Claimed runs are removed from other partners' pools (`partnerId` is part of the claim check).
- Admin overview reports partner status, active orders, GMV, paid, late fees, mail and messages.
- `/ops` redirects to the password-gated `/admin`.

## Not verified

- Real Resend delivery (no key). The outbox stores rendered previews and labels them **simulated**.
- Live Swiggy MCP calls and OAuth (no token).
- Real UPI settlement; the payment step is an authorisation simulation.
- Real Postgres in this environment (the JSON store was used). `lib/pg.ts` creates the schema idempotently.
- PowerPoint/LibreOffice rendering: the deck was rendered with the project previewer and reviewed; it was not opened in PowerPoint here.
- Physical iOS/Android devices; GPS permission prompts were not exercised on hardware.

## Notes

- The fresh JSON store seeds the demo student, three live orders and three delivered history orders.
- v3 group-cart orders are normalised on boot; no user rows are deleted by the migration.
- The local `data/` directory is gitignored and excluded from the submission archives.

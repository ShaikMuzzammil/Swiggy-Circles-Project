# Verification — current build

Date: 6 December 2026 · Next.js 15.5.29 · Node 24 · SQLite (real)

## Commands

| Command | Result |
| --- | --- |
| `npx tsc --noEmit` | exit 0 |
| `npm run build` | compiled, all routes |
| `npm run start` | listening on `0.0.0.0:3000` |
| `unzip -tq` on both zips | no errors |

## Pages (production server)

`/` `/store` `/checkout` `/track` `/delivery` `/admin` `/setup` `/docs` `/login` `/copilot` → **200**

## Database

`/api/health` reported:

```json
"database": {
  "backend": "sqlite",
  "file": ".../data/circles.sqlite",
  "persistent": true,
  "tables": [
    {"name":"users","rows":2},{"name":"sessions","rows":3},{"name":"orders","rows":8},
    {"name":"partners","rows":3},{"name":"partner_sessions","rows":2},
    {"name":"messages","rows":2},{"name":"mail","rows":6},{"name":"audit","rows":3}
  ],
  "writeMs": 1
}
```

The v4 `data/db.json` (2 users, 8 orders) migrated automatically on first boot; the audit table recorded
`system · migrate`.

## End-to-end API checks (live server)

| Scenario | Expected | Observed |
| --- | --- | --- |
| `POST /api/auth` demo | 200 + session cookie | 200, `u_demo_arjun` |
| `GET /api/auth` with cookie | same user after reload | 200, same user |
| Place order (signed in) | 200, server-priced, OTP | 200, `CIR-MXC2612S-8JK`, OTP 8380 |
| Email without keys | truthful failure, order still saved | `Email is not configured…` |
| Partner sign-in | 200 + partner cookie | Karthik S., Chromepet |
| Claim run `now` | atomic whole run | `{ok:true, claimed:3}` |
| GPS ping | stored + distance/ETA | `distanceKm: 1.5, etaMins: 6` |
| Notify student | attempt + audit | recorded, email error returned |
| Stage `EN_ROUTE` | 200 | 200 |
| Wrong OTP | rejected | 400 "Wrong OTP…" |
| Correct OTP | delivered | 200, `deliveredAt` set |
| Customer reads own order | delivered + rider name + 1.5 km | `DELIVERED · Karthik S. · 1.5 km` |
| SSE `scope=mine` | own orders | frame received |
| SSE foreign token | empty | `orders: []` |
| Admin login | 200 + cookie | 200 |
| Admin overview | tables, audit, stage counts | 8 tables, 3 audit rows, 5 stages |
| AI without key | 503 with instruction | 503, `configured:false` |
| Anonymous `/api/admin/overview` | 401 | 401 |

## Interconnection verified

- Partner OTP verification flips the customer order to `DELIVERED` on the same database read.
- Claiming writes the rider's name, vehicle and phone onto every order in the run, which the customer
  tracker and the `assigned` email use.
- Admin audit receives `sign-in`, `order`, `claim-run`, `stage`, `otp-verified`, `otp-failed` rows.
- Admin stage counts match the Orders tab categories.

## Not verified (needs credentials/hardware)

- A real Gmail send and a real Gemini answer: both require `EMAIL_USER`/`EMAIL_PASS` and
  `GEMINI_API_KEY`, which are not present in this build environment. The missing-key path was verified
  end to end (clear error, 503 for AI, every screen flags it).
- Real UPI settlement, live Swiggy MCP/OAuth.
- Physical GPS permission prompts on iOS/Android; the browser fallback was exercised.
- PowerPoint rendering: the deck was generated with python-pptx and reviewed via the project previewer.

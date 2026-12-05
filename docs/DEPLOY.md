# Deploying Swiggy Circles

This guide takes a clean clone to a working three-app deployment: **customer app**, **partner app** and **password-gated admin console**. Allow about 45 minutes the first time.

> ⚠️ **Approval first.** This is an independent student entry for Swiggy Food for Thought 2.0. Do not publish it publicly, use Swiggy trademarks in ads, or connect a live Swiggy merchant account without Swiggy's written approval. A private/unguessable preview is the intended deployment.

---

## 0. What you are deploying

| Component | Runtime | Notes |
| --- | --- | --- |
| Next.js 15 app (App Router, React 19) | Node 20+ | Server routes, SSE, auth, admin APIs |
| Database | Postgres **or** JSON file | Postgres strongly recommended for production |
| Email | Resend (optional) | Without a key, templates render in the app only |
| Maps | Leaflet (CDN tiles) | Canvas fallback if tiles are blocked |
| Swiggy MCP | Optional | Deterministic simulator when no token is set |

There is **no separate backend service** and no build step for the three apps: routes `/`, `/delivery` and `/admin` are part of one Next.js deployment.

---

## 1. Prerequisites

- Node.js 20 or 22 (`node -v`)
- npm 10+
- A Postgres database (Neon, Supabase, Railway, RDS or self-hosted) — recommended
- A Resend account and a verified sending domain — optional but needed for real email
- A host: Vercel (easiest), Docker on any VM, Render/Railway/Fly, or a bare Node server

---

## 2. Local production test (do this first)

```bash
npm ci
cp .env.example .env.local        # optional
npm run build
npm run start                     # http://localhost:3000
```

Walk this checklist before touching a host:

- [ ] `/store` loads, filters work, a dish opens in the sheet.
- [ ] Sign in with `arjun@campus.edu` / `circles123` (or the demo button).
- [ ] Checkout shows the run, the late fee (if the window is late) and one total. Place the order.
- [ ] `/track` shows the map, stage timeline, chat and 4-digit OTP.
- [ ] `/delivery` → sign in `9000041122` / `rider123`; claim the run; upload/share location; set `EN_ROUTE`; type the OTP.
- [ ] `/admin` → password → order moves to delivered; fleet status updates; outbox has the receipt.
- [ ] Signed-out `GET /api/admin/overview` returns 401; another account cannot read the order.

If any step fails, fix it locally before deploying.

---

## 3. Create the database (Postgres)

Any managed Postgres works. For Neon:

1. Create a project and a database (e.g. `circles`).
2. Copy the **pooled** connection string (host contains `-pooler`).
3. Keep `sslmode=require` in the URL.

The app creates its schema on first boot (`lib/pg.ts` runs idempotent `CREATE TABLE IF NOT EXISTS` and seeds settings). No migration command is required.

```env
DATABASE_URL=postgresql://user:pass@host/circles?sslmode=require
PG_POOL_MAX=5
```

If `DATABASE_URL` is omitted, the app writes `data/db.json`. That is fine for a single long-lived container with a mounted volume, but **not** for serverless: each cold start gets a fresh `/tmp` filesystem.

---

## 4. Configure environment variables

| Variable | Required | Example / notes |
| --- | --- | --- |
| `DATABASE_URL` | production | Postgres URL. Unset → JSON store. |
| `PG_POOL_MAX` | no | `5` per instance; lower for serverless poolers. |
| `ADMIN_PASSWORD` | **yes** | Long random string. Never ship the `circles2026` default. |
| `ADMIN_SESSION_SECRET` | **yes** | 32+ random bytes, e.g. `openssl rand -hex 32`. |
| `DELIVERY_PIN` | **yes** | Shared rider PIN. Change from `rider123`. |
| `APP_URL` | recommended | `https://circles.example.com` (no trailing slash). |
| `RESEND_API_KEY` | optional | `re_...` from Resend → API Keys. |
| `EMAIL_FROM` | with Resend | `Swiggy Circles <circles@yourdomain.in>` — domain must be verified. |
| `EMAIL_REPLY_TO` | optional | Support inbox. |
| `SWIGGY_MCP_URL` | optional | Default `https://mcp.swiggy.com/food`. |
| `SWIGGY_MCP_ACCESS_TOKEN` | optional | Without it, the MCP simulator is used. |
| `OPENAI_API_KEY` | optional | Only affects copilot wording; numbers stay deterministic. |
| `OPENAI_BASE_URL`, `OPENAI_MODEL` | optional | Defaults: OpenAI, `gpt-4o-mini`. |
| `SC_DB_DIR` | optional | JSON store directory when no Postgres. |

### Generate secrets

```bash
openssl rand -hex 32   # ADMIN_SESSION_SECRET
openssl rand -base64 24 # ADMIN_PASSWORD
openssl rand -hex 16   # DELIVERY_PIN (or keep it short and numeric for riders)
```

Store them in the host's secret manager. Never commit `.env*` (already gitignored).

---

## 5. Deploy on Vercel (recommended)

1. Push the repository to GitHub/GitLab.
2. **Vercel → Add New → Project → Import** the repo.
3. Framework preset: **Next.js**. Build `npm run build`, install `npm ci`. Node 20+.
4. Add every variable from §4 → **Environment Variables** (Production + Preview).
5. Deploy.
6. Open the deployment URL and sign in to `/admin` with `ADMIN_PASSWORD`.

### Vercel notes

- **Use Postgres.** The JSON store on Vercel lands in `/tmp` and disappears on cold starts.
- SSE works but serverless functions have a maximum duration; the client falls back to polling every 4 s automatically.
- Set `APP_URL` to the production domain after the first deploy, then redeploy so QR/invite links use it.
- Add the domain under **Settings → Domains** before sharing the link.

`vercel.json` already sets the Node runtime for the API routes.

---

## 6. Deploy with Docker (VM, Render, Railway, Fly)

```bash
docker build -t swiggy-circles .
docker run -d --name circles \
  -p 3000:3000 \
  -e DATABASE_URL="postgresql://..." \
  -e ADMIN_PASSWORD="..." \
  -e ADMIN_SESSION_SECRET="..." \
  -e DELIVERY_PIN="..." \
  -e APP_URL="https://circles.example.com" \
  -e RESEND_API_KEY="re_..." \
  -e EMAIL_FROM="Swiggy Circles <circles@yourdomain.in>" \
  --restart unless-stopped \
  swiggy-circles
```

Without Postgres, mount a volume and point the store at it:

```bash
docker run -d -p 3000:3000 \
  -v circles-data:/app/data \
  -e SC_DB_DIR=/app/data \
  ... swiggy-circles
```

Put Nginx/Caddy in front for TLS. The container listens on `0.0.0.0:3000`. Health check: `GET /api/stats` returns JSON with `ok: true`.

Render/Railway/Fly: use the Dockerfile, set the same env vars, attach a Postgres add-on, and set the health check to `/api/stats`.

---

## 7. Transactional email (Resend)

1. Create a Resend account → **Domains → Add Domain**.
2. Add the SPF and DKIM DNS records Resend shows; wait for **Verified**.
3. Create an API key with **Sending access**.
4. Set `RESEND_API_KEY` and `EMAIL_FROM` (must be on the verified domain).
5. Redeploy.

Templates sent by the app:

| Kind | Trigger |
| --- | --- |
| `welcome` | Sign-up |
| `receipt` | Order placed, with items, total, late fee, run window, OTP |
| `pickup` | OTP handover completed (bag ready/collected summary) |
| `paid` | Payment confirmation |
| `ops` | Admin test / ops notices |

Without a key, `emailStatus.simulated` is `true` and the rendered HTML is stored in the outbox. The UI labels it **simulated** rather than pretending it was sent.

> `onboarding@resend.dev` only delivers to the Resend account owner. Use a verified domain for students.

---

## 8. First-run setup (5 minutes)

1. **Admin password** — set before deploy; confirm `/admin` rejects the default.
2. **Late fee** — `/admin → Settings`, e.g. ₹25. Applies to scheduled runs after cut-off.
3. **Per-item cap** — default 6 units; tune for your kitchens.
4. **Support email + ops phone** — shown in receipts and the app.
5. **Announcement** — optional banner (e.g. "Runs paused for rain until 8 pm").
6. **Partner accounts** — seeded Karthik/Divya/Suresh. For production, replace the seed in `lib/delivery.ts` with real phone numbers and issue PINs individually (see §11).
7. **Pause switch** — verify that turning runs off makes checkout return 503.

---

## 9. Smoke test against the deployed URL

```bash
URL=https://your-deployment.example.com

curl -s $URL/api/stats | head
curl -s -o /dev/null -w "%{http_code}\n" $URL/api/admin/overview        # expect 401
curl -s -o /dev/null -w "%{http_code}\n" $URL/store                     # expect 200
curl -s -c /tmp/a -X POST $URL/api/admin/login \
  -H 'content-type: application/json' -d '{"password":"YOUR_PASSWORD"}' # expect {"ok":true}
curl -s -b /tmp/a $URL/api/admin/overview | head -c 400
```

Then in a browser:

- Place a real test order end to end and confirm the receipt arrives (or appears as simulated).
- Sign in as a partner on a phone, claim the run, share GPS, complete the OTP.
- Confirm a second partner no longer sees the claimed run.
- Confirm a different student account cannot open the tracker.

---

## 10. Operations runbook

| Task | Where |
| --- | --- |
| Pause new orders | Admin → Settings → Accept new campus runs |
| Change late fee | Admin → Settings → Late-window fee |
| Assign a partner manually | Admin → Orders → partner dropdown |
| Resend a receipt | Admin → Orders → Resend, or Outbox → Resend |
| Inspect a stuck order | Admin → Orders → row → detail (items, payment, OTP) |
| Export for finance | Admin → Business → Orders/Customers/Partners CSV |
| Full backup | Admin → Settings → Export everything (JSON) or `pg_dump` |
| Rotate admin password | Change `ADMIN_PASSWORD`, redeploy; existing cookies are HMAC-signed and invalidate |
| Rotate partner PIN | Change `DELIVERY_PIN`, redeploy; existing partner sessions expire |
| Delete a customer | Admin → Customers → Delete |

### Database backup

```bash
pg_dump "$DATABASE_URL" --no-owner --format=custom -f circles-$(date +%F).dump
pg_restore --clean --no-owner -d "$DATABASE_URL" circles-2026-12-03.dump
```

The JSON store is a single file: copy `data/db.json` while the app is idle.

---

## 11. Hardening before a real pilot

The prototype ships with demo partners and a shared PIN. For a controlled campus pilot:

1. **Per-partner credentials.** Replace the shared `DELIVERY_PIN` check in `lib/delivery.ts` with a per-partner hash column and an invite flow. Keep the phone + PIN screen.
2. **Real payments.** The order stores `payment.status` and a reference. Replace the simulated authorisation in `/api/orders` with a PSP collect/webhook and make the order `paid` only after the webhook verifies the signature.
3. **Real OTP delivery.** The OTP is shown in-app today. For SMS, send it through an SMS provider and keep the server-side comparison unchanged.
4. **Roles.** The admin is a single shared password. Add named staff accounts with an audit log before multiple operators.
5. **Rate limiting.** In-memory limits reset on redeploy. Move them to Postgres/Redis for a multi-instance deployment.
6. **Observability.** Ship `/api/stats`, server logs and Resend delivery events to your monitor; alert on email failure rate and open orders older than the ETA.
7. **DPDP/privacy.** Publish a privacy notice, set a retention window for orders/emails, and give students a delete path. The product deliberately stores no member lists or room directories.

---

## 12. Troubleshooting

| Symptom | Cause | Fix |
| --- | --- | --- |
| `ECONNREFUSED`/SSL error on boot | Bad `DATABASE_URL` or missing `sslmode=require` | Re-copy the pooled URL; allow the host IP |
| Data disappears after redeploy | JSON store on ephemeral disk | Set `DATABASE_URL` or mount a volume |
| Emails say **simulated** | No `RESEND_API_KEY` | Add the key and `EMAIL_FROM`, redeploy |
| Resend 403 | Domain not verified / sender mismatch | Verify DNS; `EMAIL_FROM` must match the domain |
| Admin says wrong password | `ADMIN_PASSWORD` not set on the host, or stale cookie | Set the env var, redeploy, sign out/in |
| Partner cannot sign in | `DELIVERY_PIN` differs from the seeded `rider123` | Use the configured PIN or reset it |
| "That run has already left the kitchen" | Clock/window passed | Pick the next run; check server timezone |
| Map blank | Tile CDN blocked | The canvas fallback renders; check CSP/network |
| SSE reconnects constantly | Proxy buffering or serverless timeout | Disable proxy buffering; polling fallback still works |
| Build fails on Node 18 | Next 15 requires Node 20+ | Upgrade the runtime |
| Orders show old group-cart fields | v3 data | They migrate on boot; clear `data/db.json` for a clean demo only if no real users exist |

### Health checks

- `GET /api/stats` — aggregate counts and `ok`.
- `GET /api/admin/login` — reports `authenticated`, `defaultPassword`, database backend and email mode (no secrets).
- Server logs: order id, stage changes, email outcome, auth failures.

---

## 13. Rollback

- **Vercel:** Deployments → previous deployment → **Promote to Production**. Database changes are additive (`CREATE TABLE IF NOT EXISTS`), so a rollback is safe.
- **Docker:** keep the previous image tag (`swiggy-circles:prev`) and `docker run` it against the same database.
- **Data:** restore the latest `pg_dump` or `data/db.json` backup.

---

## 14. Go-live checklist

- [ ] `ADMIN_PASSWORD`, `ADMIN_SESSION_SECRET`, `DELIVERY_PIN` changed from defaults
- [ ] `DATABASE_URL` set and backed up
- [ ] `APP_URL` set to the final HTTPS origin
- [ ] Resend domain verified; test receipt received
- [ ] Runs pause verified end to end
- [ ] Partner claim + OTP verified on two phones
- [ ] Privacy smoke test: second account and signed-out visitor see nothing
- [ ] Admin 401 for anonymous requests
- [ ] Swiggy approval on file; preview unlisted/private
- [ ] Support inbox and ops phone monitored

---

*Last updated for the direct-payment, timed-run release. Keep this file next to the code so operational changes ship with the app.*

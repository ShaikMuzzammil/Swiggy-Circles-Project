# Deploying Swiggy Circles

Two supported paths: **Vercel** (fastest) and **Docker** (persistent storage). Both keep the demo private.

> Competition rule: do not publish publicly without Swiggy's written approval. Use Vercel Authentication or a
> private host, and keep the URL out of public posts.

---

## 0. Before you deploy

```bash
npm ci
npm run build          # must pass
npm run start          # smoke test on http://localhost:3000
```

Check: `/`, `/store`, `/store/r1`, `/search?q=biryani`, `/checkout`, `/track`, `/account`, `/ops`, `/admin`, `/api/stats`.

---

## 1. Vercel

A [`vercel.json`](../vercel.json) is included (region `bom1`, no-store on APIs, basic security headers).

```bash
npm i -g vercel
vercel link                 # create/link the project
vercel --prod
```

Or connect the Git repo in the Vercel dashboard — the framework preset is detected automatically.

### Environment variables (optional)

Vercel → Project → Settings → Environment Variables:

| Name | Value |
|---|---|
| `RESEND_API_KEY` | Resend API key (real receipt email) |
| `EMAIL_FROM` | `Swiggy Circles <circles@yourdomain.in>` (domain must be verified in Resend) |
| `SWIGGY_MCP_ACCESS_TOKEN` | OAuth 2.1 token for live MCP calls |
| `SWIGGY_MCP_URL` | Defaults to `https://mcp.swiggy.com/food` |
| `OPENAI_API_KEY` | Optional copilot phrasing |

Redeploy after adding variables.

### Storage caveat (important)

Vercel's filesystem is read-only outside `/tmp`. `lib/db.ts` detects `VERCEL` and writes to
`/tmp/swiggy-circles/db.json`. That survives warm invocations but **not cold starts** — a sleeping function loses
orders and accounts.

For a demo this is usually acceptable: seeded orders regenerate, and the reviewer can place an order during the
session. If you need durable data:

1. Point `lib/db.ts` at Postgres/Neon (it is the only file that touches storage), or
2. Deploy the Docker image with a volume (below).

### Keep it private

Vercel → Project → Settings → **Deployment Protection** → Vercel Authentication → *Standard Protection*.
Share access with the judges' emails only.

---

## 2. Docker / any Node host

```bash
docker build -t swiggy-circles .
docker run -d --name circles -p 3000:3000 -v circles-data:/app/data swiggy-circles
```

`SC_DB_DIR` overrides the data directory if you prefer a bind mount:

```bash
docker run -d -p 3000:3000 -e SC_DB_DIR=/var/lib/circles -v $PWD/circles-data:/var/lib/circles swiggy-circles
```

The image runs as a non-root user and has a healthcheck against `/api/mcp`.

### Behind a reverse proxy

- Forward `Host` and `X-Forwarded-Proto`.
- SSE (`/api/stream`) needs buffering disabled:
  - nginx: `proxy_buffering off; proxy_read_timeout 3600s;`
  - Caddy: streaming works by default.
- Set a request timeout above 5 minutes for long demo sessions.

---

## 3. Self-host checklist

- [ ] `npm run build` passes on the host Node version (22+ recommended)
- [ ] Writable data directory (`data/` or `SC_DB_DIR`) owned by the app user
- [ ] HTTPS terminated in front of the app
- [ ] Environment variables set in the host panel, never committed
- [ ] Access restricted (basic auth, VPN, or platform protection)
- [ ] `/api/stats` and `/admin` not exposed publicly — they show order-level data

---

## 4. Security notes for reviewers

- Passwords: salted `scrypt` (`lib/auth.ts`), never stored in plain text.
- Sessions: HTTP-only, SameSite=Lax cookie (`sc_session`), 7-day expiry.
- Order totals are recalculated **server-side** from the catalogue; the client cannot set prices.
- Per-item quantity caps are enforced in the cart and clamped again in `/api/orders`.
- Writes are atomic (`writeFile` + `rename`) to avoid a torn JSON file.
- Dependency audit: `npm audit` reports **0 vulnerabilities** (Next 15.5.29 + `postcss` override to 8.5.34).
- No secrets in the client bundle; all keys are read in route handlers.

---

## 5. Troubleshooting

| Symptom | Cause | Fix |
|---|---|---|
| Orders disappear after idle on Vercel | `/tmp` cleared on cold start | Expected; use Docker/Postgres for persistence |
| `502` on `/api/stream` | Proxy buffering | Disable buffering for SSE |
| Receipt says "rendered in mailbox" | No `RESEND_API_KEY` | Add the key and redeploy |
| MCP badge says `simulate` | No access token | Add `SWIGGY_MCP_ACCESS_TOKEN` (OAuth 2.1 + PKCE) |
| `EACCES` writing `data/db.json` | Directory not writable | Set `SC_DB_DIR` to a writable path |
| Build fails on Node 18 | Next 15 requires Node 18.18+ | Use Node 20/22 |

---

## 6. What to hand the judges

1. The private URL (or a screen-recorded walkthrough if embedding is blocked).
2. `Swiggy-Circles-PPT.zip` — deck, animated deck, slide previews, screenshots, these docs.
3. `Swiggy-Circles-Project.zip` — full source, README, deploy files, env template.
4. Demo credentials: `arjun@campus.edu` / `circles123`.

# Deploy guide — GitHub → Vercel, with real email and live MCP

Everything here is copy-paste. Two things need **your** accounts: pushing to GitHub and
creating the Vercel project. Nothing in this repo contains a secret.

---

## 0. Before you deploy: the competition rule

Food for Thought 2.0 says prototypes **must not be published, showcased or shared on any
public platform** without Swiggy's prior approval. A Vercel URL is public by default.

- Use Vercel **Preview** deployments + Vercel Authentication (Project → Settings → Deployment
  Protection → Vercel Authentication) so only your team can open it.
- Or deploy, record the walkthrough video, then delete the project.
- Share the repo **private**.

---

## 1. Push to GitHub

```bash
cd swiggy-circles
git init                                  # skip if already a repo
git add .
git commit -m "Swiggy Circles — group cart + MCP copilot + batched campus delivery"

# create an EMPTY private repo named swiggy-circles on github.com first, then:
git remote add origin https://github.com/<your-username>/swiggy-circles.git
git branch -M main
git push -u origin main
```

With the GitHub CLI it is one command:

```bash
gh repo create swiggy-circles --private --source=. --remote=origin --push
```

`.gitignore` already excludes `node_modules`, `.next`, `.env*.local` and the delivery zips.

---

## 2. Deploy to Vercel

**Dashboard route (recommended):**

1. vercel.com → **Add New → Project → Import Git Repository** → pick `swiggy-circles`.
2. Framework preset: **Next.js** (auto-detected). Build command `next build`, output `.next`.
3. **Environment Variables** → add the ones you want from §3 (all optional).
4. Deploy. First build takes ~90 s.
5. Project → Settings → **Deployment Protection → Vercel Authentication** → *Standard Protection*.
6. Copy the preview URL into your submission as the demo link (if the rules allow a link at all).

**CLI route:**

```bash
npm i -g vercel
vercel login
vercel link            # creates the project
vercel env add RESEND_API_KEY production     # repeat per variable / environment
vercel --prod
```

`vercel.json` is intentionally absent — Next.js needs no custom config on Vercel.

### Storage on Vercel

The prototype stores users, orders and mail in a JSON file. Locally that file is `data/db.json`; on Vercel the
filesystem is read-only except `/tmp`, so `lib/db.ts` writes to `/tmp/swiggy-circles/db.json` there. That is fine
for a demo or a recorded walkthrough, but **it is not durable**: a cold start or a different lambda will not see the
previous writes. For anything longer than a demo, swap `lib/db.ts` for a hosted database (Neon/Postgres, Supabase,
Upstash Redis or Vercel Postgres) — every read/write in the app already goes through that one module, so it is a
single-file change.

---

## 3. Environment variables

| Variable | Required? | What it does | Where to get it |
|---|---|---|---|
| `RESEND_API_KEY` | optional | Sends real receipt / invite / pickup / nudge / ops email | [resend.com](https://resend.com) → API Keys (free: 3,000/mo, 100/day) |
| `EMAIL_FROM` | optional | Verified sender, e.g. `Circles <orders@yourdomain.com>` | Resend → Domains. Without a verified domain use `onboarding@resend.dev` (only sends to your own account email) |
| `OPS_ALERT_EMAIL` | optional | Where exception alerts go | your inbox |
| `OPENAI_API_KEY` | optional | LLM rewrites the copilot's sentence (numbers still come from tools) | your OpenAI-compatible provider |
| `OPENAI_BASE_URL` | optional | Point at Groq/Together/OpenRouter | provider docs |
| `OPENAI_MODEL` | optional | Default `gpt-4o-mini` | provider docs |
| `SWIGGY_MCP_URL` | optional | Default `https://mcp.swiggy.com/food` | — |
| `SWIGGY_MCP_ACCESS_TOKEN` | optional | Switches MCP from simulated to **live** (Bearer token, ~5 days) | Swiggy Builders Club Authenticate flow |
| `NEXT_PUBLIC_DEMO_MODE` | optional | Cosmetic label | — |

Set them in **Vercel → Project → Settings → Environment Variables**, and locally in
`.env.local` (never committed).

---

## 4. Switching MCP from simulated to live

1. Read the quickstart: <https://mcp.swiggy.com/builders/docs/start/developer>.
2. Enable the app on **localhost first** — steps 1–5 need no approval.
3. Run the Authenticate flow (OAuth 2.1 + PKCE). The SDK handles discovery via
   `/.well-known/oauth-protected-resource` and `/.well-known/oauth-authorization-server`.
4. Copy the access token (≈5 days) into `SWIGGY_MCP_ACCESS_TOKEN`.
5. `curl localhost:3000/api/mcp` → `"mode": "live"`, and the copilot's trace panel badges
   every call as `live`.
6. For production OAuth (allowlisted redirect), apply at
   <https://mcp.swiggy.com/builders/access> — include your demo video; that speeds review.

Notes:
- Tokens expire in 5 days and refresh is not wired in v1.0 — re-run Authenticate on 401.
- Each server is independent (`/food`, `/im`, `/dineout`, `/scenes`) with its own session.
- The fallback is deliberate: if a live call fails, the trace records `ok: false` with the
  error and the demo keeps running. It never silently pretends to be live.

---

## 5. Verify a deployment

```bash
curl -s https://<your-app>.vercel.app/api/mcp      | head -c 200   # {"mode":"simulated"|"live",...}
curl -s https://<your-app>.vercel.app/api/email    | head -c 200   # {"configured":true|false,...}
curl -s https://<your-app>.vercel.app/api/orders   | head -c 200   # {"orders":[...],"ops":{...}}

curl -s -X POST https://<your-app>.vercel.app/api/copilot \
  -H 'content-type: application/json' \
  -d '{"message":"close the fee gap","context":{"members":4,"itemTotal":765,"uniqueItems":4,"mode":"hub","deliveryFee":36,"streak":6,"cartNames":[]}}'
```

Then open `/`, `/store`, `/copilot`, `/checkout`, `/track`, `/ops`, `/dashboard` and `/mailbox` and confirm:
the fee ladder moves when you add a dish, the tracker advances a stage every few seconds, the ops wall receives SSE
frames, and a placed order appears in the mailbox as a rendered receipt.

---

## 6. Recording the 2-minute prototype video

The brief asks for a walkthrough that proves problem–solution fit, the core journey,
MCP usage and feasibility. A shot list that works:

| Time | Screen | Say |
|---|---|---|
| 0:00–0:15 | `/` | "Hostel students already order as a group. Swiggy bills one of them." |
| 0:15–0:35 | `/circle` | "A persistent circle, one run window, one drop point — invite by email." |
| 0:35–1:00 | `/store` | "Everyone adds to one cart; the fee tier unlocks as distinct dishes grow." |
| 1:00–1:25 | `/copilot` | "The agent calls Swiggy MCP tools to close the gap — here is the trace." |
| 1:25–1:45 | `/checkout` | "Split pay, hub vs doorstep, coupon that stacks." |
| 1:45–2:00 | `/track` | "One rider, live map, server-driven stages, code at the counter." |
| 2:00–2:15 | `/ops` + `/impact` | "Ops gets a prep list and a route; delivery cost per meal falls from ₹55 to ₹23.3." |

Record at 1280×720 or 1920×1080, browser zoom 100%, one take per section, then cut.
Keep it under 2:30 — reviewers watch a lot of these.

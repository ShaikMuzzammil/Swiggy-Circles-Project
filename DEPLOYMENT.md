# Deployment guide — from this folder to a live URL

Three stops: **GitHub → Vercel → (optional) Supabase + Resend**. Total time: ~15 minutes.
Every integration is optional — deploy with zero keys first, then add them from the Vercel dashboard whenever you're ready.

---

## 0. Prerequisites

- A [GitHub](https://github.com) account
- A [Vercel](https://vercel.com) account (sign in with GitHub — easiest)
- Optional: a free [Supabase](https://supabase.com) project and a free [Resend](https://resend.com) account

## 1. Push to GitHub

```bash
cd swiggy-circles
git init
git add .
git commit -m "Swiggy Circles — FFT 2.0 prototype"
git branch -M main
git remote add origin https://github.com/<your-username>/swiggy-circles.git
git push -u origin main
```

> Keep the repo **private** until after results — the competition's consent clause says prototypes must not be publicly published without Swiggy approval.

## 2. Deploy to Vercel

**Fastest (dashboard):**

1. Open [vercel.com/new](https://vercel.com/new) → **Import** your `swiggy-circles` repo.
2. Framework preset auto-detects **Next.js** — leave every build setting as-is (build command `next build`, no changes needed).
3. Click **Deploy**. ~2 minutes later you have `https://swiggy-circles-<you>.vercel.app`.

**Or from the terminal:**

```bash
npm i -g vercel
vercel          # follow prompts, then:
vercel --prod
```

### Add environment variables (Vercel → your project → Settings → Environment Variables)

Add each key, choose **Production + Preview + Development**, then **Redeploy**:

| Key | Value | Notes |
|---|---|---|
| `ADMIN_PASSWORD` | a strong password of yours | gates `/admin` — **don't ship the default** |
| `SESSION_SECRET` | any long random string | signs login cookies (`openssl rand -hex 32`) |
| `NEXT_PUBLIC_SITE_URL` | `https://your-app.vercel.app` | used in email "track your order" links |
| `SUPABASE_URL` | `https://xxxx.supabase.co` | see §3 — flips the DB from JSON file to Postgres |
| `SUPABASE_SERVICE_ROLE_KEY` | `eyJhbGci…` (service_role, NOT anon) | server-side only, never exposed to the browser |
| `RESEND_API_KEY` | `re_…` | see §4 — turns simulated email into real email |
| `RESEND_FROM` | `Swiggy Circles <onboarding@resend.dev>` | verified sender; change after you verify your domain |
| `SWIGGY_MCP_URL` | *(only if you get one)* | flips the MCP trace from simulate to live |

> Vercel's filesystem is read-only: without the Supabase keys the app runs in-memory demo mode there (data resets when the serverless instance recycles — fine for a demo, and all seed data regenerates automatically). For durable data on Vercel, add Supabase.

## 3. Supabase — real Postgres persistence

1. **Create project**: [supabase.com/dashboard](https://supabase.com/dashboard) → *New project* → pick the free tier, a region near you, and a DB password.
2. **Run the schema**: in the dashboard open **SQL Editor → New query**, paste the whole of `supabase/schema.sql` from this repo, press **Run**. You now have tables `sc_users`, `sc_orders`, `sc_outbox`, `sc_circles`, `sc_settings` with row-level-security on (only the service role can touch them).
3. **Copy the keys**: **Project Settings → API**:
   - `Project URL` → `SUPABASE_URL`
   - `service_role` (secret) → `SUPABASE_SERVICE_ROLE_KEY` — add both to Vercel and redeploy.
4. **Verify**: sign up on your deployed site, then check Supabase → Table Editor → `sc_users`. Your row is there. Place an order → it lands in `sc_orders`, emails in `sc_outbox`.

## 4. Resend — real email (free: 3,000/month)

1. Sign up at [resend.com](https://resend.com) → **API Keys → Create API Key** → copy `re_…`.
2. Add to Vercel: `RESEND_API_KEY` and `RESEND_FROM=Swiggy Circles <onboarding@resend.dev>`.
3. With the default `onboarding@resend.dev` sender you can **only send to your own account email** — that's enough to prove the pipeline: log in to your app with that email, place an order, check your inbox.
4. To email any user: **Resend → Domains → Add** your domain, add the 3 DNS records it shows you, wait for *Verified*, then set `RESEND_FROM=Swiggy Circles <no-reply@yourdomain.com>` and redeploy.
5. **Test it end-to-end**: `/admin` → *Mail outbox* → enter your email → **Send test email**. The outbox row shows `Resend · <message id>` when it's real.

## 5. Verify the deployment (60-second checklist)

| Check | Expected |
|---|---|
| `https://your-app.vercel.app/` | Cinematic intro, then landing with a live batch countdown |
| `/store` | 12 kitchens; the batch banner shows orders + fee |
| Sign up + place an order | `/orders/<id>` shows the van moving on the live map |
| `/mailbox` | Confirmation email; dispatch + OTP emails arrive as stages flip |
| `/admin` with your `ADMIN_PASSWORD` | Overview KPIs; **Reset demo data** works |
| `/admin/hubs` → edit a rung → save | Storefront fee ladder reprices instantly |
| `/admin/outbox` → send test | With Resend: `Resend · id`; without: `simulated` badge |
| Supabase → Table Editor | Rows in `sc_users` / `sc_orders` / `sc_outbox` (if connected) |

## 6. Troubleshooting

- **Blank map on Vercel** — the basemap tiles come from `basemaps.cartocdn.com` (keyless). If your network blocks it, the route + markers still draw on the dark canvas.
- **Emails marked `simulated`** — `RESEND_API_KEY` is missing or not applied; redeploy after adding variables.
- **Data resets on Vercel** — you're in demo mode; add the Supabase pair for persistence.
- **`/admin` rejects your password** — the env var wasn't picked up; check spelling and redeploy.
- **Build fails after your own edits** — run `npm run typecheck` locally; the build treats TS errors as fatal.

## 7. Recording the submission video

The prototype video is 30% of the score — record it from your deployed URL:

1. 1280×720 screen recording (Loom / OBS / Chrome's recorder), ~3 minutes.
2. Follow the story in `PRESENTATION-GUIDE.md` § "Video walkthrough script".
3. Upload as **unlisted** YouTube/Drive, paste the link in the submission form with the 5-slide PDF.

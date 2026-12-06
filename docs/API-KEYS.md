# API keys — the exact steps

Circles has **four required credentials** and two app passwords. Nothing is optional and nothing silently simulates:
if a key is missing, the feature is off, and `/setup`, `/api/health` and `/admin → Setup` all name the missing key.

Open **`/setup`** after every change — it is the checklist.

---

## 1 · Gmail SMTP (real email to students and to you)

**Why:** receipts, OTPs, "your rider is assigned", "your rider is on the way", "delivered".
Every message is also copied to `ADMIN_EMAIL`, so the operator's inbox sees exactly what the student got.

1. Create a **new** Gmail account for the product, e.g. `circles.mail@gmail.com`.
   Do not use a personal or banking inbox.
2. Open **Google Account → Security** and turn on **2-Step Verification**.
3. Open <https://myaccount.google.com/apppasswords>.
   - App name: `Swiggy Circles`
   - Google shows a 16-character password like `abcd efgh ijkl mnop`.
4. Copy it **without spaces**.
5. Set in `.env.local` (or the host's environment panel):

```env
EMAIL_USER=circles.mail@gmail.com
EMAIL_PASS=abcdefghijklmnop
ADMIN_EMAIL=you@gmail.com      # where the copy goes; defaults to EMAIL_USER
EMAIL_FROM="Swiggy Circles <circles.mail@gmail.com>"   # optional
```

6. Restart the server. Open `/admin → Setup → Send test email`.
   You should receive two messages: one to the test address, one `[Circles admin]` copy.

**If it fails**
- `535 Username and Password not accepted` → you used the normal password, or spaces are still in it, or 2-Step is off.
- `Email is not configured` → `EMAIL_USER`/`EMAIL_PASS` are not visible to the process (wrong file, or the host needs a redeploy).
- Gmail free accounts have a daily send limit (~500). For scale, move to a domain provider later; the templates stay the same.

---

## 2 · Google Gemini (AI in all three apps)

**Why:** the customer copilot, the rider assistant and the admin operations analyst.

1. Open <https://aistudio.google.com/app/apikey>.
2. **Create API key** (a Google Cloud project is created for you if needed).
3. Copy it into:

```env
GEMINI_API_KEY=AIza...
GEMINI_MODEL=gemini-2.5-flash    # optional override
```

4. Restart. `/setup` should show **AI: live**.
5. Try it: `/delivery` → Rider assistant → "Which drop first?"; `/admin → AI insights`.

The app sends only verified numbers as context. It never sends passwords, OTPs or other students' data. Rate limit: 30 calls / 5 minutes per IP.

---

## 3 · Session secret

```bash
openssl rand -hex 32
```

```env
SESSION_SECRET=paste-the-output
```

Used to sign the admin cookie. Rotating it signs every admin out — that is intended.

---

## 4 · App passwords

```env
ADMIN_PASSWORD=a-long-password-you-choose
DELIVERY_PIN=a-pin-for-riders
```

- `ADMIN_PASSWORD` has **no default in the source**. If unset, `/admin` stays locked and says so.
- `DELIVERY_PIN` signs in the three seeded riders (`9000041122`, `…23`, `…24`).

---

## 5 · Database

Nothing to install. `lib/db.ts` creates `data/circles.sqlite` using Node's built-in `node:sqlite`
and commits every write before the HTTP response. Requires **Node 22.5+**.

- Keep the `data/` directory on a persistent volume in Docker.
- On a read-only filesystem set `SC_DB_DIR` to a writable path.
- Existing `data/db.json` from v4 is migrated automatically on first boot (users and orders preserved).

---

## Verify everything

```bash
curl -s http://localhost:3000/api/health | python3 -m json.tool
```

Look for:

```json
"database": { "backend": "sqlite", "persistent": true, "tables": [ ... ] },
"email":    { "configured": true, "mode": "live", "adminCopy": "you@gmail.com" },
"ai":       { "configured": true, "mode": "live", "model": "gemini-2.5-flash" },
"config":   { "ready": true, "missing": [] }
```

If `ready` is false, the `missing` array is the exact list of keys to add.

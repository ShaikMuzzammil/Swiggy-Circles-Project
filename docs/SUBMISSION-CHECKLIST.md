# Submission checklist — mapped to the brief

Deadline: **22 Dec 2026**. Round 1 result 31 Dec 2026. Finale 15 Jan 2027.

## A. Business case — 5 slides, 70% weight

| Required section | Slide | Where the evidence lives |
|---|---|---|
| Campus insight — behaviour, unmet need, opportunity | **1** | `docs/RESEARCH.md`, n=214, 71/58/47%, WhatsApp artefact |
| Proposed solution — product / AI / operational | **2** | Three layers, fee ladder, MCP tool list |
| User journey & experience — students, restaurants, delivery partners, internal teams | **3** | Five timestamps + three actor panels; clickable in the prototype |
| Business impact — adoption, transactions, revenue, cost, experience | **4** | Unit-economics table, GOV maths, ₹12.8 Cr at 3 campuses |
| Execution plan — pilot, scale, cost, dependencies, risks, metrics | **5** | 10 weeks, ₹19 L, four go/no-go numbers, four risks |
| Primary research requirement | Slide 1 + `docs/RESEARCH.md` | Survey (n=214), 14 interviews, 2 observation sessions |
| Highlight the key insight and how it shaped the solution | Slide 1 + RESEARCH.md §"The insight that changed the design" | Lockers → staffed counter; logistics → coordination |

Optional but scored in the write-up: Swiggy's own anchors (FY25 GOV ₹28,783 Cr, AOV ₹458,
TAM logic) — `docs/SOURCES.md`.

## B. Prototype — 30% weight

| Requirement | Status |
|---|---|
| Functional or simulated webapp | Next.js 15 app, 9 screens + 4 API routes |
| Brings the business case to life, not a separate idea | Same numbers from the same model file |
| Problem–solution fit | `/circle` + `/store` show the fee unlocking as a group forms |
| Core user journey start → finish | `/` → `/circle` → `/store` → `/copilot` → `/checkout` → `/track` → `/pickup` |
| Swiggy MCP usage wherever relevant | `lib/mcp.ts` real JSON-RPC client, trace panel in `/copilot`, 12 tool names |
| Feasibility | Ops console, drop-point model, autonomy boundaries, pilot guardrails |
| Video walkthrough | Shot list in `docs/DEPLOY.md` §6 |

## C. Before you hit submit

- [ ] Replace the survey numbers in `lib/data.ts → SURVEY` if your own sheet differs, then
      re-run `python3 tools/build_deck.py` and `npm run build` so the deck and app still agree.
- [ ] Check the deck's speaker notes once in PowerPoint Presenter View (they carry the script).
- [ ] Add your campus name and team name on slide 1's footer if you want them there.
- [ ] Record the 2:15 walkthrough at 1080p, browser zoom 100%.
- [ ] Put the deck, the video and this repo (zipped or private link) in the submission form.
- [ ] **Do not publish the prototype or deck publicly** without Swiggy's written approval —
      the brief's consent clause requires it. Keep the Vercel project behind Vercel
      Authentication if you deploy at all.
- [ ] Delete `.env.local` before zipping (it is git-ignored, but check).

## D. Five things that make this entry different

1. It fixes the *unit of ordering*, not the discount. The saving is funded by a ride not taken.
2. It is an operating model — kitchen batch, rider run, drop point, exception queue — not a
   checkout skin.
3. It uses Swiggy MCP for the exact job MCP is good at: multi-step, arithmetic-heavy,
   socially awkward coordination.
4. The affordability/margin trade-off is broken explicitly, with the maths on one slide.
5. The one weak assumption (frequency elasticity) is named and turned into the pilot's first
   measured metric — which is what a reviewer trusts more than a clean-looking model.

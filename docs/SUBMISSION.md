# Submission — Food for Thought 2.0

Read this once before you submit. Dates: **registration closes 7 Dec 2026 · submission 22 Dec 2026 · Round-1 results 31 Dec 2026 · finale 15 Jan 2027.**

## What you submit (via the Tally form — same team name + leader's email as registration)

1. **Business case PDF** — export of the 5-slide deck (`Swiggy-Circles-Presentation.pdf`). Max 5 slides, covering: Campus Insight · Proposed Solution · User Journey & Experience · Business Impact · Execution Plan. Primary research must be visible on the insight slide.
2. **Prototype video link** — accessible (unlisted) link to a ~3-minute walkthrough of the deployed app. Shows problem–solution fit, the core user journey, and **Swiggy MCP usage** (the MCP trace is on the tracking page + admin).

## Before you submit — checklist

- [ ] **Replace the survey numbers with YOUR OWN data.** The deck, landing page and research doc currently carry the template study (n = 214). Run the 9-question instrument in `docs/RESEARCH.md` on your own campus (90 seconds per student), update `lib/data.ts → SURVEY` and `ASSUMPTIONS`, then re-export the deck so app and deck agree.
- [ ] Fill in team/college names on slide 1 (the deck carries the product brand by default).
- [ ] Every team member has registered for **Swiggy Student Rewards** (separate from team registration).
- [ ] Deploy the prototype (DEPLOYMENT.md, ~15 min) and set `ADMIN_PASSWORD` + `SESSION_SECRET`.
- [ ] Optional but strongest: add `SUPABASE_URL` + `RESEND_API_KEY` so the video shows real database rows and real emails.
- [ ] Record the video from the deployed URL using PRESENTATION-GUIDE.md's script; keep it unlisted.
- [ ] Re-check the video shows: shared cart for a member → fee ladder → batch slot → pay → **live map** → OTP → email → admin console.
- [ ] Export the final PDF from the updated deck and confirm it's 5 slides.
- [ ] Do not publish the prototype or deck publicly (consent clause) before Swiggy approval.

## Where the numbers live (keep them consistent)

| Number | File | Used by |
|---|---|---|
| Survey findings (71/64/58/47%) | `lib/data.ts → SURVEY` | landing, deck slide 1 |
| Unit economics (AOV, group size, batch cost) | `lib/data.ts → ASSUMPTIONS` | pricing engine, admin impact model, deck slide 4 |
| Fee ladder per hub | `lib/data.ts → HUBS` (editable live in `/admin/hubs`) | storefront, cart, deck slide 2 |

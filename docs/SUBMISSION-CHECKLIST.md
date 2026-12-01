# Submission checklist

## Rule compliance (Food for Thought 2.0)

- [x] **Maximum 5 slides** — exactly 5, one per required section.
- [x] **Required sections** — Campus Insight, Proposed Solution, User Journey & Experience, Business Impact,
      Execution Plan, in that order, labelled on every slide.
- [x] **Campus primary research** — 214 students, 3 campuses, 14 hostel interviews (`docs/RESEARCH.md`).
- [x] **Swiggy MCP usage** — `lib/mcp.ts` real JSON-RPC client; five tools named on slide 2 and used in the app.
- [x] **Business case weighted 70%** — slides 1, 2, 4, 5 carry the argument; prototype supports slide 3.
- [x] **No public publishing without approval** — deploy instructions require private/Vercel Authentication.

## Files to submit

### `Swiggy-Circles-PPT.zip`

| File | What it is |
|---|---|
| `Swiggy-Circles-Pitch-Deck.pptx` | 5 slides + speaker notes |
| `circles-deck/index.html` | Animated, full-screen deck (arrows, counters, transitions) |
| `deck-preview/slide-1..5.png` | Rendered previews for a quick look |
| `shots-v3/*.png` | Store, restaurant, checkout, track, account, admin, search, deck slides |
| `README.md` | Product + architecture summary |
| `docs/PRESENTATION.md` | 6-minute script, demo steps, Q&A |
| `docs/RESEARCH.md`, `docs/SOURCES.md` | Survey instrument and sources |
| `docs/VERIFICATION.md` | What was tested and what was not |

### `Swiggy-Circles-Project.zip`

Full source: `app/`, `components/`, `lib/`, `public/`, `tools/`, `docs/`, README, `vercel.json`, `Dockerfile`,
`.env.example`, `package.json` + lockfile. Excludes `node_modules`, `.next`, `data/` and secrets.

## Before you hit submit

- [ ] Open the PPTX once in PowerPoint; check fonts (Georgia/Arial) and that photos load.
- [ ] Run the animated deck full-screen and click through all five slides.
- [ ] `npm ci && npm run build` on a clean checkout.
- [ ] Start the app and place one order end to end; open `/track` and `/ops` in two tabs.
- [ ] Sign in as `arjun@campus.edu` / `circles123`; confirm history and saved dishes appear.
- [ ] If deploying: keep it private, add only the keys you have, and re-test the four-step checkout.
- [ ] Re-read the competition rule on public publishing.

## Numbers consistency

Every figure in the deck must match `lib/pricing.ts → modelCampus` and `/impact`:

| Metric | Value |
|---|---|
| Delivery fee, group basket | ₹9 (from ₹59 solo) |
| Basket | ₹486 / 3.4 people |
| Delivery cost per meal | ₹23.3 (−58%) |
| Rider trips / campus / day | 620 → 417 (−33%) |
| Meals / campus / day | 620 → 750 (+21%) |
| GOV / day, 3 campuses | ₹1.10 L → ₹1.17 L |
| GOV / year, 3 campuses @55% | ₹12.8 Cr |
| Savings / campus / year | ₹60.8 L |
| Pilot | ₹19 L, 12 weeks, payback 114 days |
| Survey | n=214, 3 campuses: 71 / 64 / 58 / 47% |

If you change one of these, change `lib/pricing.ts` first, then the deck, then the README — never the reverse.

## Final message to judges

> Circles makes the group the unit of ordering: a persistent circle, one shared cart, a fee that falls to ₹9 as the
> group grows, a UPI split settled before dispatch, and one scheduled batch to a staffed campus counter. It runs on
> Swiggy's existing kitchens, riders and MCP surface — no new fleet, no new kitchens, no capex. The prototype is
> live and clickable; the pilot is ₹19 L and twelve weeks.

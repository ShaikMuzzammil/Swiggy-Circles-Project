# Presentation guide

Everything you need to present Swiggy Circles in six minutes and survive the Q&A.

- **Slide deck:** `deliverables/Swiggy-Circles-Pitch-Deck.pptx` (5 slides, speaker notes on every slide)
- **Animated deck:** `deliverables/circles-deck/index.html` — open it, press `F` for fullscreen, `←`/`→` to move
- **Live prototype:** `npm run start`, then open `/store`
- **Demo student:** `arjun@campus.edu` / `circles123`

---

## The 6-minute run of show

| Time | Slide | Say this | Land this number |
|---|---|---|---|
| 0:00–1:00 | 1 · Campus insight | The behaviour, not the product | **71%** abandon at the fee screen |
| 1:00–2:15 | 2 · Proposed solution | Four moves, one unit change | **₹59 → ₹9** |
| 2:15–3:45 | 3 · Journey | Show the screens, then the split | **₹578 of ₹716 collected pre-dispatch** |
| 3:45–5:00 | 4 · Business impact | Three numbers, one sensitivity | **₹12.8 Cr · ₹23.3 · 417** |
| 5:00–6:00 | 5 · Execution | Small, measurable, gated | **₹19 L · 114 days** |

If you have a live-demo slot, put 90 seconds of prototype **between slides 3 and 4** — it lands hardest right after the journey slide.

---

## Slide 1 · Campus insight

**Open with behaviour.** Four thousand eight hundred students, two thousand one hundred in hostels, and they already order together — in WhatsApp, on one person's card.

**Say:** "We surveyed 214 students across three campuses and interviewed fourteen hostel residents. Seventy-one percent have abandoned an order at the delivery-fee screen. Sixty-four percent say the food arrives lukewarm. But the finding that reframed the idea was this: 47 percent have chased a friend for a split bill in the last month."

**Land:** "The fee is not the barrier. The asking is. So the wedge is not a discount — it is a unit change."

**If asked "is n=214 enough?"** It is not a national sample and we do not present it as one. It is enough to establish a behaviour worth piloting, and the pilot instruments 1,700 active orderers per campus.

---

## Slide 2 · Proposed solution

Walk the four cards left to right, then stop at the fee ladder.

**Say:** "One — a persistent circle per floor, with an invite code and a streak. Two — one shared cart where everyone adds their own food. Three — a UPI split authorised before dispatch. Four — a scheduled batch: one kitchen pass, one rider, one staffed counter."

**The line that matters:** "The batch is the economics. The ladder is the interface. ₹59 solo, ₹32 at two members and four dishes, ₹9 when eight dishes and a five-day streak unlock the floor."

**If asked "why would Swiggy discount?"** It is not a discount, it is a cost reduction passed through. One rider carries a batch of eight orders instead of one. ₹15.1 of rider cost per order versus ₹55.

---

## Slide 3 · Journey & experience

The three screenshots are the actual product, not mockups. Point at them.

**Say:** "Invite link, shared menu, split checkout, live track, pickup code. Every line in the cart keeps the name of the person who ordered it. Checkout is three steps: review, split, pay. Then one rider and eight server-owned stages streamed to every phone."

**The moment to slow down on:** "This is the screen that kills the group chat. Five people, five shares, four already paid, and the order does not dispatch until the split settles. Nobody fronts ₹700 and nobody chases anybody."

**If asked "what if someone does not pay?"** Their lines are removed and the fee re-splits instantly; if the circle drops below the unlock tier, the fee steps back up before payment.

---

## Slide 4 · Business impact

Three numbers, in this order: GOV, cost per meal, trips.

**Say:** "Twelve point eight crore of annual GOV across three campuses at 55 percent adoption — up 5.9 percent because circles increase frequency from eight to eleven meals a month. Twenty-three point three rupees of delivery cost per meal, down 58 percent. And 620 rider trips a day becoming 417 — a third fewer trips for a fifth more meals."

**Then the sensitivity before they ask:** "At 35 percent adoption it is still twelve point five crore and payback inside six months. The model does not need optimistic behaviour."

**If asked "where does ₹12.8 Cr come from?"** `lib/pricing.ts → modelCampus`, the same function that renders `/impact`. Every input is visible on that page.

---

## Slide 5 · Execution plan

**Say:** "Nineteen lakh rupees, twelve weeks, three campuses. Six for counters and hosting, five for rider batch incentives, three for product and MCP integration, two and a half for research, two and a half contingency."

**Land the gates:** "Week twelve has hard numbers: sixty percent fee acceptance, forty percent repeat circles, ninety-two percent on-time, cost per order at eighteen rupees or less, counter handoff under ninety seconds. If those hold, thirty campuses. If not, we learned it for nineteen lakh instead of a national rollout."

---

## The 90-second live demo

Open two tabs before you start: `/store` and `/ops`.

1. **`/store`** — "Twelve kitchens, seventy-two dishes. Filter to pure veg, sort by fastest batch."
2. **Open a dish** — "Portions, prep time, calories, a per-person limit."
3. **Add as Priya, then as Faiz** — "Watch the fee ladder. ₹24 base, ₹32 at two, ₹9 once the circle and dish count unlock."
4. **`/checkout`** — step through review → split → pay. "Each member authorises their own share."
5. **Place the order** — pickup code and receipt appear in `/mailbox`.
6. **`/track`** — "Eight stages, server-owned. The map is the rider's actual position along the route."
7. **Switch to `/ops`** — "Same order. One prep list, hub load, fleet."
8. **Tap Pay on a pending share** — "Every screen just changed, because they all read the same row."
9. **`/admin`** — "GMV, funnel, kitchen performance — the order we just placed is already in it."

If anything fails: the seeded campus orders keep the tracker and ops wall alive, and `/mailbox` proves email rendering without a key.

---

## Q&A bank

**"Isn't this just a group order feature?"** A group order is a one-off cart share. Circles is a persistent unit with a ladder, a split that settles before dispatch, and a scheduled batch — three things Swiggy's on-demand flow cannot do without a new unit of ordering.

**"Why would students change behaviour?"** They already have the behaviour; 58 percent ordered "together" via WhatsApp last month. We are replacing the coordination cost, not inventing the demand.

**"What stops Swiggy from copying it in a sprint?"** Nothing — and that is the point. It runs on their kitchens, riders and MCP surface. The defensible part is the campus operating model and the counter partnerships, which is why the pilot is the ask.

**"How is ₹9 sustainable?"** At eight orders per batch the rider cost per order is ₹15.1 and the counter costs ₹7, so ₹9 plus the platform fee and GST still contributes. The ladder floors at ₹9 only when the batch is full.

**"What about food quality with a batch?"** One kitchen pass, sealed and labelled per student, temperature-logged at pickup. Batch ETA is 34 minutes versus 52 solo because the route is one trip, not eight.

**"Regulatory / Swiggy approval?"** The prototype is a private preview; nothing is published publicly without written approval. No Swiggy trademark or asset is used beyond the concept framing.

**"What did you actually build?"** Nineteen pages, thirteen API groups, a durable store, scrypt auth, SSE, search over 72 dishes, and four dashboards. The repo README maps every route.

**"What is not real?"** Payments and delivery are simulated. Email is real if a Resend key is present; otherwise it renders in the mailbox. MCP runs a deterministic simulator without a token. All three are labelled in the UI.

---

## Delivery notes

- The deck is 16:9 and dark; present in a dim room and the photography carries it.
- Speaker notes are in the PPTX (View → Notes Page) and are written to be said, not read.
- The animated deck is the same content with counters, growing bars and transitions — use it if you want motion, the PPTX if the organisers require a file.
- Never read a slide. Say the number, then say what it means.

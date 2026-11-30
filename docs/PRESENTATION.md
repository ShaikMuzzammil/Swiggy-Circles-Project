# Presentation guide

Everything you need to deliver the 5-slide deck: what each slide says, why it is laid out that way, the words to say,
and the 90-second product demo that runs between slides 3 and 4.

The deck file is `deliverables/Swiggy-Circles-Pitch-Deck.pptx`. Speaker notes are already inside it (View → Notes
Page), around 120–130 words per slide.

---

## Before you present

1. `npm run build && npm run start` (or the Vercel preview).
2. Open four tabs in this order: `/store`, `/checkout`, `/ops`, `/mailbox`.
3. Sign in as the demo student (`arjun@campus.edu` / `circles123`) so the split has your name on it.
4. Make sure the ops tab shows live orders — seeded campus orders roll forward automatically, so it never looks dead.
5. Do not read the slides. The slides carry the numbers; you carry the argument.

---

## Slide 1 — Campus insight

**Layout logic:** a magazine cover. One large serif statement on the left, the evidence panel on the right, and a
single orange strip at the bottom with the thesis. The eye goes headline → survey bars → insight → wedge, which is
exactly the argument order.

**What it says**
- 4,800 students on one campus already order as a group, manually, in WhatsApp.
- 71% abandoned at the fee screen; 64% get lukewarm food; 58% ordered together last month; 47% chased a split bill.
- The problem is not affordability. It is the social cost of asking.

**Say this**
> "We didn't start with logistics, we started with behaviour. Two hundred and fourteen students across three
> campuses. Seventy-one percent had abandoned a cart at the fee screen — but almost nobody said ₹54 was
> unaffordable. What they described was the ask: one person fronts the bill, three people forget, the group order
> dies. That's the insight on the right. Fee sensitivity here is social, not financial. So the wedge is one
> sentence: make the group the unit of ordering."

**Judge question to expect:** *"Isn't this just a discount?"*
> "No. The fee is earned down by group behaviour — member count, dish variety, streak — with a ₹9 floor. Swiggy
> doesn't lose money on delivery; it stops paying for thirty separate trips."

---

## Slide 2 — Proposed solution

**Layout logic:** four numbered cards read left to right as the product flow, then two panels underneath: the fee
ladder (the mechanic) and the MCP agent (the technology). Numbers first, proof second.

**What it says**
- Circle → shared cart → UPI split → batch run.
- Fee ladder: ₹59 solo, ₹32 with a group, ₹9 at full unlock. Floor of ₹9 keeps unit economics honest.
- The agent sits on Swiggy MCP (OAuth 2.1 + PKCE, 20 food tools) and closes the fee gap.
- No new fleet, no capex: staffed partner counters.

**Say this**
> "Four moves. A circle is persistent, so nobody re-asks next week. The shared cart is where the economics happen:
> the fee is earned down by members, distinct dishes and streak, floored at ₹9 so it stays credible to finance.
> Checkout splits the bill over UPI before dispatch — the social ask disappears. Then one kitchen pass, one rider,
> one staffed counter. Zero capex. The agent isn't decoration: it reads the live cart through MCP, finds the
> cheapest add that unlocks the next tier, and schedules the order. The prototype shows every tool call."

**Judge question:** *"Why would a restaurant co-operate?"*
> "One prep list instead of thirty interleaved tickets in the dinner peak. Same food, less chaos, and the batch is
> scheduled, not on-demand."

---

## Slide 3 — User journey & experience

**Layout logic:** six steps on a timeline, each card showing the action and, underneath in italics, what the student
actually feels. The bottom half proves the hardest moment — the split — with real amounts and a rendered receipt.

**What it says**
- Invite → shared menu → copilot → split pay → live track → pickup.
- No group chat, no chasing, one ETA.
- ₹578 of ₹716 collected before the kitchen is locked; receipt and pickup code emailed automatically.

**Say this**
> "This is the sequence a judge can click. Invite: one code, no new group chat. Shared menu: my food, not a
> committee decision. Copilot: somebody else does the maths. Split pay: I never have to ask for money. Track: one
> rider, one ETA. Pickup: a code at a staffed counter, bag labelled for me. The bottom left is the moment that
> usually kills group orders — the split — and it settles before dispatch. The right is the actual receipt the
> prototype emails."

**Demo here (90 seconds):** see the script below.

---

## Slide 4 — Business impact

**Layout logic:** four stat tiles answer "how big", then the cost chart and the campus P&L answer "how". The
sensitivity strip at the bottom pre-empts the obvious challenge. Every number is computed by `lib/pricing.ts` and
can be reproduced live at `/impact`.

**What it says**
- ₹12.8 Cr GOV/year at 3 campuses, 55% adoption.
- Delivery cost per meal ₹55 → ₹23.3 (−58%); rider trips 620 → 417 per campus/day.
- ₹60.8 L delivery cost avoided per campus-year; ₹19 L pilot pays back in 114 days.
- Even at 35% adoption the pilot pays back inside six months.

**Say this**
> "Solo today: ₹178 order, ₹59 fees, ₹55 rider cost. A circle basket is ₹486 across 3.4 people, pays ₹9 delivery,
> and costs ₹15.1 to run because eight orders share one ₹65 run plus ₹7 counter handling. At 55% adoption that's
> ₹23.3 per meal against ₹55 — 58% lower — while serving 21% more meals from the same kitchens. GOV rises 5.9% per
> campus. The pilot costs ₹19 lakh and pays back in 114 days from delivery savings alone, before new GOV."

**Judge question:** *"Where does the frequency lift come from?"*
> "It's the assumption the pilot is designed to kill or confirm. It applies only to meals inside circles, and the
> week-10 gate is 40% repeat circles. If it doesn't appear, we stop."

---

## Slide 5 — Execution plan

**Layout logic:** the Gantt is the spine; budget, success gates and risks sit underneath. The headline is deliberately
concrete — three campuses, twelve weeks, nineteen lakh — because execution slides fail when they are vague.

**What it says**
- Weeks 1–3 partner MoUs and counters; 1–4 baseline instrument; 4–8 MCP product build; 7–11 pilot; 11–12 decision.
- ₹19 L: counters ₹6 L, rider incentives ₹5 L, product ₹3 L, research ₹2.5 L, contingency ₹2.5 L.
- Gates: 60%+ fee acceptance, 40%+ repeat circles, 92%+ on-time, ≤₹18 cost per order, ≤90 s handoff.
- Risks: partner no-show (revenue share + SLA, two counters); adoption stall (streak + third-order incentive).

**Say this**
> "Twelve weeks, three campuses, nineteen lakh. Two staffed counters per campus on a revenue share, so no capex and
> somebody accountable for the bags. We re-run the baseline instrument with order-level data so every assumption on
> the previous slide gets replaced. Then the MCP build, then the pilot. Week twelve is a scale-or-stop decision
> against four numbers — and if the frequency lift isn't there, we stop. That's the honest version of this plan."

---

## The 90-second product demo

Run this between slides 3 and 4. Rehearse it twice; it should feel like using an app, not presenting a prototype.

| Time | Do | Say |
|---|---|---|
| 0:00 | `/store`. Add a biryani as Priya, then a Chicken 65 as Faiz. | "Everyone adds their own food." |
| 0:15 | Point at the fee ladder: ₹32 → ₹9. | "The fee is falling as the group behaves." |
| 0:25 | `/checkout`. Apply `CAMPUS50`. | "Coupon validated server-side, GST correct." |
| 0:35 | Place order. | "One batch, five UPI shares, receipt sent." |
| 0:45 | Land on `/track`. Point at the moving rider and ticking stages. | "The server owns the clock — every tab agrees." |
| 0:55 | Tap **Pay** on a pending share. Switch to `/ops`. | "The ops wall sees it instantly: same row, SSE." |
| 1:10 | `/mailbox`, open the receipt. | "This is the actual email." |
| 1:20 | `/impact`, drag adoption to 35%. | "Even here it pays back inside six months." |

If the network fails, the prototype is local-first: MCP, email and LLM all have labelled simulators, so the demo
still runs. Say that out loud if anything is slow — it is a design decision, not a bug.

---

## Delivery notes

- **Pace:** 60–75 seconds per slide, 90 seconds of demo, leave two minutes for questions.
- **Numbers:** say them once, precisely. Do not estimate on stage — open `/impact` if challenged.
- **Framing:** you are proposing an ordering unit, not a discount or a locker. Say "unit of ordering" out loud.
- **Honesty:** the ₹55 rider cost and ₹65 batch run are your assumptions. Say so before a judge does; the pilot is
  designed to replace them.
- **Consent:** never claim a Swiggy partnership. The build is a private student prototype, published only with
  approval.

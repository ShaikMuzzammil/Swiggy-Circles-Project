import Link from "next/link";
import { CinematicIntro } from "@/components/CinematicIntro";
import { LiveOrderCard } from "@/components/LiveOrderCard";
import { CAMPUS, SURVEY, ASSUMPTIONS, RESTAURANTS, allMenuItems } from "@/lib/data";
import { batchCostPerOrder, modelCampus } from "@/lib/pricing";
import { inr } from "@/lib/format";

const m = modelCampus({ campuses: 3, mealsPerDay: 620, adoption: 0.55 });
const batch = batchCostPerOrder();
const featured = allMenuItems()
  .filter((i) => i.bestseller)
  .sort((a, b) => b.price - a.price)
  .slice(0, 4);

export default function Landing() {
  return (
    <div>
      <CinematicIntro />

      {/* ── HERO ─────────────────────────────────────────────────────────── */}
      <section className="relative overflow-hidden">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/food/hero-spread.jpg" alt="" className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-[0.16]" />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#07070a]/40 via-[#07070a]/85 to-[#07070a]" />
        <div className="grid-bg pointer-events-none absolute inset-0" />
        <div className="pointer-events-none absolute -right-40 top-[-120px] h-[520px] w-[520px] rounded-full bg-[radial-gradient(circle,rgba(255,106,0,0.22),transparent_65%)]" />
        <div className="pointer-events-none absolute -left-24 top-40 h-[380px] w-[380px] rounded-full bg-[radial-gradient(circle,rgba(140,124,255,0.16),transparent_65%)]" />

        <div className="relative mx-auto grid w-full max-w-[1240px] items-center gap-14 px-4 pb-16 pt-14 sm:px-6 lg:grid-cols-[1.08fr_0.92fr] lg:pt-20">
          <div className="fade-up">
            <div className="flex flex-wrap items-center gap-2">
              <span className="pill pill-brand">Food for Thought 2.0</span>
              <span className="pill">Swiggy MCP</span>
              <span className="pill pill-mint">
                <span className="live-dot" /> live prototype
              </span>
            </div>

            <h1 className="display mt-7 text-[clamp(2.9rem,5.7vw,4.9rem)]">
              The campus
              <br />
              doesn&rsquo;t order
              <br />
              <span className="gradient-text">one meal at a time.</span>
            </h1>

            <p className="mt-6 max-w-xl text-[15px] leading-relaxed text-[var(--color-soft)]">
              Swiggy prices and designs for a single student. But hostels already order together — in WhatsApp, on one
              person&rsquo;s card, with three friends owing him ₹180. <span className="font-semibold text-white">Circles</span>{" "}
              makes the group the unit: one shared cart, one scheduled kitchen run, one rider, one drop point, and a bill
              that splits itself over UPI.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link href="/store" className="btn btn-primary btn-lg">
                Order with your floor →
              </Link>
              <Link href="/ops" className="btn btn-ghost btn-lg">
                Watch the live ops wall
              </Link>
            </div>

            <div className="mt-10 grid max-w-lg grid-cols-3 gap-5 border-t border-white/8 pt-6">
              {[
                { v: "₹9", l: "delivery on a circle", n: "vs ₹59 solo" },
                { v: "3.4×", l: "basket size", n: "one kitchen run" },
                { v: `${SURVEY.n}`, l: "students surveyed", n: `${SURVEY.campuses} campuses` },
              ].map((s) => (
                <div key={s.l}>
                  <p className="tabular text-[26px] font-bold tracking-[-0.04em]">{s.v}</p>
                  <p className="mt-1 text-[11px] font-medium text-white/80">{s.l}</p>
                  <p className="text-[10.5px] text-[var(--color-faint)]">{s.n}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="fade-up relative mx-auto w-full max-w-[430px]" style={{ animationDelay: "140ms" }}>
            <LiveOrderCard />
          </div>
        </div>
      </section>

      {/* ── TONIGHT&rsquo;S MENU ─────────────────────────────────────────────── */}
      <section className="mx-auto w-full max-w-[1240px] px-4 pt-4 sm:px-6">
        <div className="mb-3 flex items-end justify-between gap-3">
          <div>
            <p className="eyebrow">Live campus catalogue</p>
            <h2 className="mt-1.5 text-[22px] font-bold tracking-[-0.035em]">Tonight across {RESTAURANTS.length} kitchens</h2>
          </div>
          <Link href="/store" className="btn btn-ghost btn-sm">
            Open the full menu →
          </Link>
        </div>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {featured.map((d) => (
            <Link
              key={`${d.restaurantId}-${d.id}`}
              href={`/store/${d.restaurantId}?item=${d.id}`}
              className="group relative overflow-hidden rounded-2xl border border-white/8 bg-[#0f1016] transition hover:-translate-y-0.5 hover:border-white/22"
            >
              <div className="relative h-[132px] overflow-hidden">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={d.image} alt={d.name} className="h-full w-full object-cover transition duration-700 group-hover:scale-105" />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0f1016] to-transparent" />
                <span className="absolute left-2 top-2 rounded bg-[#0b0c11]/80 px-1.5 py-0.5 text-[8.5px] font-bold uppercase tracking-[0.1em] text-[var(--color-brand2)] backdrop-blur">
                  ★ Bestseller
                </span>
              </div>
              <div className="p-3">
                <p className="line-clamp-1 text-[12px] font-semibold">{d.name}</p>
                <p className="mt-0.5 line-clamp-1 text-[9.5px] text-[var(--color-faint)]">{d.restaurantName}</p>
                <div className="mt-1.5 flex items-center justify-between">
                  <span className="tabular text-[12px] font-bold">{inr(d.price)}</span>
                  <span className="text-[9px] text-[var(--color-mint)]">batch ready →</span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* ── TICKER ───────────────────────────────────────────────────────── */}
      <section className="border-y border-white/8 bg-white/[0.02] py-3">
        <div className="marquee-track">
          {[0, 1].map((dup) => (
            <div key={dup} className="flex shrink-0 items-center">
              {[
                "8 of 10 hostel students have ordered as a group in the last month",
                "₹54 delivery fee on a ₹178 meal = 30% of the bill",
                "3 rider trips become 1",
                "one QR at the counter, five UPI transfers",
                "hot food, not 40 minutes in traffic",
                "Swiggy MCP: 20 commerce tools, OAuth 2.1",
                "operating cost per meal drops 58%",
              ].map((t, i) => (
                <span key={i} className="flex items-center gap-4 px-6 text-[11.5px] text-[var(--color-soft)]">
                  <span className="h-1 w-1 rounded-full bg-[var(--color-brand)]" />
                  {t}
                </span>
              ))}
            </div>
          ))}
        </div>
      </section>

      {/* ── PROBLEM ──────────────────────────────────────────────────────── */}
      <section className="mx-auto w-full max-w-[1240px] px-4 py-20 sm:px-6">
        <div className="grid gap-12 lg:grid-cols-[1fr_1fr]">
          <div>
            <p className="eyebrow">Campus insight · n = {SURVEY.n}</p>
            <h2 className="display mt-4 text-[clamp(2rem,3.6vw,3rem)]">
              Students don&rsquo;t abandon the fee.
              <br />
              <span className="text-[var(--color-brand2)]">They abandon the asking.</span>
            </h2>
            <p className="mt-5 max-w-lg text-[14px] leading-relaxed text-[var(--color-soft)]">
              We ran a walk-up survey and 14 hostel interviews across three campuses. The strongest finding was
              uncomfortable: fee sensitivity is <em className="text-white not-italic font-semibold">social, not financial</em>.
              Nobody wants to be the one who asks three friends for ₹180 — so the group order collapses, and everyone
              orders alone (or skips dinner).
            </p>

            <div className="mt-8 space-y-3">
              {SURVEY.quotes.slice(0, 2).map((q) => (
                <blockquote key={q.text} className="panel p-4">
                  <p className="text-[13px] leading-relaxed text-white/90">&ldquo;{q.text}&rdquo;</p>
                  <footer className="mt-2 text-[10.5px] text-[var(--color-faint)]">— {q.who}</footer>
                </blockquote>
              ))}
            </div>

            <p className="mono mt-6 text-[10.5px] leading-relaxed text-[var(--color-faint)]">
              INSTRUMENT & METHOD IN docs/RESEARCH.md · RAW SHEET IN docs/survey.csv
            </p>
          </div>

          <div className="space-y-3">
            {SURVEY.findings.map((f, i) => (
              <div key={f.label} className="panel p-5" style={{ animationDelay: `${i * 60}ms` }}>
                <div className="flex items-end justify-between gap-4">
                  <p className="max-w-[70%] text-[13.5px] font-medium leading-snug">{f.label}</p>
                  <p className="tabular text-[30px] font-bold leading-none tracking-[-0.04em] text-[var(--color-brand2)]">
                    {f.stat}%
                  </p>
                </div>
                <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/8">
                  <div className="bar-fill h-full rounded-full gradient-brand" style={{ width: `${f.stat}%` }} />
                </div>
                <p className="mt-2 text-[10.5px] text-[var(--color-faint)]">{f.note}</p>
              </div>
            ))}
            <div className="panel-hot p-5">
              <p className="text-[11px] uppercase tracking-[0.16em] text-[var(--color-brand2)]">The wedge</p>
              <p className="mt-2 text-[13px] leading-relaxed text-white/85">
                A persistent Circle per floor removes the ask. The bill is split before the food arrives, so nobody is
                ever owed money — and the delivery fee is earned down by the group, not charged to a person.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ── HOW IT WORKS ─────────────────────────────────────────────────── */}
      <section className="border-y border-white/8 bg-white/[0.015] py-20">
        <div className="mx-auto w-full max-w-[1240px] px-4 sm:px-6">
          <div className="max-w-2xl">
            <p className="eyebrow">The product</p>
            <h2 className="display mt-4 text-[clamp(2rem,3.6vw,3rem)]">Four moves. One unbroken journey.</h2>
            <p className="mt-4 text-[14px] leading-relaxed text-[var(--color-soft)]">
              Every step below is built and clickable in this prototype — not a mock. The same order you place travels
              through the server state machine, the SSE stream and the ops wall.
            </p>
          </div>

          <div className="mt-12 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            {[
              {
                n: "01",
                t: "Circle up",
                d: "A floor, a class, a lab group. One invite link, a join code, and a persistent circle with a streak. No group chat archaeology.",
                href: "/circle",
                cta: "Build one",
                pill: "6 members · 6-day streak",
              },
              {
                n: "02",
                t: "Share one cart",
                d: "Everyone adds their own food to one cart. The fee ladder unlocks as the circle grows; the Copilot negotiates the basket toward the cheapest tier.",
                href: "/store",
                cta: "Open the shared menu",
                pill: "₹9 delivery unlocked",
              },
              {
                n: "03",
                t: "Split and schedule",
                d: "UPI intent per member, paid before dispatch. One kitchen run is scheduled for the campus window — no on-demand rider per student.",
                href: "/checkout",
                cta: "See the split",
                pill: "UPI split · GST-correct",
              },
              {
                n: "04",
                t: "Track one rider",
                d: "A single rider carries the batch to a staffed partner counter. Live map, live stage, one pickup code, zero capex.",
                href: "/track",
                cta: "Watch it live",
                pill: "live · SSE",
              },
            ].map((s) => (
              <div key={s.n} className="panel group relative flex flex-col p-5 transition hover:border-white/20">
                <div className="flex items-center justify-between">
                  <span className="mono text-[11px] text-[var(--color-brand2)]">{s.n}</span>
                  <span className="pill !text-[9.5px]">{s.pill}</span>
                </div>
                <h3 className="mt-6 text-[17px] font-bold tracking-[-0.02em]">{s.t}</h3>
                <p className="mt-2 flex-1 text-[12.5px] leading-relaxed text-[var(--color-soft)]">{s.d}</p>
                <Link href={s.href} className="mt-5 flex items-center gap-1 text-[11.5px] font-semibold text-white/85 transition group-hover:text-[var(--color-brand2)]">
                  {s.cta} <span className="transition group-hover:translate-x-0.5">→</span>
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── ECONOMICS ────────────────────────────────────────────────────── */}
      <section className="mx-auto w-full max-w-[1240px] px-4 py-20 sm:px-6">
        <div className="grid gap-12 lg:grid-cols-[1.05fr_0.95fr] lg:items-center">
          <div>
            <p className="eyebrow">Unit economics</p>
            <h2 className="display mt-4 text-[clamp(2rem,3.6vw,3rem)]">
              The fee falls because
              <br />
              the trip disappears.
            </h2>
            <p className="mt-5 max-w-lg text-[14px] leading-relaxed text-[var(--color-soft)]">
              On-demand delivery is priced per student. A scheduled batch run is priced per <em className="not-italic text-white">run</em>:
              ₹{ASSUMPTIONS.batchRunCost} of rider time plus ₹{ASSUMPTIONS.dropPointCost} of counter handling, split across{" "}
              {ASSUMPTIONS.batchOrdersPerRun} orders. That is ₹{batch} per order against ₹{ASSUMPTIONS.soloRiderCost} today.
              The student sees ₹9; Swiggy keeps a viable contribution margin.
            </p>

            <div className="mt-8 space-y-5">
              {[
                { label: "Solo on-demand", value: ASSUMPTIONS.soloRiderCost, max: 60, tone: "bg-[var(--color-rose)]", note: "1 student · 1 rider · 11 km" },
                { label: "Circle batch run", value: batch, max: 60, tone: "gradient-brand", note: `${ASSUMPTIONS.batchOrdersPerRun} orders · 1 rider · 1 counter` },
              ].map((b) => (
                <div key={b.label}>
                  <div className="mb-1.5 flex items-baseline justify-between">
                    <span className="text-[12.5px] font-medium">{b.label}</span>
                    <span className="tabular text-[15px] font-bold">₹{b.value}</span>
                  </div>
                  <div className="h-2.5 overflow-hidden rounded-full bg-white/8">
                    <div className={`bar-fill h-full rounded-full ${b.tone}`} style={{ width: `${(b.value / b.max) * 100}%` }} />
                  </div>
                  <p className="mt-1 text-[10.5px] text-[var(--color-faint)]">{b.note}</p>
                </div>
              ))}
            </div>

            <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3">
              {[
                { v: "58%", l: "lower delivery cost per meal" },
                { v: `${m.govTotalCr} Cr`, l: "GOV / year at 3 campuses" },
                { v: "114 days", l: "pilot payback" },
              ].map((x) => (
                <div key={x.l} className="panel p-4">
                  <p className="tabular text-[22px] font-bold tracking-[-0.04em] text-[var(--color-mint)]">{x.v}</p>
                  <p className="mt-1 text-[10.5px] leading-snug text-[var(--color-soft)]">{x.l}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="panel relative overflow-hidden p-6 sm:p-8">
            <p className="text-[11px] uppercase tracking-[0.18em] text-[var(--color-faint)]">Campus P&amp;L, one day</p>
            <div className="mt-6 space-y-4">
              {[
                { k: "Meals served", a: "620", b: "750", note: "+21% meals, +38% within circles" },
                { k: "Rider trips", a: "620", b: "417", note: "33% fewer trips" },
                { k: "Delivery cost / meal", a: "₹55", b: `₹${(m.deliveryCostPerMeal).toFixed(0)}`, note: "same rider supply" },
                { k: "GOV / day", a: inr(620 * ASSUMPTIONS.soloAov), b: inr(m.govPerDay), note: "+5.9% GOV per campus" },
              ].map((r) => (
                <div key={r.k} className="flex items-center justify-between border-b border-white/6 pb-3 last:border-0">
                  <span className="text-[12px] text-[var(--color-soft)]">{r.k}</span>
                  <div className="flex items-center gap-3">
                    <span className="tabular text-[12px] text-white/40 line-through">{r.a}</span>
                    <span className="text-white/25">→</span>
                    <span className="tabular text-[14px] font-bold">{r.b}</span>
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-6 rounded-2xl bg-[rgba(70,224,161,0.07)] p-4">
              <p className="text-[11px] uppercase tracking-[0.16em] text-[var(--color-mint)]">Net effect</p>
              <p className="mt-1.5 text-[12.5px] leading-relaxed text-white/80">
                ₹{m.savingPerCampusYear.toLocaleString("en-IN")} of delivery cost avoided per campus-year, while
                serving 38% more meals from the same kitchens.
              </p>
            </div>
            <Link href="/impact" className="mt-4 inline-flex items-center gap-1 text-[11.5px] font-semibold text-[var(--color-brand2)]">
              Open the live model <span>→</span>
            </Link>
          </div>
        </div>
      </section>

      {/* ── MCP RAILS ────────────────────────────────────────────────────── */}
      <section className="border-y border-white/8 bg-[#0a0b10] py-20">
        <div className="mx-auto w-full max-w-[1240px] px-4 sm:px-6">
          <div className="grid gap-10 lg:grid-cols-[0.9fr_1.1fr]">
            <div>
              <p className="eyebrow">Built on Swiggy&rsquo;s rails</p>
              <h2 className="display mt-4 text-[clamp(1.9rem,3.4vw,2.8rem)]">
                No new fleet.
                <br />
                No new kitchens.
                <br />
                <span className="text-[var(--color-brand2)]">A new unit of ordering.</span>
              </h2>
              <p className="mt-5 max-w-md text-[13.5px] leading-relaxed text-[var(--color-soft)]">
                Circles is an orchestration layer over the restaurant base, the rider network and the Swiggy MCP commerce
                surface. The cart agent reads live menus, prices and ETAs through MCP tools; the batch engine groups
                carts into one scheduled run. If MCP is unreachable, the same code path runs against a deterministic
                simulator so the demo never dies.
              </p>
              <div className="mt-6 flex flex-wrap gap-2">
                {["get_food_cart", "search_restaurants", "update_food_cart", "place_food_order", "track_food_order"].map((t) => (
                  <span key={t} className="pill mono !text-[10px]">{t}</span>
                ))}
              </div>
            </div>

            <div className="panel overflow-hidden">
              <div className="flex items-center justify-between border-b border-white/8 px-5 py-3">
                <span className="text-[11.5px] font-semibold">MCP session · OAuth 2.1 + PKCE</span>
                <span className="pill pill-mint !text-[9.5px]">simulated in this preview</span>
              </div>
              <div className="divide-y divide-white/6">
                {[
                  { t: "get_food_cart", d: "reads the circle's live cart and member splits", ms: "124 ms" },
                  { t: "search_restaurants", d: "one-kitchen constraint: max overlap, one prep list", ms: "86 ms" },
                  { t: "update_food_cart", d: "adds the missing dish that unlocks the 8-item tier", ms: "71 ms" },
                  { t: "place_food_order", d: "schedules the batch for the 1:00 PM campus window", ms: "310 ms" },
                  { t: "track_food_order", d: "streams stage + rider position to every member", ms: "live" },
                ].map((r) => (
                  <div key={r.t} className="flex items-center gap-3 px-5 py-3">
                    <span className="grid h-6 w-6 place-items-center rounded-full bg-white/6 text-[10px] text-[var(--color-mint)]">✓</span>
                    <div className="min-w-0 flex-1">
                      <p className="mono text-[11px] text-white/90">{r.t}</p>
                      <p className="truncate text-[10.5px] text-[var(--color-faint)]">{r.d}</p>
                    </div>
                    <span className="mono text-[10px] text-[var(--color-soft)]">{r.ms}</span>
                  </div>
                ))}
              </div>
              <div className="border-t border-white/8 px-5 py-3">
                <p className="text-[10.5px] leading-relaxed text-[var(--color-faint)]">
                  Real MCP client in <span className="mono">lib/mcp.ts</span>. Add{" "}
                  <span className="mono text-[var(--color-soft)]">SWIGGY_MCP_ACCESS_TOKEN</span> to call the live server.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── CTA ──────────────────────────────────────────────────────────── */}
      <section className="mx-auto w-full max-w-[1240px] px-4 py-24 sm:px-6">
        <div className="panel-hot relative overflow-hidden p-8 text-center sm:p-14">
          <div className="grid-bg absolute inset-0 opacity-40" />
          <div className="relative">
            <p className="eyebrow !text-[var(--color-brand2)]">Try the whole thing</p>
            <h2 className="display mx-auto mt-5 max-w-3xl text-[clamp(2.2rem,4.6vw,3.8rem)]">
              Place a real order in the prototype and watch every screen react.
            </h2>
            <p className="mx-auto mt-4 max-w-xl text-[13.5px] leading-relaxed text-[var(--color-soft)]">
              The store, the split, the rider, the counter, the ops wall and the email receipt are all one system. Open
              two tabs: one on the tracker, one on the ops wall.
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <Link href="/store" className="btn btn-primary btn-lg">Start an order</Link>
              <Link href="/impact" className="btn btn-ghost btn-lg">Read the business case</Link>
              <Link href="/docs" className="btn btn-ghost btn-lg">How it works</Link>
            </div>
            <p className="mono mt-8 text-[10px] uppercase tracking-[0.18em] text-white/30">
              {CAMPUS.name} · {CAMPUS.students.toLocaleString("en-IN")} students · {CAMPUS.hostelStudents.toLocaleString("en-IN")} in hostels
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}

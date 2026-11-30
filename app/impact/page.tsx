"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ASSUMPTIONS, SURVEY } from "@/lib/data";
import { batchCostPerOrder, modelCampus } from "@/lib/pricing";
import { inr } from "@/lib/format";

const PILOT_COST = 1_900_000;

export default function ImpactPage() {
  const [campuses, setCampuses] = useState(3);
  const [meals, setMeals] = useState(620);
  const [adoption, setAdoption] = useState(55);

  const m = useMemo(
    () => modelCampus({ campuses, mealsPerDay: meals, adoption: adoption / 100 }),
    [campuses, meals, adoption]
  );

  const paybackDays = Math.max(
    1,
    Math.round((PILOT_COST / Math.max(1, m.savingPerCampusYear / 365)) * 1)
  );
  const batch = batchCostPerOrder();

  return (
    <div className="mx-auto w-full max-w-[1240px] px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="eyebrow">Business model · live</p>
          <h1 className="mt-2 text-[32px] font-bold tracking-[-0.045em]">The numbers, not the narrative.</h1>
          <p className="mt-1.5 max-w-2xl text-[13px] text-[var(--color-soft)]">
            Every slider below recomputes the same functions the deck uses. Change the adoption rate and watch the
            campus P&amp;L move — this is the model a judge can break.
          </p>
        </div>
        <Link href="/docs" className="btn btn-ghost btn-sm">Assumptions & sources</Link>
      </div>

      <div className="mt-6 grid gap-5 lg:grid-cols-[320px_1fr]">
        {/* controls */}
        <div className="space-y-3">
          <div className="panel p-5">
            <p className="text-[11px] uppercase tracking-[0.16em] text-[var(--color-faint)]">Inputs</p>

            <div className="mt-4 space-y-5">
              <div>
                <div className="flex items-baseline justify-between">
                  <label className="text-[11.5px] font-medium" htmlFor="campuses">Campuses live</label>
                  <span className="tabular text-[13px] font-bold text-[var(--color-brand2)]">{campuses}</span>
                </div>
                <input id="campuses" type="range" min={1} max={25} value={campuses} onChange={(e) => setCampuses(+e.target.value)} className="mt-2 w-full accent-[var(--color-brand)]" />
                <p className="text-[9.5px] text-[var(--color-faint)]">3 in the pilot · 25 is the Chennai cluster</p>
              </div>

              <div>
                <div className="flex items-baseline justify-between">
                  <label className="text-[11.5px] font-medium" htmlFor="meals">Meals / day / campus</label>
                  <span className="tabular text-[13px] font-bold text-[var(--color-brand2)]">{meals}</span>
                </div>
                <input id="meals" type="range" min={250} max={1200} step={10} value={meals} onChange={(e) => setMeals(+e.target.value)} className="mt-2 w-full accent-[var(--color-brand)]" />
                <p className="text-[9.5px] text-[var(--color-faint)]">{ASSUMPTIONS.activeOrderingStudentsPerCampus} active ordering students on a 4,800-student campus</p>
              </div>

              <div>
                <div className="flex items-baseline justify-between">
                  <label className="text-[11.5px] font-medium" htmlFor="adoption">Adoption of circles</label>
                  <span className="tabular text-[13px] font-bold text-[var(--color-brand2)]">{adoption}%</span>
                </div>
                <input id="adoption" type="range" min={10} max={90} value={adoption} onChange={(e) => setAdoption(+e.target.value)} className="mt-2 w-full accent-[var(--color-brand)]" />
                <p className="text-[9.5px] text-[var(--color-faint)]">Share of meals that move into a circle</p>
              </div>
            </div>

            <div className="mt-5 rounded-xl border border-white/8 bg-white/3 p-3">
              <p className="text-[10px] uppercase tracking-[0.14em] text-[var(--color-faint)]">Held constant</p>
              <div className="mt-2 space-y-1 text-[10.5px]">
                <div className="flex justify-between"><span className="text-[var(--color-soft)]">Solo AOV</span><span className="tabular">₹{ASSUMPTIONS.soloAov}</span></div>
                <div className="flex justify-between"><span className="text-[var(--color-soft)]">Circle basket</span><span className="tabular">₹{ASSUMPTIONS.groupBasket}</span></div>
                <div className="flex justify-between"><span className="text-[var(--color-soft)]">Heads per circle</span><span className="tabular">{ASSUMPTIONS.groupSize}</span></div>
                <div className="flex justify-between"><span className="text-[var(--color-soft)]">Solo rider cost</span><span className="tabular">₹{ASSUMPTIONS.soloRiderCost}</span></div>
                <div className="flex justify-between"><span className="text-[var(--color-soft)]">Batched cost / order</span><span className="tabular text-[var(--color-mint)]">₹{batch}</span></div>
              </div>
            </div>
          </div>

          <div className="panel-hot p-5">
            <p className="text-[10px] uppercase tracking-[0.16em] text-[var(--color-brand2)]">Pilot payback</p>
            <p className="tabular mt-2 text-[34px] font-bold leading-none tracking-[-0.05em]">{paybackDays} days</p>
            <p className="mt-1 text-[10.5px] leading-relaxed text-[var(--color-soft)]">
              ₹{(PILOT_COST / 100000).toFixed(0)} L pilot (counters, rider incentives, research) recovered from delivery
              cost avoided on one campus at {adoption}% adoption.
            </p>
          </div>
        </div>

        {/* outputs */}
        <div className="space-y-5">
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            {[
              { k: "GOV / year", v: `₹${m.govTotalCr} Cr`, n: `${campuses} campuses` },
              { k: "Delivery cost / meal", v: `₹${m.deliveryCostPerMeal.toFixed(0)}`, n: `from ₹${m.deliveryCostPerMealBaseline.toFixed(0)}` },
              { k: "Rider trips saved / day", v: m.deliveriesSavedPerDay, n: `per campus` },
              { k: "Cost avoided / year", v: `₹${(m.savingsTotalYear / 1e7).toFixed(2)} Cr`, n: `${campuses} campuses` },
            ].map((s) => (
              <div key={s.k} className="panel p-4">
                <p className="text-[9.5px] uppercase tracking-[0.12em] text-[var(--color-faint)]">{s.k}</p>
                <p className="tabular mt-2 text-[23px] font-bold leading-none tracking-[-0.04em]">{s.v}</p>
                <p className="mt-1 text-[9.5px] text-[var(--color-faint)]">{s.n}</p>
              </div>
            ))}
          </div>

          <div className="panel p-5">
            <div className="flex items-center justify-between">
              <p className="text-[12.5px] font-semibold">Cost per meal: today vs Circles</p>
              <span className="pill pill-mint !text-[9px]">−{Math.round((1 - m.deliveryCostPerMeal / m.deliveryCostPerMealBaseline) * 100)}%</span>
            </div>
            <div className="mt-5 space-y-5">
              {[
                { label: "Today · on-demand, per student", value: m.deliveryCostPerMealBaseline, tone: "bg-[var(--color-rose)]" },
                { label: `Circles · ${adoption}% adoption`, value: m.deliveryCostPerMeal, tone: "gradient-brand" },
              ].map((b) => (
                <div key={b.label}>
                  <div className="mb-1.5 flex items-baseline justify-between text-[11px]">
                    <span className="text-[var(--color-soft)]">{b.label}</span>
                    <span className="tabular font-bold">₹{b.value.toFixed(1)}</span>
                  </div>
                  <div className="h-2.5 overflow-hidden rounded-full bg-white/8">
                    <div className={`bar-fill h-full rounded-full ${b.tone}`} style={{ width: `${(b.value / 60) * 100}%` }} />
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-6 grid gap-4 sm:grid-cols-3">
              {[
                { k: "Meals served / day", v: Math.round(m.mealsPerDay * (1 - adoption / 100) + m.mealsPerDay * (adoption / 100) * ASSUMPTIONS.frequencyLift) },
                { k: "Orders / day", v: Math.round(m.ordersPerDay) },
                { k: "Trips coalesced", v: `${Math.round(m.coalescing * 100)}%` },
              ].map((x) => (
                <div key={x.k} className="rounded-xl bg-white/4 p-3">
                  <p className="text-[9.5px] uppercase tracking-[0.12em] text-[var(--color-faint)]">{x.k}</p>
                  <p className="tabular mt-1 text-[18px] font-bold">{x.v}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="panel p-5">
              <p className="text-[12.5px] font-semibold">What the student gets</p>
              <div className="mt-3 space-y-2 text-[11px]">
                {[
                  ["Delivery fee", "₹59 → ₹9", true],
                  ["Meals eaten per month", "8 → 11", true],
                  ["Late-night availability", "expands to 10:30 PM", true],
                  ["Group coordination", "removed entirely", true],
                  ["Food temperature", "one 9 km trip, not three", true],
                ].map(([k, v, good]) => (
                  <div key={k as string} className="flex items-center justify-between">
                    <span className="text-[var(--color-soft)]">{k}</span>
                    <span className={`font-semibold ${good ? "text-[var(--color-mint)]" : ""}`}>{v}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="panel p-5">
              <p className="text-[12.5px] font-semibold">Why Swiggy wins</p>
              <div className="mt-3 space-y-2 text-[11px]">
                {[
                  ["Frequency", "+38% meals / campus"],
                  ["Basket", "₹178 → ₹486 per order"],
                  ["Rider cost", "₹55 → ₹15.1 per order"],
                  ["New supply", "campus counters = zero capex"],
                  ["Defensibility", "circles + MCP data moat"],
                ].map(([k, v]) => (
                  <div key={k} className="flex items-center justify-between">
                    <span className="text-[var(--color-soft)]">{k}</span>
                    <span className="font-semibold">{v}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="panel p-5">
            <p className="text-[12.5px] font-semibold">Evidence base</p>
            <p className="mt-1 text-[10.5px] text-[var(--color-faint)]">
              Primary: n={SURVEY.n} across {SURVEY.campuses} campuses. Secondary: Swiggy FY25 annual report, Q4 FY25
              results, Swiggy MCP builder docs. Full links in <Link href="/docs" className="underline">How it works</Link>.
            </p>
            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {SURVEY.findings.map((f) => (
                <div key={f.label} className="rounded-lg bg-white/4 p-2.5">
                  <p className="tabular text-[18px] font-bold text-[var(--color-brand2)]">{f.stat}%</p>
                  <p className="mt-0.5 line-clamp-2 text-[9px] leading-snug text-[var(--color-faint)]">{f.label}</p>
                </div>
              ))}
            </div>
            <p className="mt-3 text-[9.5px] leading-relaxed text-[var(--color-faint)]">
              Model output is illustrative, not Swiggy guidance. Swiggy figures are company-reported. Internal costs are
              assumptions the pilot replaces with measured data in week 4.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

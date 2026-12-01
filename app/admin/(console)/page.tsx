"use client";

// Admin overview: KPIs, 7-day chart, stage funnel, hub load, fee tiers,
// business-impact model, and the demo controls (reset data).

import { useState } from "react";
import { BarChart, DonutChart, Funnel, HBar } from "@/components/charts";
import { KPI } from "@/components/admin-ui";
import { Badge, Button, LiveBadge } from "@/components/ui";
import { api, useLive, useToast } from "@/lib/client";
import { inr, inrShort } from "@/lib/fmt";
import { modelCampus } from "@/lib/pricing";
import type { AdminStats } from "@/lib/types";

export default function AdminOverview() {
  const { data, loading } = useLive<{ stats: AdminStats; runtime: { db: string; email: string; mcp: string } }>("/api/admin/stats", 4000);
  const { push } = useToast();
  const [busy, setBusy] = useState(false);
  const [adoption, setAdoption] = useState(0.35);

  const s = data?.stats;
  const model = modelCampus({ campuses: 500, mealsPerDay: 620, adoption });

  const reset = async () => {
    setBusy(true);
    try {
      await api("/api/admin/reset", { method: "POST" });
      push("Demo data reset — fresh live seeds planted 🌱", "ok");
    } finally {
      setBusy(false);
    }
  };

  if (loading || !s) {
    return <div className="grid gap-3 sm:grid-cols-4">{Array.from({ length: 8 }).map((_, i) => <div key={i} className="skeleton h-24 rounded-2xl" />)}</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <LiveBadge label="REALTIME" />
          <h1 className="font-display text-2xl font-semibold text-white">Platform overview</h1>
        </div>
        <Button variant="dark" size="sm" onClick={reset} disabled={busy}>
          ↺ Reset demo data
        </Button>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <KPI label="GMV (all orders)" value={inr(s.gmv)} tone="orange" sub={`${s.orders} orders · ${s.deliveredOrders} delivered`} />
        <KPI label="Live orders" value={String(s.activeOrders)} tone="sky" sub="state machine advancing" />
        <KPI label="Avg delivery fee" value={inr(s.avgFee)} sub={`vs ₹59-129 solo market rate`} />
        <KPI label="Avg saved / order" value={inr(s.avgSaved)} tone="mint" sub="circle vs solo comparison" />
        <KPI label="Users stored" value={String(s.users)} sub="scrypt-hashed in DB" />
        <KPI label="Emails out" value={String(s.outbox.total)} sub={`${s.outbox.real} real · ${s.outbox.simulated} simulated${s.outbox.failed ? ` · ${s.outbox.failed} failed` : ""}`} />
        <KPI label="Rider trips saved" value={String(s.ops.deliveriesSaved)} tone="mint" sub="meals delivered per van run" />
        <KPI label="Cost / order" value={`₹${s.ops.soloPerOrder} → ₹${s.ops.batchPerOrder}`} tone="mint" sub={`${Math.round((1 - s.ops.batchPerOrder / s.ops.soloPerOrder) * 100)}% cheaper`} />
      </div>

      {/* Charts */}
      <div className="grid gap-3 lg:grid-cols-2">
        <div className="card p-5">
          <h2 className="text-sm font-bold text-zinc-100">Orders — last 7 days</h2>
          <div className="mt-4">
            <BarChart data={s.perDay.map((d) => ({ label: d.date, value: d.orders, hint: inrShort(d.gmv) }))} />
          </div>
          <div className="mt-2 text-[10px] text-zinc-600">Hover a bar for GMV. Seeded history + your live orders.</div>
        </div>
        <div className="card p-5">
          <h2 className="text-sm font-bold text-zinc-100">Live pipeline</h2>
          <div className="mt-4">
            <Funnel rows={s.stageFunnel.map((f) => ({ title: f.title, icon: "●", count: f.count }))} />
          </div>
        </div>
        <div className="card p-5">
          <h2 className="text-sm font-bold text-zinc-100">Hub load</h2>
          <div className="mt-4">
            <HBar rows={s.hubLoad.map((h) => ({ label: h.name, value: h.orders }))} />
          </div>
        </div>
        <div className="card p-5">
          <h2 className="text-sm font-bold text-zinc-100">Fee tiers won by users</h2>
          <div className="mt-4">
            <DonutChart
              segments={s.feeTiers.map((t, i) => ({
                label: t.label,
                value: t.count,
                color: ["#fc8019", "#e06700", "#8a5a20", "#5c5034"][i] ?? "#555",
              }))}
            />
          </div>
        </div>
      </div>

      {/* Top kitchens */}
      <div className="card p-5">
        <h2 className="text-sm font-bold text-zinc-100">Kitchen performance (batch revenue)</h2>
        <div className="mt-4">
          <HBar rows={s.topKitchens.slice(0, 6).map((k) => ({ label: k.name, value: Math.round(k.gmv) }))} unit="₹" />
        </div>
      </div>

      {/* Business impact model */}
      <div className="card p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-sm font-bold text-zinc-100">Scale model — 500 campuses × 620 meals/day</h2>
          <div className="flex items-center gap-2">
            <span className="text-xs text-zinc-500">Circles adoption</span>
            {[0.2, 0.35, 0.5].map((a) => (
              <button
                key={a}
                onClick={() => setAdoption(a)}
                className={`rounded-lg border px-2.5 py-1 text-[11px] font-bold ${adoption === a ? "border-swiggy/60 bg-swiggy/15 text-swiggy" : "border-line text-zinc-400"}`}
              >
                {Math.round(a * 100)}%
              </button>
            ))}
          </div>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-4">
          <KPI label="Gov value / year" value={`${model.govTotalCr} Cr`} tone="orange" sub={`${Math.round(model.govUplift * 100)}% uplift vs baseline`} />
          <KPI label="Delivery cost / meal" value={`₹${model.deliveryCostPerMealBaseline.toFixed(0)} → ₹${model.deliveryCostPerMeal.toFixed(1)}`} tone="mint" />
          <KPI label="Rider trips saved / day" value={String(model.deliveriesSavedPerDay)} tone="mint" sub="per campus" />
          <KPI label="Coverage uplift" value={`+${Math.round(model.coverageUplift * 100)}%`} tone="sky" sub="meals served incl. remote hubs" />
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          <Badge tone="orange">{Math.round(model.coalescing * 100)}% of meals coalesce into van batches</Badge>
          <Badge tone="mint">₹{inrShort(model.savingsTotalYear).replace("₹", "")} delivery cost saved / year</Badge>
        </div>
      </div>
    </div>
  );
}

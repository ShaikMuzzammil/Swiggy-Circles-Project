"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useLive } from "@/lib/useLive";
import { StatusPill, Progress } from "@/components/ui";
import { inr, clock } from "@/lib/format";

interface Stats {
  at: string;
  totals: {
    orders: number;
    active: number;
    ready: number;
    gmv: number;
    saved: number;
    meals: number;
    avgBasket: number;
    students: number;
    emails: number;
    realEmails: number;
  };
  stageCounts: number[];
  byKitchen: { id: string; name: string; orders: number; items: number; revenue: number; rating: number; eta: number }[];
  topDishes: { name: string; qty: number; revenue: number; kitchen: string }[];
  buckets: { label: string; orders: number }[];
  dropPoints: { id: string; name: string; active: number; capacity: number; walkMins: number }[];
  recent: { id: string; code: string; stage: string; stageIndex: number; total: number; headcount: number; saved: number; dropPoint: string; at: string; kitchens: number }[];
}

const STAGE_LABELS = ["Placed", "Batching", "Cooking", "Rider", "Picked up", "En route", "At hub", "Ready"];

export default function AdminPage() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [error, setError] = useState("");
  const { orders, connected, at } = useLive("all");

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/stats");
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error ?? "stats failed");
      setStats(json);
      setError("");
    } catch {
      setError("Analytics endpoint unavailable — showing the live stream only.");
    }
  }, []);

  useEffect(() => {
    load();
    const t = setInterval(load, 6000);
    return () => clearInterval(t);
  }, [load]);

  function exportJson() {
    if (!stats) return;
    const blob = new Blob([JSON.stringify({ ...stats, liveOrders: orders }, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `circles-analytics-${new Date().toISOString().slice(0, 16)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const peak = Math.max(1, ...(stats?.buckets.map((b) => b.orders) ?? [1]));
  const maxKitchen = Math.max(1, ...(stats?.byKitchen.map((k) => k.revenue) ?? [1]));

  return (
    <div className="mx-auto w-full max-w-[1280px] px-4 pb-24 pt-6 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="pill pill-violet">Platform console</span>
            <span className={`pill ${connected ? "pill-mint" : ""}`}>
              <span className={`h-1.5 w-1.5 rounded-full ${connected ? "bg-[var(--color-mint)]" : "bg-white/30"}`} />
              {connected ? "SSE connected" : "reconnecting"}
            </span>
            <span className="pill">admin view</span>
          </div>
          <h1 className="mt-3 text-[30px] font-bold tracking-[-0.045em]">Every circle, one control room.</h1>
          <p className="mt-1 max-w-2xl text-[12.5px] text-[var(--color-soft)]">
            Live demand, kitchen load, batch economics and funnel health — computed from the same store the student app
            writes to.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={exportJson} className="btn btn-ghost btn-sm" disabled={!stats}>
            ↓ Export analytics
          </button>
          <Link href="/ops" className="btn btn-primary btn-sm">
            Ops wall →
          </Link>
        </div>
      </div>

      {error && <p className="mt-3 rounded-xl border border-[var(--color-rose)]/30 bg-[var(--color-rose)]/8 px-3 py-2 text-[11px] text-[var(--color-rose)]">{error}</p>}

      {/* KPIs */}
      <div className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
        {[
          { k: "Live orders", v: stats?.totals.active ?? orders.filter((o) => o.stage !== "READY").length, n: `${stats?.totals.ready ?? 0} completed` },
          { k: "GMV", v: inr(stats?.totals.gmv ?? 0), n: "all batches" },
          { k: "Meals moved", v: stats?.totals.meals ?? 0, n: "items, not orders" },
          { k: "Avg basket", v: inr(stats?.totals.avgBasket ?? 0), n: "per kitchen run" },
          { k: "Fees saved", v: inr(stats?.totals.saved ?? 0), n: "vs solo delivery" },
          { k: "Students", v: stats?.totals.students ?? 0, n: `${stats?.totals.emails ?? 0} emails` },
        ].map((s) => (
          <div key={s.k} className="panel p-3">
            <p className="text-[9px] uppercase tracking-[0.14em] text-[var(--color-faint)]">{s.k}</p>
            <p className="tabular mt-1 text-[19px] font-bold leading-none tracking-[-0.03em]">{s.v}</p>
            <p className="mt-1 text-[9px] text-[var(--color-faint)]">{s.n}</p>
          </div>
        ))}
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-[1.55fr_1fr]">
        {/* volume */}
        <div className="panel p-5">
          <div className="flex items-end justify-between">
            <div>
              <p className="text-[12px] font-semibold">Order volume</p>
              <p className="text-[10px] text-[var(--color-faint)]">20-minute buckets · demo clock runs at 8×</p>
            </div>
            <span className="text-[10px] text-[var(--color-faint)]">peak {peak}/bucket</span>
          </div>
          <div className="mt-4 flex h-[150px] items-end gap-1.5">
            {(stats?.buckets ?? []).map((b, i) => (
              <div key={i} className="group flex flex-1 flex-col items-center justify-end gap-1">
                <span className="text-[8.5px] text-[var(--color-faint)] opacity-0 transition group-hover:opacity-100">{b.orders}</span>
                <div
                  className="w-full rounded-t bg-gradient-to-t from-[var(--color-brand)]/25 to-[var(--color-brand)] transition-all"
                  style={{ height: `${Math.max(6, (b.orders / peak) * 120)}px` }}
                />
                <span className="text-[8px] text-[var(--color-faint)]">{i % 2 === 0 ? b.label : ""}</span>
              </div>
            ))}
            {!stats && <p className="m-auto text-[11px] text-[var(--color-faint)]">Loading series…</p>}
          </div>
          <div className="mt-3 grid grid-cols-3 gap-2 border-t border-white/8 pt-3 text-[10px]">
            <div>
              <p className="text-[var(--color-faint)]">Real emails sent</p>
              <p className="tabular font-semibold">{stats?.totals.realEmails ?? 0}</p>
            </div>
            <div>
              <p className="text-[var(--color-faint)]">Simulated emails</p>
              <p className="tabular font-semibold">{(stats?.totals.emails ?? 0) - (stats?.totals.realEmails ?? 0)}</p>
            </div>
            <div>
              <p className="text-[var(--color-faint)]">Last sync</p>
              <p className="tabular font-semibold">{at ? clock(at) : "—"}</p>
            </div>
          </div>
        </div>

        {/* funnel */}
        <div className="panel p-5">
          <p className="text-[12px] font-semibold">Order funnel</p>
          <p className="text-[10px] text-[var(--color-faint)]">Server-derived stage, refreshed live</p>
          <div className="mt-3 space-y-2">
            {STAGE_LABELS.map((label, i) => {
              const v = stats?.stageCounts[i] ?? orders.filter((o) => o.stageIndex === i).length;
              const max = Math.max(1, ...(stats?.stageCounts ?? [1]));
              return (
                <div key={label}>
                  <div className="flex items-center justify-between text-[10px]">
                    <span className="text-[var(--color-soft)]">{label}</span>
                    <span className="tabular text-[var(--color-faint)]">{v}</span>
                  </div>
                  <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-white/6">
                    <div
                      className={`h-full rounded-full ${i >= 6 ? "bg-[var(--color-mint)]" : i >= 3 ? "bg-[var(--color-violet)]" : "gradient-brand"}`}
                      style={{ width: `${(v / max) * 100}%`, transition: "width .5s ease" }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-[1.55fr_1fr]">
        {/* kitchens */}
        <div className="panel overflow-hidden">
          <div className="flex items-center justify-between border-b border-white/8 px-5 py-3">
            <div>
              <p className="text-[12px] font-semibold">Kitchen performance</p>
              <p className="text-[10px] text-[var(--color-faint)]">{stats?.byKitchen.length ?? 12} kitchens on the roster</p>
            </div>
            <Link href="/store" className="text-[10px] text-[var(--color-brand2)] hover:underline">
              open catalogue →
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-[11px]">
              <thead>
                <tr className="border-b border-white/6 text-left text-[9px] uppercase tracking-[0.1em] text-[var(--color-faint)]">
                  <th className="px-4 py-2 font-medium">Kitchen</th>
                  <th className="px-2 py-2 font-medium">Rating</th>
                  <th className="px-2 py-2 font-medium">Batch</th>
                  <th className="px-2 py-2 text-right font-medium">Runs</th>
                  <th className="px-2 py-2 text-right font-medium">Items</th>
                  <th className="px-4 py-2 text-right font-medium">Revenue</th>
                </tr>
              </thead>
              <tbody>
                {(stats?.byKitchen ?? []).slice(0, 8).map((k) => (
                  <tr key={k.id} className="border-b border-white/4 last:border-0">
                    <td className="px-4 py-2">
                      <p className="font-medium">{k.name}</p>
                      <div className="mt-1 h-1 w-24 overflow-hidden rounded-full bg-white/6">
                        <div className="h-full rounded-full bg-[var(--color-brand)]/70" style={{ width: `${(k.revenue / maxKitchen) * 100}%` }} />
                      </div>
                    </td>
                    <td className="px-2 py-2 text-[var(--color-mint)]">★ {k.rating}</td>
                    <td className="px-2 py-2 text-[var(--color-soft)]">{k.eta}m</td>
                    <td className="tabular px-2 py-2 text-right">{k.orders}</td>
                    <td className="tabular px-2 py-2 text-right">{k.items}</td>
                    <td className="tabular px-4 py-2 text-right font-semibold">{inr(k.revenue)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!stats && <p className="p-6 text-center text-[11px] text-[var(--color-faint)]">Loading kitchens…</p>}
          </div>
        </div>

        <div className="space-y-4">
          {/* hub load */}
          <div className="panel p-5">
            <p className="text-[12px] font-semibold">Drop-point load</p>
            <p className="text-[10px] text-[var(--color-faint)]">Capacity is a hard per-batch limit</p>
            <div className="mt-3 space-y-3">
              {(stats?.dropPoints ?? []).map((d) => (
                <div key={d.id}>
                  <div className="flex items-center justify-between text-[10.5px]">
                    <span className="truncate text-[var(--color-soft)]">{d.name.split("—")[0]}</span>
                    <span className="tabular text-[var(--color-faint)]">
                      {d.active}/{d.capacity}
                    </span>
                  </div>
                  <div className="mt-1">
                    <Progress value={d.active} max={d.capacity} tone={d.active / d.capacity > 0.8 ? "brand" : "mint"} height={5} />
                  </div>
                  <p className="mt-0.5 text-[8.5px] text-[var(--color-faint)]">{d.walkMins} min walk from Block C</p>
                </div>
              ))}
            </div>
          </div>

          {/* top dishes */}
          <div className="panel p-5">
            <p className="text-[12px] font-semibold">Most-ordered dishes</p>
            <div className="mt-2 space-y-1.5">
              {(stats?.topDishes ?? []).slice(0, 5).map((d, i) => (
                <div key={d.name} className="flex items-center gap-2 text-[10.5px]">
                  <span className="mono w-3 text-[9px] text-[var(--color-faint)]">{i + 1}</span>
                  <span className="min-w-0 flex-1 truncate">{d.name}</span>
                  <span className="tabular text-[var(--color-faint)]">{d.qty}×</span>
                  <span className="tabular w-12 text-right font-medium">{inr(d.revenue)}</span>
                </div>
              ))}
              {!stats && <p className="text-[10.5px] text-[var(--color-faint)]">Loading…</p>}
            </div>
          </div>
        </div>
      </div>

      {/* live feed */}
      <div className="panel mt-4 overflow-hidden">
        <div className="flex items-center justify-between border-b border-white/8 px-5 py-3">
          <div className="flex items-center gap-2">
            <span className="live-dot" />
            <p className="text-[12px] font-semibold">Live order feed</p>
            <span className="pill !py-0 !text-[9px]">{orders.length} in window</span>
          </div>
          <Link href="/ops" className="text-[10px] text-[var(--color-brand2)] hover:underline">
            open the ops wall →
          </Link>
        </div>
        <div className="divide-y divide-white/5">
          {(orders.length ? orders : []).slice(0, 8).map((o) => (
            <Link key={o.id} href={`/track?id=${o.id}`} className="flex flex-wrap items-center gap-3 px-5 py-2.5 hover:bg-white/3">
              <span className="mono text-[9.5px] text-[var(--color-faint)]">{o.code}</span>
              <StatusPill stage={o.stage} />
              <span className="text-[11px] text-[var(--color-soft)]">
                {o.restaurantIds.length} kitchens · {o.itemCount} dishes · {o.headcount} people
              </span>
              <span className="ml-auto text-[9.5px] text-[var(--color-faint)]">{clock(o.createdAt)}</span>
              <span className="tabular w-14 text-right text-[11px] font-semibold">{inr(o.total)}</span>
            </Link>
          ))}
          {orders.length === 0 && <p className="px-5 py-6 text-center text-[11px] text-[var(--color-faint)]">No orders in the stream yet.</p>}
        </div>
      </div>

      <p className="mt-4 text-[9.5px] text-[var(--color-faint)]">
        Admin console is part of the student prototype — a simulated campus deployment, not a Swiggy production system.
      </p>
    </div>
  );
}

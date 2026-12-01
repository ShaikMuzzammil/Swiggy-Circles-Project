"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useLive } from "@/lib/useLive";
import { MapLive } from "@/components/MapLive";
import { STAGES } from "@/lib/orders";
import { Progress, StatusPill } from "@/components/ui";
import { clock, inr } from "@/lib/format";

export default function OpsPage() {
  const { orders, ops, connected, at } = useLive("all");
  const [stage, setStage] = useState<string>("ALL");
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const selected = orders.find((o) => o.id === selectedId) ?? orders[0] ?? null;

  const visible = useMemo(
    () => (stage === "ALL" ? orders : orders.filter((o) => o.stage === stage)),
    [orders, stage]
  );

  const prepList = useMemo(() => {
    const map = new Map<string, { name: string; qty: number; restaurant: string }>();
    for (const o of orders.filter((x) => ["PLACED", "BATCHING", "COOKING"].includes(x.stage))) {
      for (const l of o.lines) {
        const cur = map.get(l.itemId) ?? { name: l.name, qty: 0, restaurant: l.restaurantName };
        cur.qty += l.qty;
        map.set(l.itemId, cur);
      }
    }
    return [...map.values()].sort((a, b) => b.qty - a.qty).slice(0, 7);
  }, [orders]);

  const kpis = [
    { k: "Live orders", v: ops?.active ?? 0, n: `${ops?.ready ?? 0} ready at counters`, tone: "brand" },
    { k: "Riders on batch", v: ops?.riders ?? 0, n: `${ops?.bags ?? 0} bags in one run`, tone: "ink" },
    { k: "GOV today", v: inr(ops?.gov ?? 0), n: "all circles on this campus", tone: "ink" },
    { k: "Saved by students", v: inr(ops?.saved ?? 0), n: "vs ordering alone", tone: "mint" },
    { k: "Trips avoided", v: ops?.soloTripsAvoided ?? 0, n: "solo rider trips not taken", tone: "violet" },
  ];

  return (
    <div className="mx-auto w-full max-w-[1240px] px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="pill pill-brand">ops console</span>
            <span className={`pill !text-[10px] ${connected ? "pill-mint" : ""}`}>
              <span className={`h-1.5 w-1.5 rounded-full ${connected ? "bg-[var(--color-mint)] live-dot" : "bg-white/30"}`} />
              {connected ? "SSE connected" : "reconnecting"}
            </span>
            {at && <span className="mono text-[10px] text-[var(--color-faint)]">frame {clock(at)}</span>}
          </div>
          <h1 className="mt-2 text-[32px] font-bold tracking-[-0.045em]">The campus, live.</h1>
          <p className="mt-1.5 max-w-2xl text-[13px] text-[var(--color-soft)]">
            Every order in the prototype database, streaming to this wall. This is the screen a Swiggy city ops lead
            would watch during the 1 PM hostel rush.
          </p>
        </div>
        <div className="flex gap-2">
          <Link href="/mailbox" className="btn btn-ghost btn-sm">Email outbox</Link>
          <Link href="/impact" className="btn btn-ghost btn-sm">Impact model</Link>
        </div>
      </div>

      {/* KPIs */}
      <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
        {kpis.map((k) => (
          <div key={k.k} className="panel p-4">
            <p className="text-[10px] uppercase tracking-[0.14em] text-[var(--color-faint)]">{k.k}</p>
            <p
              className={`tabular mt-2 text-[26px] font-bold leading-none tracking-[-0.04em] ${
                k.tone === "brand" ? "text-[var(--color-brand2)]" : k.tone === "mint" ? "text-[var(--color-mint)]" : k.tone === "violet" ? "text-[var(--color-violet)]" : "text-white"
              }`}
            >
              {k.v}
            </p>
            <p className="mt-1.5 text-[10px] leading-snug text-[var(--color-faint)]">{k.n}</p>
          </div>
        ))}
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-[1.4fr_0.6fr]">
        <div className="space-y-5">
          {/* live map */}
          <div className="panel p-3">
            <div className="mb-2 flex items-center justify-between px-1">
              <p className="text-[12px] font-semibold">Fleet view · Chennai corridor</p>
              <span className="pill !text-[9px]">{ops?.active ?? 0} active batches</span>
            </div>
            <MapLive
              order={selected}
              height={320}
              riders={orders
                .filter((o) => o.stage !== "READY" && !o.cancelledAt)
                .map((o) => ({ id: o.id, name: o.rider.name, lat: o.riderLat, lng: o.riderLng, stage: o.stage }))}
            />
          </div>

          {/* orders table */}
          <div className="panel overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/8 px-4 py-3">
              <p className="text-[12.5px] font-semibold">Order board</p>
              <div className="no-scrollbar flex gap-1 overflow-x-auto">
                {["ALL", ...STAGES.map((s) => s.key)].map((s) => (
                  <button
                    key={s}
                    onClick={() => setStage(s)}
                    className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-medium transition ${
                      stage === s ? "bg-white/12 text-white" : "text-[var(--color-faint)] hover:text-white"
                    }`}
                  >
                    {s === "ALL" ? "All" : s.replace("_", " ").toLowerCase()}
                  </button>
                ))}
              </div>
            </div>
            <div className="divide-y divide-white/6">
              {visible.map((o) => (
                <button
                  key={o.id}
                  onClick={() => setSelectedId(o.id)}
                  className={`flex w-full items-center gap-3 px-4 py-3 text-left transition hover:bg-white/4 ${
                    selected?.id === o.id ? "bg-white/4" : ""
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <p className="truncate text-[12px] font-semibold">{o.userName}</p>
                      <span className="mono shrink-0 text-[9px] text-[var(--color-faint)]">{o.id.slice(-12)}</span>
                    </div>
                    <p className="mt-0.5 truncate text-[10px] text-[var(--color-faint)]">
                      {o.dropPointName.split("—")[0].trim()} · {o.headcount} students · {o.itemCount} dishes · {o.rider.name}
                    </p>
                    <div className="mt-1.5 max-w-[220px]">
                      <Progress value={o.progress} max={1} height={3} tone={o.stage === "READY" ? "mint" : "brand"} />
                    </div>
                  </div>
                  <div className="hidden w-24 shrink-0 sm:block">
                    <StatusPill stage={o.stage} />
                  </div>
                  <div className="w-16 shrink-0 text-right">
                    <p className="tabular text-[11.5px] font-semibold">{inr(o.total)}</p>
                    <p className="text-[9px] text-[var(--color-faint)]">{o.stage === "READY" ? "ready" : `${o.minutesLeft}m`}</p>
                  </div>
                  <div className="hidden w-20 shrink-0 text-right sm:block">
                    <p className="tabular text-[10px] text-[var(--color-mint)]">{inr(o.collected)}</p>
                    <p className="text-[9px] text-[var(--color-faint)]">collected</p>
                  </div>
                </button>
              ))}
              {visible.length === 0 && (
                <p className="px-4 py-10 text-center text-[11.5px] text-[var(--color-faint)]">Nothing in this stage right now.</p>
              )}
            </div>
          </div>
        </div>

        <div className="space-y-4">
          {/* hub load */}
          <div className="panel p-4">
            <p className="text-[12px] font-semibold">Drop point load</p>
            <div className="mt-3 space-y-3">
              {(ops?.hubLoad ?? []).map((h) => (
                <div key={h.id}>
                  <div className="flex items-baseline justify-between text-[10.5px]">
                    <span className="truncate pr-2 text-[var(--color-soft)]">{h.name.split("—")[0].trim()}</span>
                    <span className="tabular shrink-0 font-semibold">{h.orders}/{h.capacity}</span>
                  </div>
                  <div className="mt-1">
                    <Progress value={h.orders} max={h.capacity} height={5} tone={h.orders / h.capacity > 0.7 ? "brand" : "mint"} />
                  </div>
                </div>
              ))}
            </div>
            <p className="mt-3 text-[9.5px] leading-relaxed text-[var(--color-faint)]">
              Capacity is per 15-minute window. Counters are staffed by the partner; Circles pays ₹7–8 per order handled.
            </p>
          </div>

          {/* prep list */}
          <div className="panel p-4">
            <div className="flex items-center justify-between">
              <p className="text-[12px] font-semibold">Kitchen prep list</p>
              <span className="pill pill-brand !text-[9px]">coalesced</span>
            </div>
            <p className="mt-1 text-[10px] text-[var(--color-faint)]">All carts not yet cooked, summed into one pass.</p>
            <div className="mt-3 space-y-1.5">
              {prepList.map((p) => (
                <div key={p.name} className="flex items-center gap-2 rounded-lg bg-white/4 px-2.5 py-1.5">
                  <span className="tabular w-6 text-[11px] font-bold text-[var(--color-brand2)]">{p.qty}×</span>
                  <span className="min-w-0 flex-1 truncate text-[10.5px]">{p.name}</span>
                  <span className="truncate text-[9px] text-[var(--color-faint)]">{p.restaurant.split(" ")[0]}</span>
                </div>
              ))}
              {prepList.length === 0 && <p className="text-[10.5px] text-[var(--color-faint)]">All caught up — no carts waiting.</p>}
            </div>
          </div>

          {/* selected order */}
          {selected && (
            <div className="panel p-4">
              <div className="flex items-center justify-between">
                <p className="text-[12px] font-semibold">Selected batch</p>
                <StatusPill stage={selected.stage} />
              </div>
              <p className="mt-1 mono text-[9.5px] text-[var(--color-faint)]">{selected.id}</p>
              <div className="mt-3 space-y-1.5 text-[10.5px]">
                {selected.payments.map((p) => (
                  <div key={p.memberId} className="flex items-center justify-between">
                    <span className="text-[var(--color-soft)]">{p.name}</span>
                    <span className={p.status === "paid" ? "text-[var(--color-mint)]" : "text-[var(--color-rose)]"}>
                      {p.status} · {inr(p.amount)}
                    </span>
                  </div>
                ))}
              </div>
              <div className="mt-3 flex gap-2">
                <Link href={`/track?id=${selected.id}`} className="btn btn-ghost btn-sm flex-1">Open tracker</Link>
                <span className="pill !text-[9px]">{selected.rider.name.split(" ")[0]}</span>
              </div>
            </div>
          )}

          <div className="panel p-4">
            <p className="text-[11px] font-semibold">Why this console matters</p>
            <p className="mt-1.5 text-[10.5px] leading-relaxed text-[var(--color-soft)]">
              Batching only works if ops can see the batch. One screen shows the fleet, the counters, the prep list and
              the money — the same data the MCP order tools expose to the rider app.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

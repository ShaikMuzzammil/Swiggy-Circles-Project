"use client";

// Three operational views over the same live data: the kitchen's batch prep
// list, the van driver's route sheet, and the hub manager's counter + runner
// assignment. This is the "fulfilment experience" the brief asks to show.

import { Badge, Card, LiveBadge, Stat } from "@/components/ui";
import { useLive } from "@/lib/client";
import { timeHM } from "@/lib/fmt";
import type { PublicOrder } from "@/lib/types";

export default function OpsPage() {
  const { data, loading } = useLive<{ orders: PublicOrder[] }>("/api/admin/orders", 3000);
  const orders = data?.orders ?? [];
  const live = orders.filter((o) => o.stage !== "DELIVERED");

  // Kitchen view: group live lines by restaurant before the cutoff.
  const byKitchen = new Map<string, { name: string; qty: number; orders: number; ready: boolean }>();
  for (const o of live) {
    for (const l of o.lines) {
      const cur = byKitchen.get(l.restaurantId) ?? { name: l.restaurantName, qty: 0, orders: 0, ready: o.stage !== "PLACED" };
      cur.qty += l.qty;
      cur.orders += 1;
      byKitchen.set(l.restaurantId, cur);
    }
  }

  // Driver view: vans en route or loading, grouped by hub.
  const byHub = new Map<string, PublicOrder[]>();
  for (const o of live) {
    const arr = byHub.get(o.hubName) ?? [];
    arr.push(o);
    byHub.set(o.hubName, arr);
  }

  // Hub manager: arrivals + pickups + runner legs.
  const atHub = live.filter((o) => o.stage === "AT_HUB");
  const runnerLegs = live.filter((o) => o.stage === "OUT_FOR_DELIVERY");

  if (loading) {
    return <div className="grid gap-3 lg:grid-cols-3">{Array.from({ length: 3 }).map((_, i) => <div key={i} className="skeleton h-64 rounded-2xl" />)}</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <LiveBadge label="REALTIME" />
        <h1 className="font-display text-2xl font-semibold text-white">Operations views</h1>
        <span className="text-xs text-zinc-500">the same live data the students see — one source of truth</span>
      </div>

      <div className="grid gap-3 lg:grid-cols-3">
        {/* Kitchen */}
        <Card className="p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-zinc-100">👨‍🍳 Kitchen prep list</h2>
            <Badge tone="orange">batch cooking</Badge>
          </div>
          <p className="mt-1 text-[11px] text-zinc-500">One consolidated ticket per kitchen — not 30 separate orders.</p>
          <div className="mt-4 space-y-2">
            {[...byKitchen.entries()].map(([rid, k]) => (
              <div key={rid} className="rounded-xl border border-line bg-surface2 p-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-zinc-100">{k.name}</span>
                  <span className="stat-num rounded-lg bg-swiggy/15 px-2 py-0.5 text-xs font-extrabold text-swiggy">{k.qty} items</span>
                </div>
                <div className="mt-1 text-[10px] text-zinc-600">from {k.orders} order lines · {k.ready ? "accepted ✓" : "awaiting accept"}</div>
              </div>
            ))}
            {byKitchen.size === 0 && <div className="py-6 text-center text-xs text-zinc-600">No live batch — reset demo data.</div>}
          </div>
        </Card>

        {/* Driver */}
        <Card className="p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-zinc-100">🚐 Van driver route sheet</h2>
            <Badge tone="sky">city → hubs</Badge>
          </div>
          <p className="mt-1 text-[11px] text-zinc-500">Multi-stop: kitchen cluster pickup, then one drop per hub.</p>
          <div className="mt-4 space-y-3">
            {[...byHub.entries()].map(([hub, os]) => {
              const van = os[0];
              const enRoute = os.some((o) => o.stage === "DISPATCHED");
              return (
                <div key={hub} className="rounded-xl border border-line bg-surface2 p-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-zinc-100">{hub}</span>
                    <Badge tone={enRoute ? "orange" : "default"}>{enRoute ? "en route" : "loading"}</Badge>
                  </div>
                  <div className="mt-1 text-[10px] text-zinc-600">
                    {van.route.distanceKm} km · {van.route.durationMin} min · {os.length} orders ({os.reduce((s, o) => s + o.headcount, 0)} meals)
                  </div>
                  <div className="mt-1 text-[10px] text-zinc-500">arrive {timeHM(van.arriveISO)} · {van.rider.name} · {van.rider.vehicle}</div>
                </div>
              );
            })}
            {byHub.size === 0 && <div className="py-6 text-center text-xs text-zinc-600">No active runs.</div>}
          </div>
        </Card>

        {/* Hub manager */}
        <Card className="p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-zinc-100">📍 Hub manager</h2>
            <Badge tone="mint">counter + runners</Badge>
          </div>
          <p className="mt-1 text-[11px] text-zinc-500">Heated counter: hand out on OTP, assign runners for doorstep legs.</p>
          <div className="mt-4 grid grid-cols-2 gap-2">
            <Stat value={atHub.length} label="awaiting pickup" tone="orange" />
            <Stat value={runnerLegs.length} label="runner legs" tone="sky" />
          </div>
          <div className="mt-3 space-y-2">
            {atHub.map((o) => (
              <div key={o.id} className="flex items-center justify-between rounded-xl border border-line bg-surface2 p-3">
                <div>
                  <div className="text-xs font-bold text-zinc-100">{o.userName} · {o.itemCount} dishes</div>
                  <div className="text-[10px] text-zinc-600">{o.dropPointName}</div>
                </div>
                <span className="stat-num rounded-lg border border-swiggy/40 bg-swiggy/10 px-2 py-1 text-sm font-extrabold tracking-widest text-swiggy">{o.pickupCode}</span>
              </div>
            ))}
            {runnerLegs.map((o) => (
              <div key={o.id} className="flex items-center justify-between rounded-xl border border-sky-500/30 bg-sky-500/10 p-3">
                <div>
                  <div className="text-xs font-bold text-zinc-100">🛵 {o.userName} → {o.dropPointName}</div>
                  <div className="text-[10px] text-zinc-500">{o.runner?.name} · OTP {o.pickupCode}</div>
                </div>
                <span className="text-[10px] font-bold text-sky-300">{Math.round((o.van?.progress ?? 0) * 100)}%</span>
              </div>
            ))}
            {atHub.length === 0 && runnerLegs.length === 0 && <div className="py-6 text-center text-xs text-zinc-600">Counter clear.</div>}
          </div>
        </Card>
      </div>
    </div>
  );
}

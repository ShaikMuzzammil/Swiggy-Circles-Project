"use client";

// My orders: live cards with stage, fee saved, and one-tap tracking.

import Link from "next/link";
import { useState } from "react";
import { Badge, Button, Empty, Skeleton, LiveBadge } from "@/components/ui";
import { useLive } from "@/lib/client";
import { ago, inr, timeHM } from "@/lib/fmt";
import { STAGE_META } from "@/lib/types";
import type { PublicOrder } from "@/lib/types";

export default function OrdersPage() {
  const { data, loading } = useLive<{ orders: PublicOrder[] }>("/api/orders", 4000);
  const [filter, setFilter] = useState<"live" | "all">("live");

  const orders = (data?.orders ?? []).filter((o) => (filter === "all" ? true : o.stage !== "DELIVERED"));

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="font-display text-2xl font-semibold text-white">Your orders</h1>
        <div className="flex gap-1.5">
          {(["live", "all"] as const).map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`rounded-lg border px-3 py-1.5 text-[11px] font-bold ${filter === f ? "border-swiggy/60 bg-swiggy/15 text-swiggy" : "border-line text-zinc-400"}`}
            >
              {f === "live" ? "Live" : "All"}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-28" />
          ))}
        </div>
      ) : orders.length === 0 ? (
        <Empty
          icon="📦"
          title={filter === "live" ? "No live orders" : "No orders yet"}
          hint={filter === "live" ? "Delivered orders are under 'All'. Place a circle order to see live tracking." : "Join a circle, add items, and place your first batch order."}
        />
      ) : (
        <div className="space-y-3">
          {orders.map((o) => {
            const meta = STAGE_META[o.stage];
            const live = o.stage !== "DELIVERED";
            return (
              <Link key={o.id} href={`/orders/${o.id}`} className="card card-hover block p-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-xl">{meta.icon}</span>
                    <div>
                      <div className="text-sm font-bold text-zinc-100">{meta.title}</div>
                      <div className="text-xs text-zinc-500">
                        {o.id} · {o.windowLabel} · {ago(o.createdAt)}
                      </div>
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-1.5">
                    {live && <LiveBadge />}
                    <span className="stat-num text-sm font-bold text-white">{inr(o.total)}</span>
                  </div>
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-1.5">
                  <Badge tone="orange">🚐 {timeHM(o.arriveISO)}</Badge>
                  <Badge>{o.mode === "hub" ? "📍 hub pickup" : "🛵 doorstep"}</Badge>
                  <Badge tone="mint">saved {inr(o.saved)}</Badge>
                  <Badge>
                    {o.headcount} members · {o.itemCount} dishes
                  </Badge>
                  {o.collected < o.payments.length && <Badge tone="amber">{o.payments.length - o.collected} to settle</Badge>}
                </div>
                {live && (
                  <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/10">
                    <div className="h-full rounded-full bg-gradient-to-r from-swiggy to-amber-400 transition-all duration-700" style={{ width: `${o.progress}%` }} />
                  </div>
                )}
              </Link>
            );
          })}
        </div>
      )}

      <div className="pt-2">
        <Link href="/store">
          <Button variant="ghost">← Order again</Button>
        </Link>
      </div>
    </div>
  );
}

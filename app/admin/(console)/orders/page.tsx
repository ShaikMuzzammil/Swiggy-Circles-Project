"use client";

// Orders pipeline: live table with stage advance (fires the stage emails),
// payment status, hub, window — the control room for demos.

import Link from "next/link";
import { useState } from "react";
import { AdminTable, StagePill } from "@/components/admin-ui";
import { Badge, Button, LiveBadge, Sheet } from "@/components/ui";
import { api, useLive, useToast } from "@/lib/client";
import { ago, inr, timeHM } from "@/lib/fmt";
import { STAGE_ORDER } from "@/lib/types";
import type { PublicOrder } from "@/lib/types";

export default function AdminOrders() {
  const { data, loading } = useLive<{ orders: PublicOrder[] }>("/api/admin/orders", 3000);
  const { push } = useToast();
  const [detail, setDetail] = useState<PublicOrder | null>(null);
  const [busy, setBusy] = useState(false);
  const [filter, setFilter] = useState<"live" | "all">("live");

  const orders = (data?.orders ?? []).filter((o) => (filter === "all" ? true : o.stage !== "DELIVERED"));

  const advance = async (o: PublicOrder, dir: 1 | -1) => {
    if (dir === -1) return;
    const idx = STAGE_ORDER.indexOf(o.stage);
    let next = STAGE_ORDER[Math.min(STAGE_ORDER.length - 1, idx + 1)];
    if (next === "OUT_FOR_DELIVERY" && o.mode === "hub") next = "DELIVERED";
    setBusy(true);
    try {
      await api(`/api/orders/${o.id}`, { method: "PATCH", body: JSON.stringify({ stage: next }) });
      push(`${o.id} → ${next} (stage email queued)`, "ok");
    } catch (e) {
      push(e instanceof Error ? e.message : "failed", "err");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <LiveBadge label="REALTIME" />
          <h1 className="font-display text-2xl font-semibold text-white">Orders pipeline</h1>
        </div>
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
        <div className="space-y-2">{Array.from({ length: 4 }).map((_, i) => <div key={i} className="skeleton h-16 rounded-xl" />)}</div>
      ) : (
        <AdminTable head={["Order", "Customer", "Hub · mode", "Batch", "Total", "Payments", "Stage", ""]}>
          {orders.map((o) => (
            <tr key={o.id} className="hover:bg-white/[0.02]">
              <td className="px-4 py-3">
                <button onClick={() => setDetail(o)} className="font-mono text-xs font-bold text-swiggy">
                  {o.id}
                </button>
                <div className="mt-0.5 text-[10px] text-zinc-600">{ago(o.createdAt)}</div>
              </td>
              <td className="px-4 py-3">
                <div className="text-xs font-semibold text-zinc-200">{o.userName}</div>
                <div className="text-[10px] text-zinc-600">{o.email}</div>
              </td>
              <td className="px-4 py-3">
                <div className="text-xs text-zinc-300">{o.hubName}</div>
                <div className="mt-0.5 text-[10px] text-zinc-600">{o.mode === "hub" ? "📍 hub pickup" : "🛵 doorstep"}</div>
              </td>
              <td className="px-4 py-3">
                <div className="text-xs text-zinc-300">{o.windowLabel}</div>
                <div className="text-[10px] text-zinc-600">arrives {timeHM(o.arriveISO)}</div>
              </td>
              <td className="stat-num px-4 py-3 text-xs font-bold text-white">{inr(o.total)}</td>
              <td className="px-4 py-3">
                <Badge tone={o.collected === o.payments.length ? "mint" : "amber"}>
                  {o.collected}/{o.payments.length}
                </Badge>
              </td>
              <td className="px-4 py-3">
                <StagePill stage={o.stage} />
              </td>
              <td className="px-4 py-3 text-right">
                {o.stage !== "DELIVERED" && (
                  <Button size="sm" disabled={busy} onClick={() => advance(o, 1)}>
                    Advance →
                  </Button>
                )}
              </td>
            </tr>
          ))}
          {orders.length === 0 && (
            <tr>
              <td colSpan={8} className="px-4 py-10 text-center text-sm text-zinc-500">
                No live orders — reset demo data from the Overview tab.
              </td>
            </tr>
          )}
        </AdminTable>
      )}

      <Sheet open={!!detail} onClose={() => setDetail(null)} title={detail ? `${detail.id} · ${detail.userName}` : ""} wide>
        {detail && (
          <div className="space-y-3 text-sm">
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="rounded-xl border border-line bg-surface2 p-3">
                <div className="text-zinc-500">Pickup code</div>
                <div className="stat-num mt-1 text-xl font-extrabold tracking-widest text-swiggy">{detail.pickupCode}</div>
              </div>
              <div className="rounded-xl border border-line bg-surface2 p-3">
                <div className="text-zinc-500">Route</div>
                <div className="mt-1 text-zinc-200">{detail.route.distanceKm} km · {detail.route.durationMin} min</div>
              </div>
            </div>
            <div>
              <div className="mb-1.5 text-[11px] font-bold uppercase tracking-wider text-zinc-500">Lines</div>
              {detail.lines.map((l, i) => (
                <div key={i} className="flex justify-between border-b border-line/50 py-1.5 text-xs">
                  <span className="text-zinc-300">
                    {l.qty}× {l.name} <span className="text-zinc-600">({l.memberName})</span>
                  </span>
                  <span className="stat-num text-zinc-400">{inr(l.price * l.qty)}</span>
                </div>
              ))}
            </div>
            <div className="flex flex-wrap gap-2">
              <Link href={`/orders/${detail.id}`}>
                <Button size="sm">Open live tracker ↗</Button>
              </Link>
            </div>
          </div>
        )}
      </Sheet>
    </div>
  );
}

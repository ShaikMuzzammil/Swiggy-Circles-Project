"use client";

// Live order tracking: real map (MapLibre + OSM/CARTO), van position polled
// every 2s from the server state machine, stage timeline, thermal badge, OTP
// pickup code, member payment splits, and the Swiggy MCP tool trace.

import dynamic from "next/dynamic";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { Avatar, Badge, Button, Card, LiveBadge, Sheet, Skeleton } from "@/components/ui";
import { api, useLive, useToast } from "@/lib/client";
import { ago, inr, timeHM } from "@/lib/fmt";
import { STAGE_META, STAGE_ORDER } from "@/lib/types";
import type { PublicOrder } from "@/lib/types";
import type { OrderGeometry } from "@/lib/repo";

const LiveMap = dynamic(() => import("@/components/map"), {
  ssr: false,
  loading: () => <Skeleton className="h-[340px] rounded-2xl" />,
});

export default function TrackPage() {
  const { id } = useParams<{ id: string }>();
  const { data: order, error } = useLive<PublicOrder>(`/api/orders/${id}`, 2000);
  const [geo, setGeo] = useState<OrderGeometry | null>(null);
  const [payMember, setPayMember] = useState<{ memberId: string; name: string; amount: number } | null>(null);
  const [payMethod, setPayMethod] = useState<"upi" | "card">("upi");
  const [busy, setBusy] = useState(false);
  const [mcpOpen, setMcpOpen] = useState(false);
  const { push } = useToast();

  useEffect(() => {
    api<PublicOrder & { geometry: OrderGeometry }>(`/api/orders/${id}?geometry=1`)
      .then((o) => setGeo(o.geometry))
      .catch(() => {});
  }, [id]);

  // Active leg for the map: city→hub until the hub, hub→drop afterwards.
  const leg = useMemo(() => {
    if (!order || !geo) return null;
    const pastHub = order.stage === "OUT_FOR_DELIVERY" || order.stage === "DELIVERED";
    if (pastHub && order.mode === "door") {
      const coords = geo.runnerRoute;
      const travelled = coords.slice(0, Math.max(2, Math.round((order.van?.progress ?? 0) * (coords.length - 1)) + 1));
      return { route: coords, travelled, van: order.van, end: geo.drop ?? geo.end, icon: "🛵" };
    }
    const coords = geo.vanRoute;
    const t = order.van?.progress ?? 0;
    const travelled = coords.slice(0, Math.max(2, Math.round(t * (coords.length - 1)) + 1));
    return { route: coords, travelled, van: order.van, end: geo.end, icon: "🚐" };
  }, [order, geo]);

  if (error) {
    return (
      <Card className="mx-auto max-w-md p-8 text-center">
        <div className="text-3xl">🔍</div>
        <div className="mt-2 font-bold text-zinc-200">Order not found</div>
        <Link href="/orders" className="mt-3 inline-block text-xs font-bold text-swiggy">Back to orders →</Link>
      </Card>
    );
  }

  if (!order) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-24" />
        <Skeleton className="h-[340px] rounded-2xl" />
      </div>
    );
  }

  const meta = STAGE_META[order.stage];
  const kmLeft = order.stage === "DISPATCHED" ? Math.max(0, Math.round(order.route.distanceKm * (1 - (order.van?.progress ?? 0)))) : 0;

  const settle = async () => {
    if (!payMember) return;
    setBusy(true);
    try {
      await api(`/api/orders/${order.id}/pay`, {
        method: "POST",
        body: JSON.stringify({ memberId: payMember.memberId, method: payMethod, vpa: `${payMember.name.split(" ")[0].toLowerCase()}@upi` }),
      });
      push(`${inr(payMember.amount)} settled for ${payMember.name}`, "ok");
      setPayMember(null);
    } catch (e) {
      push(e instanceof Error ? e.message : "Payment failed", "err");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      {/* Header */}
      <Card className="relative overflow-hidden p-5">
        <div className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-swiggy/15 blur-3xl" />
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <span className="grid h-12 w-12 place-items-center rounded-2xl bg-swiggy/15 text-2xl">{meta.icon}</span>
            <div>
              <div className="flex items-center gap-2">
                {order.stage !== "DELIVERED" && <LiveBadge />}
                <span className="text-xs font-semibold text-zinc-500">{order.id} · {ago(order.createdAt)}</span>
              </div>
              <h1 className="mt-0.5 text-xl font-bold text-white">{meta.title}</h1>
              <p className="mt-0.5 text-xs text-zinc-500">{meta.detail}</p>
            </div>
          </div>
          <div className="text-right">
            <div className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">Arrives</div>
            <div className="stat-num font-display text-2xl font-semibold text-swiggy">{timeHM(order.arriveISO)}</div>
            <div className="text-[10px] text-zinc-500">{order.windowLabel}</div>
          </div>
        </div>
        <div className="mt-4 h-2 overflow-hidden rounded-full bg-white/10">
          <div className="h-full rounded-full bg-gradient-to-r from-amber-600 via-swiggy to-amber-400 transition-all duration-1000" style={{ width: `${order.progress}%` }} />
        </div>
        <div className="mt-2 flex flex-wrap gap-1.5">
          <Badge tone="orange">{order.mode === "hub" ? "📍 hub pickup" : "🛵 doorstep"}</Badge>
          <Badge tone="sky">🚐 {order.route.distanceKm} km route</Badge>
          <Badge tone={order.thermalC >= 60 ? "mint" : "amber"}>🌡 {order.thermalC}°C {order.thermalC >= 60 ? "optimal" : "warm"}</Badge>
          <Badge>{order.hubName}</Badge>
        </div>
      </Card>

      {/* Live map */}
      {leg && geo && (
        <LiveMap
          route={leg.route}
          travelled={leg.travelled}
          van={leg.van}
          start={geo.start}
          end={leg.end ?? geo.end}
          drop={order.mode === "door" ? geo.drop : null}
          height={340}
          vanIcon={leg.icon}
        />
      )}

      {/* Driver / runner card */}
      <Card className="flex flex-wrap items-center gap-4 p-4">
        <Avatar name={order.stage === "OUT_FOR_DELIVERY" && order.runner ? order.runner.name : order.rider.name} tint="#FC8019" size={44} />
        <div className="min-w-0 flex-1">
          <div className="text-sm font-bold text-zinc-100">
            {order.stage === "OUT_FOR_DELIVERY" && order.runner ? order.runner.name : order.rider.name}{" "}
            <span className="text-xs font-normal text-zinc-500">· ⭐ {order.rider.rating}</span>
          </div>
          <div className="mt-0.5 truncate text-xs text-zinc-500">
            {order.stage === "OUT_FOR_DELIVERY" && order.runner ? order.runner.vehicle : order.rider.vehicle}
          </div>
        </div>
        <div className="flex items-center gap-3">
          {order.stage === "DISPATCHED" && (
            <div className="text-right">
              <div className="stat-num text-lg font-extrabold text-white">{kmLeft} km</div>
              <div className="text-[10px] uppercase tracking-wide text-zinc-500">to your hub</div>
            </div>
          )}
          <a href={`tel:${(order.runner ?? order.rider).phone.replace(/\s/g, "")}`} className="rounded-xl border border-line bg-surface2 px-3.5 py-2 text-xs font-bold text-zinc-200">
            📞 Call
          </a>
        </div>
      </Card>

      {/* OTP card */}
      <Card className="relative overflow-hidden p-5">
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-swiggy/8 to-transparent" />
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="text-[10px] font-bold uppercase tracking-widest text-zinc-500">Pickup / handover code</div>
            <div className="stat-num mt-1 text-4xl font-extrabold tracking-[0.25em] text-swiggy">{order.pickupCode}</div>
            <div className="mt-1 text-xs text-zinc-500">
              {order.mode === "hub" ? `At ${order.dropPointName} — show it at the heated counter` : `Give it to the runner at your door`}
            </div>
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`/api/invite/${order.id}/qr`} alt="Pickup QR" className="h-20 w-20 rounded-xl bg-white p-1.5" />
        </div>
      </Card>

      {/* Timeline */}
      <Card className="p-5">
        <h2 className="text-sm font-bold text-zinc-100">Journey timeline</h2>
        <div className="mt-4 space-y-0">
          {STAGE_ORDER.map((s) => {
            const done = order.stageTimes.some((t) => t.stage === s);
            if (s === "OUT_FOR_DELIVERY" && order.mode === "hub") return null;
            const time = order.stageTimes.find((t) => t.stage === s);
            const m = STAGE_META[s];
            return (
              <div key={s} className="flex gap-3">
                <div className="flex flex-col items-center">
                  <span className={`grid h-8 w-8 place-items-center rounded-full text-sm ${done ? "bg-swiggy text-white" : "bg-surface2 text-zinc-600"}`}>{m.icon}</span>
                  <div className={`w-0.5 flex-1 ${done ? "bg-swiggy/40" : "bg-line"}`} />
                </div>
                <div className="pb-5">
                  <div className={`text-sm font-semibold ${done ? "text-zinc-100" : "text-zinc-600"}`}>{m.title}</div>
                  <div className="text-xs text-zinc-500">{m.detail}</div>
                  {time && <div className="mt-0.5 text-[10px] font-bold text-swiggy">{timeHM(time.at)}</div>}
                </div>
              </div>
            );
          })}
        </div>
      </Card>

      {/* Payments */}
      <Card className="p-5">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-zinc-100">Splits & payments</h2>
          <Badge tone={order.collected === order.payments.length ? "mint" : "amber"}>
            {order.collected}/{order.payments.length} settled
          </Badge>
        </div>
        <div className="mt-3 space-y-2">
          {order.payments.map((p) => (
            <div key={p.memberId} className="flex items-center gap-3 rounded-xl border border-line bg-surface2 p-3">
              <Avatar name={p.name} tint="#7C5CFF" size={30} />
              <div className="min-w-0 flex-1">
                <div className="text-sm font-semibold text-zinc-100">{p.name}</div>
                <div className="text-xs text-zinc-500">{p.vpa} {p.txnId && `· ${p.txnId}`}</div>
              </div>
              <span className="stat-num text-sm font-bold text-white">{inr(p.amount)}</span>
              {p.status === "paid" ? (
                <Badge tone="mint">PAID</Badge>
              ) : (
                <button onClick={() => setPayMember({ memberId: p.memberId, name: p.name, amount: p.amount })} className="rounded-lg bg-swiggy px-3 py-1.5 text-[11px] font-bold text-white">
                  Pay
                </button>
              )}
            </div>
          ))}
        </div>
      </Card>

      {/* Items */}
      <Card className="p-5">
        <h2 className="text-sm font-bold text-zinc-100">What&apos;s in the batch ({order.itemCount} dishes · {order.headcount} members)</h2>
        <div className="mt-3 space-y-1.5">
          {order.lines.map((l, i) => (
            <div key={i} className="flex items-center gap-2 text-sm">
              <span className="h-1.5 w-1.5 rounded-full" style={{ background: "#FC8019" }} />
              <span className="min-w-0 flex-1 truncate text-zinc-300">
                <span className="font-semibold text-white">{l.qty}×</span> {l.name}
                <span className="text-zinc-500"> · {l.memberName}</span>
              </span>
              <span className="stat-num text-zinc-400">{inr(l.price * l.qty)}</span>
            </div>
          ))}
        </div>
        <div className="mt-3 border-t border-line pt-3 text-sm">
          <div className="flex justify-between text-zinc-400"><span>Items</span><span className="stat-num">{inr(order.itemTotal)}</span></div>
          <div className="flex justify-between text-zinc-400"><span>Delivery (group rate)</span><span className="stat-num">{inr(order.deliveryFee)}</span></div>
          <div className="flex justify-between text-zinc-400"><span>Fees + GST</span><span className="stat-num">{inr(order.platformFee + order.gst)}</span></div>
          <div className="mt-1 flex justify-between font-bold text-white"><span>Total</span><span className="stat-num">{inr(order.total)}</span></div>
          <div className="mt-1 flex justify-between text-emerald-300"><span>Saved vs solo</span><span className="stat-num font-bold">{inr(order.saved)}</span></div>
        </div>
      </Card>

      {/* MCP trace */}
      <Card className="p-5">
        <button onClick={() => setMcpOpen((v) => !v)} className="flex w-full items-center justify-between">
          <div className="flex items-center gap-2">
            <Badge tone="sky">🤖 Swiggy MCP</Badge>
            <span className="text-xs text-zinc-500">{order.mcp.mode === "live" ? "live endpoint" : "simulated"} · {order.mcp.tools.length} tool calls</span>
          </div>
          <span className="text-zinc-500">{mcpOpen ? "▲" : "▼"}</span>
        </button>
        {mcpOpen && (
          <div className="mt-4 space-y-2">
            {order.mcp.trace.map((t, i) => (
              <div key={i} className="rounded-xl border border-line bg-surface2 p-3 font-mono text-[11px] leading-relaxed">
                <div className="text-sky-300">→ {t.tool}</div>
                <div className="mt-1 break-all text-zinc-500">{JSON.stringify(t.args)}</div>
                <div className="mt-1 text-emerald-300">✓ {t.result}</div>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Email status */}
      <Card className="flex flex-wrap items-center justify-between gap-3 p-4">
        <div className="flex items-center gap-2">
          <Badge tone={order.emailStatus.simulated ? "amber" : order.emailStatus.ok ? "mint" : "red"}>
            📧 {order.emailStatus.simulated ? "recorded (simulated)" : order.emailStatus.ok ? "sent via Resend" : `failed: ${order.emailStatus.error}`}
          </Badge>
          <span className="text-xs text-zinc-500">updates → {order.email}</span>
        </div>
        <Link href="/mailbox" className="text-xs font-bold text-swiggy">Open mailbox →</Link>
      </Card>

      {/* Pay sheet */}
      <Sheet open={!!payMember} onClose={() => setPayMember(null)} title={`Settle ${payMember ? inr(payMember.amount) : ""} (demo gateway)`}>
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-300">Simulation — no real money moves.</div>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <button onClick={() => setPayMethod("upi")} className={`rounded-xl border p-3 text-left ${payMethod === "upi" ? "border-swiggy/60 bg-swiggy/10" : "border-line bg-surface2"}`}>
            <div className="text-sm font-bold text-zinc-100">UPI</div>
          </button>
          <button onClick={() => setPayMethod("card")} className={`rounded-xl border p-3 text-left ${payMethod === "card" ? "border-swiggy/60 bg-swiggy/10" : "border-line bg-surface2"}`}>
            <div className="text-sm font-bold text-zinc-100">Card</div>
          </button>
        </div>
        <Button size="lg" className="mt-4 w-full" disabled={busy} onClick={settle}>
          {busy ? "Authorising…" : `Authorise ${payMember ? inr(payMember.amount) : ""} →`}
        </Button>
      </Sheet>
    </div>
  );
}

"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { MapLive } from "@/components/MapLive";
import { Countdown } from "@/components/Countdown";
import { useLive } from "@/lib/useLive";
import { STAGES } from "@/lib/orders";
import { Avatar, Progress, StatusPill } from "@/components/ui";
import { clock, inr } from "@/lib/format";
import type { PublicOrder } from "@/lib/types";

export default function TrackPage() {
  const [orderId, setOrderId] = useState<string | null>(null);
  const [picked, setPicked] = useState(false);
  const { orders, connected } = useLive("all");
  const [paying, setPaying] = useState<string | null>(null);

  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get("id");
    setOrderId(id);
    setPicked(true);
  }, []);

  const order: PublicOrder | null = useMemo(
    () => orders.find((o) => o.id === orderId) ?? null,
    [orders, orderId]
  );

  const active = orders.filter((o) => o.stage !== "READY").slice(0, 4);

  async function pay(memberId: string) {
    if (!order) return;
    setPaying(memberId);
    try {
      await fetch(`/api/orders/${order.id}/pay`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ memberId }),
      });
    } finally {
      setPaying(null);
    }
  }

  if (!picked) {
    return <div className="mx-auto max-w-[1240px] px-6 py-20 text-[13px] text-[var(--color-soft)]">Loading the live feed…</div>;
  }

  if (!order) {
    return (
      <div className="mx-auto w-full max-w-[1240px] px-4 py-10 sm:px-6">
        <p className="eyebrow">Live tracking</p>
        <h1 className="mt-2 text-[32px] font-bold tracking-[-0.045em]">Pick an order to follow.</h1>
        <p className="mt-2 max-w-xl text-[13px] text-[var(--color-soft)]">
          These are real rows in the prototype database, moving through the state machine right now. Open one, or place
          your own from the menu.
        </p>
        <div className="mt-6 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {orders.slice(0, 6).map((o) => (
            <button
              key={o.id}
              onClick={() => setOrderId(o.id)}
              className="panel p-4 text-left transition hover:border-white/25"
            >
              <div className="flex items-center justify-between">
                <p className="text-[13px] font-semibold">{o.userName}</p>
                <StatusPill stage={o.stage} />
              </div>
              <p className="mt-1 text-[10.5px] text-[var(--color-faint)]">
                {o.id} · {o.headcount} students · {o.itemCount} dishes
              </p>
              <div className="mt-3">
                <Progress value={o.progress} max={1} height={4} />
              </div>
              <div className="mt-2 flex items-center justify-between text-[10.5px]">
                <span className="text-[var(--color-soft)]">{STAGES[o.stageIndex].title}</span>
                <span className="tabular font-semibold">{o.stage === "READY" ? "arrived" : `${o.minutesLeft} min`}</span>
              </div>
            </button>
          ))}
          {orders.length === 0 && (
            <div className="panel p-6 text-[12px] text-[var(--color-soft)]">
              No orders yet. <Link href="/store" className="text-[var(--color-brand2)]">Place the first one →</Link>
            </div>
          )}
        </div>
        <div className="mt-6">
          <Link href="/store" className="btn btn-primary">Start an order</Link>
        </div>
      </div>
    );
  }

  const allPaid = order.payments.every((p) => p.status === "paid");

  return (
    <div className="mx-auto w-full max-w-[1240px] px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="mono text-[11px] text-[var(--color-faint)]">{order.id}</span>
            <StatusPill stage={order.stage} />
            <span className={`pill !text-[9.5px] ${connected ? "pill-mint" : ""}`}>
              <span className={`h-1.5 w-1.5 rounded-full ${connected ? "bg-[var(--color-mint)]" : "bg-white/30"}`} />
              {connected ? "live · server clock ×8" : "reconnecting"}
            </span>
          </div>
          <h1 className="mt-2 text-[30px] font-bold tracking-[-0.045em]">
            {order.stage === "READY" ? "It's at the counter." : `Arriving in ${order.minutesLeft} min`}
          </h1>
          <p className="mt-1 text-[13px] text-[var(--color-soft)]">
            {order.userName} · {order.headcount} students · {order.itemCount} dishes · {inr(order.total)} ·{" "}
            {order.dropPointName}
          </p>
        </div>
        <div className="flex gap-2">
          <Link href="/store" className="btn btn-ghost btn-sm">Order again</Link>
          <Link href="/ops" className="btn btn-ghost btn-sm">Ops wall</Link>
        </div>
      </div>

      <div className="mt-6 grid gap-5 lg:grid-cols-[1.35fr_0.65fr]">
        <div className="space-y-4">
          <MapLive order={order} height={400} />

          {/* live rider location + time windows */}
          <div className="panel grid grid-cols-2 gap-3 p-4 sm:grid-cols-4">
            <div>
              <p className="text-[9px] uppercase tracking-[0.12em] text-[var(--color-faint)]">Rider now</p>
              <p className="mt-0.5 text-[12px] font-semibold">{order.rider.name}</p>
              <p className="mono text-[9.5px] text-[var(--color-soft)]">
                {order.riderLat.toFixed(5)}, {order.riderLng.toFixed(5)}
              </p>
            </div>
            <div>
              <p className="text-[9px] uppercase tracking-[0.12em] text-[var(--color-faint)]">Delivery window</p>
              <p className="mt-0.5 text-[12px] font-semibold">{order.slotWindow ?? "Fastest run"}</p>
              <p className="text-[9.5px] text-[var(--color-soft)]">{order.slotLabel ?? "live batch"}</p>
            </div>
            <div>
              <p className="text-[9px] uppercase tracking-[0.12em] text-[var(--color-faint)]">Pay window</p>
              {order.payByISO ? (
                <Countdown targetISO={order.payByISO} label="" size="sm" />
              ) : (
                <p className="mt-0.5 text-[12px] font-semibold">settled</p>
              )}
              <p className="text-[9.5px] text-[var(--color-soft)]">{inr(order.pendingAmount)} still pending</p>
            </div>
            <div>
              <p className="text-[9px] uppercase tracking-[0.12em] text-[var(--color-faint)]">Counter</p>
              <p className="mt-0.5 text-[12px] font-semibold">{order.dropPointName.split("—")[0]}</p>
              <p className="text-[9.5px] text-[var(--color-soft)]">code {order.code}</p>
            </div>
          </div>

          {/* stage rail */}
          <div className="panel overflow-hidden">
            <div className="flex items-center justify-between border-b border-white/8 px-5 py-3">
              <p className="text-[12.5px] font-semibold">The batch, end to end</p>
              <span className="mono text-[10px] text-[var(--color-faint)]">
                {order.stageIndex + 1} / {STAGES.length}
              </span>
            </div>
            <div className="space-y-0">
              {STAGES.map((s, i) => {
                const state = i < order.stageIndex ? "done" : i === order.stageIndex ? "current" : "next";
                return (
                  <div key={s.key} className="flex gap-3 px-5 py-2.5">
                    <div className="relative flex w-4 shrink-0 justify-center">
                      {i < STAGES.length - 1 && (
                        <span className={`absolute top-4 h-full w-px ${state === "done" ? "bg-[var(--color-brand)]/50" : "bg-white/10"}`} />
                      )}
                      <span
                        className={`relative z-10 mt-1 grid h-4 w-4 place-items-center rounded-full text-[8px] ${
                          state === "done"
                            ? "gradient-brand text-black"
                            : state === "current"
                              ? "border-2 border-[var(--color-brand)] bg-[#0b0c11] text-[var(--color-brand2)]"
                              : "border border-white/15 bg-[#0b0c11] text-white/30"
                        }`}
                      >
                        {state === "done" ? "✓" : ""}
                      </span>
                    </div>
                    <div className="min-w-0 flex-1 pb-1">
                      <div className="flex items-baseline justify-between gap-3">
                        <p className={`text-[12px] font-semibold ${state === "next" ? "text-white/35" : "text-white"}`}>{s.title}</p>
                        <span className="mono shrink-0 text-[9.5px] text-[var(--color-faint)]">
                          {state === "next"
                            ? `+${Math.max(0, Math.round((s.at - (order.stageIndex >= 0 ? STAGES[order.stageIndex].at : 0)) / 1))}s`
                            : clock(new Date(+new Date(order.createdAt) + s.at * 1000).toISOString())}
                        </span>
                      </div>
                      <p className={`mt-0.5 text-[10.5px] ${state === "next" ? "text-white/25" : "text-[var(--color-soft)]"}`}>{s.detail}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* events */}
          <div className="panel p-5">
            <div className="flex items-center justify-between">
              <p className="text-[12.5px] font-semibold">Live event feed</p>
              <span className="pill !text-[9px]">{order.events.length} events</span>
            </div>
            <div className="mt-3 space-y-2">
              {[...order.events].reverse().map((e, i) => (
                <div key={`${e.stage}-${i}`} className="flex items-start gap-2.5 rounded-xl border border-white/7 bg-white/3 px-3 py-2">
                  <span className={`mt-1 h-1.5 w-1.5 shrink-0 rounded-full ${i === 0 ? "bg-[var(--color-brand)]" : "bg-white/30"}`} />
                  <div className="min-w-0 flex-1">
                    <p className="text-[11.5px] font-medium">{e.title}</p>
                    <p className="text-[10px] text-[var(--color-faint)]">{e.detail}</p>
                  </div>
                  <span className="mono shrink-0 text-[9px] text-white/30">{clock(e.at)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="space-y-4">
          {/* pickup code */}
          <div className={`panel p-5 ${order.stage === "READY" ? "panel-hot" : ""}`}>
            <div className="flex items-center justify-between">
              <p className="text-[10.5px] uppercase tracking-[0.16em] text-[var(--color-faint)]">Pickup code</p>
              <span className="pill !text-[9px]">{order.dropPointName.split("—")[0].trim()}</span>
            </div>
            <p className="mt-2 text-[40px] font-bold tracking-[0.18em] tabular">{order.code}</p>
            <p className="mt-1 text-[11px] text-[var(--color-soft)]">
              {order.stage === "READY" ? "Show this at the counter. Bags are labelled per student." : `Valid from ${clock(order.etaISO)}.`}
            </p>
            <div className="mt-3">
              <Progress value={order.progress} max={1} height={6} />
            </div>
            <div className="mt-2 flex items-center justify-between text-[10px] text-[var(--color-faint)]">
              <span>{STAGES[order.stageIndex].title}</span>
              <span>{Math.round(order.progress * 100)}%</span>
            </div>
          </div>

          {/* split pay */}
          <div className="panel overflow-hidden">
            <div className="flex items-center justify-between border-b border-white/8 px-4 py-3">
              <p className="text-[12.5px] font-semibold">The split</p>
              <span className={`pill !text-[9.5px] ${allPaid ? "pill-mint" : "pill-rose"}`}>
                {allPaid ? "settled" : `${inr(order.total - order.collected)} pending`}
              </span>
            </div>
            <div className="divide-y divide-white/6">
              {order.payments.map((p) => (
                <div key={p.memberId} className="flex items-center gap-2.5 px-4 py-2.5">
                  <span
                    className={`grid h-6 w-6 place-items-center rounded-full text-[9px] font-bold ${
                      p.status === "paid" ? "bg-[var(--color-mint)]/15 text-[var(--color-mint)]" : "bg-white/6 text-[var(--color-soft)]"
                    }`}
                  >
                    {p.status === "paid" ? "✓" : "•"}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[11.5px] font-medium">{p.name}</p>
                    <p className="mono text-[9px] text-[var(--color-faint)]">{p.vpa}</p>
                  </div>
                  <span className="tabular text-[11.5px] font-semibold">{inr(p.amount)}</span>
                  {p.status === "paid" ? (
                    <span className="text-[9.5px] text-[var(--color-mint)]">paid</span>
                  ) : (
                    <button
                      onClick={() => pay(p.memberId)}
                      disabled={paying === p.memberId}
                      className="rounded-md border border-[var(--color-brand)]/40 bg-[var(--color-brand)]/12 px-2 py-0.5 text-[9.5px] font-semibold text-[var(--color-brand2)] disabled:opacity-40"
                    >
                      {paying === p.memberId ? "…" : "Pay"}
                    </button>
                  )}
                </div>
              ))}
            </div>
            <div className="border-t border-white/8 px-4 py-3">
              <div className="flex items-center justify-between text-[10.5px] text-[var(--color-soft)]">
                <span>Collected</span>
                <span className="tabular font-semibold text-white">{inr(order.collected)} / {inr(order.total)}</span>
              </div>
              <p className="mt-1 text-[9.5px] text-[var(--color-faint)]">
                Open this page in another tab and tap Pay — both screens update from the same server row.
              </p>
            </div>
          </div>

          {/* rider */}
          <div className="panel p-4">
            <div className="flex items-center gap-2.5">
              <span className="grid h-9 w-9 place-items-center rounded-full gradient-brand text-[13px] font-bold text-black">
                {order.rider.name[0]}
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-[12px] font-semibold">{order.rider.name} · {order.rider.rating}★</p>
                <p className="text-[10px] text-[var(--color-faint)]">{order.rider.vehicle}</p>
              </div>
              <a href={`tel:${order.rider.phone.replace(/\s/g, "")}`} className="btn btn-ghost btn-sm">Call</a>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2 text-[10px]">
              <div className="rounded-lg bg-white/4 px-2.5 py-2">
                <p className="text-[var(--color-faint)]">Rider cost</p>
                <p className="tabular mt-0.5 text-[12px] font-bold text-[var(--color-mint)]">₹15.1</p>
              </div>
              <div className="rounded-lg bg-white/4 px-2.5 py-2">
                <p className="text-[var(--color-faint)]">You saved</p>
                <p className="tabular mt-0.5 text-[12px] font-bold">{inr(order.saved)}</p>
              </div>
            </div>
          </div>

          {/* receipt */}
          <div className="panel p-4">
            <div className="flex items-center justify-between">
              <p className="text-[11.5px] font-semibold">Receipt email</p>
              <span className={`pill !text-[9px] ${order.emailStatus.simulated ? "" : "pill-mint"}`}>
                {order.emailStatus.simulated ? "rendered preview" : "sent via Resend"}
              </span>
            </div>
            <p className="mt-1.5 truncate text-[10.5px] text-[var(--color-soft)]">{order.emailStatus.to}</p>
            <Link href="/mailbox" className="mt-2 inline-flex text-[10.5px] font-semibold text-[var(--color-brand2)]">
              Open it in the mailbox →
            </Link>
          </div>

          <div className="panel p-4">
            <p className="text-[11px] font-semibold">MCP tools used</p>
            <div className="mt-2 flex flex-wrap gap-1">
              {order.mcp.tools.map((t) => (
                <span key={t} className="pill mono !text-[9px]">{t}</span>
              ))}
            </div>
            <p className="mt-2 text-[10px] text-[var(--color-faint)]">
              mode: {order.mcp.mode} · order {order.mcp.orderId.slice(0, 18)}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

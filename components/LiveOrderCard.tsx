"use client";

import Link from "next/link";
import { LiveMap } from "./LiveMap";
import { useLive } from "@/lib/useLive";
import { STAGES } from "@/lib/orders";
import { inr } from "@/lib/format";

export function LiveOrderCard() {
  const { orders, connected } = useLive("all");
  const order = orders.find((o) => o.stage !== "READY") ?? orders[0] ?? null;

  return (
    <div className="panel relative overflow-hidden p-3 sm:p-4">
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className={`h-2 w-2 rounded-full ${connected ? "bg-[var(--color-mint)] live-dot" : "bg-white/25"}`} />
          <p className="text-[11.5px] font-semibold tracking-[-0.01em]">
            {connected ? "Live on campus right now" : "Connecting to the campus feed…"}
          </p>
        </div>
        <span className="pill !text-[9.5px]">SSE · {orders.length} orders</span>
      </div>

      <LiveMap order={order} height={250} compact />

      {order ? (
        <>
          <div className="mt-3 flex items-start justify-between gap-3">
            <div>
              <p className="text-[13px] font-semibold">
                {order.dropPointName.split("—")[0].trim()} · {order.headcount} students
              </p>
              <p className="mt-0.5 text-[11px] text-[var(--color-soft)]">
                {order.userName} · {order.itemCount} dishes · {inr(order.total)}
              </p>
            </div>
            <div className="text-right">
              <p className="tabular text-[19px] font-bold text-[var(--color-brand2)]">
                {order.stage === "READY" ? "Arrived" : `${order.minutesLeft} min`}
              </p>
              <p className="text-[10px] text-[var(--color-faint)]">{STAGES[order.stageIndex].title.split("·")[0]}</p>
            </div>
          </div>

          <div className="mt-3 flex items-center gap-1">
            {STAGES.map((s, i) => (
              <span
                key={s.key}
                className={`h-1 flex-1 rounded-full ${
                  i < order.stageIndex
                    ? "bg-[var(--color-brand)]"
                    : i === order.stageIndex
                      ? "bg-[var(--color-brand2)]"
                      : "bg-white/10"
                }`}
              />
            ))}
          </div>

          <Link
            href={`/track?id=${order.id}`}
            className="mt-3 flex items-center justify-between rounded-xl border border-white/8 bg-white/4 px-3 py-2 text-[11.5px] transition hover:border-white/20"
          >
            <span className="text-[var(--color-soft)]">Watch this order move on the map</span>
            <span className="font-semibold text-[var(--color-brand2)]">Open →</span>
          </Link>
        </>
      ) : (
        <p className="mt-3 text-[11.5px] text-[var(--color-soft)]">
          The feed is empty. Place an order and it will appear here in under a second.
        </p>
      )}
    </div>
  );
}

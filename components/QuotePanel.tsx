"use client";

import { inr } from "@/lib/format";
import type { Quote } from "@/lib/types";
import { KV, Progress } from "./ui";

export function QuotePanel({ quote, compact = false }: { quote: Quote; compact?: boolean }) {
  const done = quote.unlocks.filter((u) => u.done).length;
  return (
    <div>
      <div className="flex items-baseline justify-between">
        <div>
          <p className="text-[10.5px] uppercase tracking-[0.16em] text-[var(--color-faint)]">Your circle bill</p>
          <p className="tabular mt-1 text-[34px] font-bold leading-none tracking-[-0.05em]">{inr(quote.total)}</p>
        </div>
        <div className="text-right">
          <p className="text-[10.5px] text-[var(--color-faint)]">vs ordering alone</p>
          <p className="tabular text-[13px] font-semibold text-[var(--color-soft)] line-through">{inr(quote.soloComparison.total)}</p>
          <p className="pill pill-mint mt-1 !text-[10px]">save {inr(quote.soloComparison.saved)}</p>
        </div>
      </div>

      <div className="mt-4 rounded-xl border border-white/8 bg-white/3 p-3">
        <div className="flex items-center justify-between text-[11px]">
          <span className="text-[var(--color-soft)]">Fee ladder · {quote.headcount} paying members</span>
          <span className="font-semibold text-[var(--color-brand2)]">{done}/{quote.unlocks.length}</span>
        </div>
        <div className="mt-2">
          <Progress value={done} max={quote.unlocks.length} height={5} />
        </div>
        <div className="mt-2.5 space-y-1">
          {quote.unlocks.map((u) => (
            <div key={u.label} className="flex items-center justify-between text-[10.5px]">
              <span className={u.done ? "text-white/80" : "text-[var(--color-faint)]"}>
                {u.done ? "✓" : "○"} {u.label}
              </span>
              <span className={u.done ? "text-[var(--color-mint)]" : "text-[var(--color-faint)]"}>-₹{u.off}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="mt-3">
        <KV k="Food" v={inr(quote.itemTotal)} />
        <KV k={`Delivery · ${quote.headcount} heads`} v={inr(quote.deliveryFee)} />
        <KV k="Platform fee" v={inr(quote.platformFee)} />
        <KV k="GST (5%)" v={inr(quote.gst, { decimals: true })} />
        {quote.tip > 0 && <KV k="Rider tip" v={inr(quote.tip)} />}
        {quote.discount > 0 && <KV k="Coupon" v={`- ${inr(quote.discount)}`} />}
        <div className="mt-1 border-t border-white/8 pt-1">
          <KV k="Total" v={inr(quote.total, { decimals: true })} strong />
        </div>
      </div>

      {!compact && (
        <div className="mt-3 grid grid-cols-2 gap-2 text-[10.5px]">
          <div className="rounded-lg bg-white/4 px-2.5 py-2">
            <p className="text-[var(--color-faint)]">Per head avg</p>
            <p className="tabular mt-0.5 text-[13px] font-bold">{inr(quote.total / Math.max(1, quote.headcount))}</p>
          </div>
          <div className="rounded-lg bg-white/4 px-2.5 py-2">
            <p className="text-[var(--color-faint)]">Rider cost / order</p>
            <p className="tabular mt-0.5 text-[13px] font-bold text-[var(--color-mint)]">₹{quote.opsCost.batchPerOrder}</p>
          </div>
        </div>
      )}
    </div>
  );
}

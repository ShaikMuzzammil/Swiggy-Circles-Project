"use client";

import Link from "next/link";
import { useCircle, lineDetails } from "@/lib/store";
import { Avatar } from "@/components/ui";
import { QuotePanel } from "@/components/QuotePanel";
import { inr } from "@/lib/format";

export function CircleCart({ compact = false }: { compact?: boolean }) {
  const { circle, lines, quote, activeMember, setActiveMember, setQty, clear, removeMemberItems } = useCircle();
  const details = lineDetails(lines, circle.members);
  const byMember = circle.members
    .map((m) => ({ member: m, rows: details.filter((d) => d.memberId === m.id) }))
    .filter((g) => g.rows.length > 0);

  return (
    <div className="panel overflow-hidden">
      <div className="flex items-center justify-between border-b border-white/8 px-4 py-3">
        <div>
          <p className="text-[12.5px] font-semibold">Circle cart</p>
          <p className="text-[10px] text-[var(--color-faint)]">
            {quote.uniqueItems} dishes · {quote.headcount} paying
          </p>
        </div>
        <button onClick={clear} className="text-[10px] text-[var(--color-faint)] hover:text-white">
          Clear
        </button>
      </div>

      <div className="border-b border-white/8 px-3 py-2">
        <p className="px-1 text-[9px] uppercase tracking-[0.16em] text-[var(--color-faint)]">Adding as</p>
        <div className="no-scrollbar mt-1.5 flex gap-1.5 overflow-x-auto pb-1">
          {circle.members.map((m) => {
            const sub = details.filter((d) => d.memberId === m.id).reduce((s, d) => s + d.item.price * d.qty, 0);
            return (
              <button
                key={m.id}
                onClick={() => setActiveMember(m.id)}
                className={`flex shrink-0 items-center gap-1 rounded-full border px-1.5 py-0.5 text-[10.5px] transition ${
                  activeMember === m.id
                    ? "border-[var(--color-brand)]/60 bg-[var(--color-brand)]/12 text-white"
                    : "border-white/10 bg-white/3 text-[var(--color-soft)] hover:border-white/25"
                }`}
              >
                <Avatar initials={m.initials} tint={m.tint} size={16} />
                {m.name.split(" ")[0]}
                {sub > 0 && <span className="tabular text-[9px] text-[var(--color-brand2)]">{inr(sub)}</span>}
              </button>
            );
          })}
          <Link
            href="/circle"
            className="grid h-6 w-6 shrink-0 place-items-center rounded-full border border-dashed border-white/20 text-[11px] text-[var(--color-soft)] hover:border-white/40"
          >
            +
          </Link>
        </div>
      </div>

      <div className={`${compact ? "max-h-[220px]" : "max-h-[300px]"} overflow-y-auto px-3 py-2`}>
        {details.length === 0 && (
          <div className="px-2 py-7 text-center">
            <p className="text-[11.5px] text-[var(--color-soft)]">The cart is empty.</p>
            <p className="mt-1 text-[10px] text-[var(--color-faint)]">Add a dish; the fee ladder moves with every item.</p>
          </div>
        )}
        {byMember.map(({ member, rows }) => (
          <div key={member.id} className="mb-2">
            <div className="flex items-center gap-1.5 px-1 py-1">
              <Avatar initials={member.initials} tint={member.tint} size={15} />
              <span className="text-[10px] font-semibold text-[var(--color-soft)]">{member.name}</span>
              <button
                onClick={() => removeMemberItems(member.id)}
                className="ml-auto text-[9px] text-[var(--color-faint)] hover:text-[var(--color-rose)]"
              >
                remove
              </button>
            </div>
            {rows.map((d) => (
              <div key={d.key} className="flex items-center gap-2 rounded-lg px-1 py-1.5 hover:bg-white/3">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[11px] font-medium">{d.item.name}</p>
                  <p className="text-[9px] text-[var(--color-faint)]">{d.restaurant.name}</p>
                </div>
                <div className="flex items-center gap-1">
                  <button onClick={() => setQty(d.key, d.qty - 1)} className="grid h-5 w-5 place-items-center rounded border border-white/12 text-[10px] text-[var(--color-soft)]">
                    −
                  </button>
                  <span className="tabular w-3 text-center text-[10.5px]">{d.qty}</span>
                  <button onClick={() => setQty(d.key, d.qty + 1)} className="grid h-5 w-5 place-items-center rounded border border-white/12 text-[10px] text-[var(--color-soft)]">
                    +
                  </button>
                </div>
                <span className="tabular w-10 text-right text-[10.5px] font-semibold">{inr(d.item.price * d.qty)}</span>
              </div>
            ))}
          </div>
        ))}
      </div>

      <div className="border-t border-white/8 px-4 pt-3">
        <QuotePanel quote={quote} compact />
      </div>

      <div className="px-3 pb-3 pt-2">
        <Link href="/checkout" className={`btn btn-primary w-full !py-2.5 ${quote.uniqueItems === 0 ? "pointer-events-none opacity-40" : ""}`}>
          Review & split · {inr(quote.total)}
        </Link>
        <div className="mt-1.5 flex items-center justify-between px-1 text-[9.5px] text-[var(--color-faint)]">
          <Link href="/copilot" className="hover:text-white">
            Need a suggestion?
          </Link>
          <Link href="/track" className="hover:text-white">
            Track a live order →
          </Link>
        </div>
      </div>
    </div>
  );
}

export function CartBar() {
  const { quote } = useCircle();
  if (quote.uniqueItems === 0) return null;
  return (
    <div className="fixed inset-x-3 bottom-3 z-40 lg:hidden">
      <Link href="/checkout" className="flex items-center justify-between rounded-2xl bg-gradient-to-r from-[#ff8a2b] to-[#ff5a00] px-4 py-3 text-[#190a02] shadow-[0_18px_40px_-12px_rgba(255,106,0,0.8)]">
        <div>
          <p className="text-[11.5px] font-bold">
            {quote.uniqueItems} dishes · {quote.headcount} people
          </p>
          <p className="text-[9.5px] font-medium opacity-80">Delivery {inr(quote.deliveryFee)} · split at checkout</p>
        </div>
        <span className="text-[13px] font-bold">{inr(quote.total)} →</span>
      </Link>
    </div>
  );
}

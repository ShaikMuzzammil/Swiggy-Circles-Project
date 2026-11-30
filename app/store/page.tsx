"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useCircle, lineDetails } from "@/lib/store";
import { RESTAURANTS } from "@/lib/data";
import { Avatar, DietDot } from "@/components/ui";
import { QuotePanel } from "@/components/QuotePanel";
import { inr } from "@/lib/format";

export default function StorePage() {
  const { circle, lines, quote, add, setQty, removeMemberItems, clear } = useCircle();
  const [activeMember, setActiveMember] = useState("u_you");
  const [q, setQ] = useState("");
  const [vegOnly, setVegOnly] = useState(false);
  const [bestOnly, setBestOnly] = useState(false);
  const [restaurantId, setRestaurantId] = useState<string>("r1");

  const details = lineDetails(lines, circle.members);
  const restaurant = RESTAURANTS.find((r) => r.id === restaurantId) ?? RESTAURANTS[0];

  const menu = useMemo(
    () =>
      restaurant.menu.filter((m) => {
        if (vegOnly && m.diet !== "veg") return false;
        if (bestOnly && !m.bestseller) return false;
        if (q && !(m.name + " " + m.desc).toLowerCase().includes(q.toLowerCase())) return false;
        return true;
      }),
    [restaurant, q, vegOnly, bestOnly]
  );

  const qtyFor = (itemId: string, memberId: string) =>
    lines.find((l) => l.itemId === itemId && l.memberId === memberId && l.restaurantId === restaurantId)?.qty ?? 0;

  const memberSubtotal = (memberId: string) =>
    details.filter((d) => d.memberId === memberId).reduce((s, d) => s + d.item.price * d.qty, 0);

  return (
    <div className="mx-auto w-full max-w-[1240px] px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Shared cart · {circle.name}</p>
          <h1 className="mt-2 text-[32px] font-bold tracking-[-0.045em]">Everyone eats. One kitchen run.</h1>
          <p className="mt-1.5 text-[13px] text-[var(--color-soft)]">
            Pick who is adding, then tap dishes. The cart and the fee ladder update for the whole circle in real time.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="pill">{circle.members.length} members</span>
          <span className="pill pill-brand">{circle.streakDays}-day streak</span>
          <Link href="/circle" className="btn btn-ghost btn-sm">Manage circle</Link>
        </div>
      </div>

      {/* who is ordering */}
      <div className="panel mt-6 flex flex-wrap items-center gap-3 p-3">
        <span className="pl-1 text-[10.5px] uppercase tracking-[0.16em] text-[var(--color-faint)]">Adding as</span>
        <div className="flex flex-wrap gap-1.5">
          {circle.members.map((m) => (
            <button
              key={m.id}
              onClick={() => setActiveMember(m.id)}
              className={`flex items-center gap-1.5 rounded-full border px-2 py-1 text-[11.5px] transition ${
                activeMember === m.id
                  ? "border-[var(--color-brand)]/60 bg-[var(--color-brand)]/12 text-white"
                  : "border-white/10 bg-white/3 text-[var(--color-soft)] hover:border-white/25"
              }`}
            >
              <Avatar initials={m.initials} tint={m.tint} size={18} />
              {m.name.split(" ")[0]}
              {memberSubtotal(m.id) > 0 && (
                <span className="tabular ml-1 text-[10px] text-[var(--color-brand2)]">{inr(memberSubtotal(m.id))}</span>
              )}
            </button>
          ))}
          <Link href="/circle" className="grid h-7 w-7 place-items-center rounded-full border border-dashed border-white/20 text-[13px] text-[var(--color-soft)] hover:border-white/40">
            +
          </Link>
        </div>
        <span className="ml-auto text-[10.5px] text-[var(--color-faint)]">One cart, everyone&rsquo;s names attached</span>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-[1fr_352px]">
        <div>
          {/* restaurant rail */}
          <div className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
            {RESTAURANTS.map((r) => {
              const active = r.id === restaurantId;
              return (
                <button
                  key={r.id}
                  onClick={() => setRestaurantId(r.id)}
                  className={`min-w-[190px] shrink-0 rounded-2xl border p-3 text-left transition ${
                    active
                      ? "border-[var(--color-brand)]/60 bg-[var(--color-brand)]/10"
                      : "border-white/8 bg-white/3 hover:border-white/20"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[12.5px] font-semibold">{r.name}</span>
                    <span className="text-[10px] text-[var(--color-brand2)]">{r.rating}★</span>
                  </div>
                  <p className="mt-0.5 text-[10.5px] text-[var(--color-faint)]">
                    {r.cuisines.slice(0, 2).join(" · ")} · {r.distanceKm} km
                  </p>
                  <p className="mt-1.5 text-[10px] text-[var(--color-mint)]">batch ETA {r.batchEtaMins} min</p>
                </button>
              );
            })}
          </div>

          {/* filters */}
          <div className="mt-4 flex flex-wrap items-center gap-2 rounded-2xl border border-white/8 bg-white/3 p-2">
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search the menu…"
              className="min-w-[160px] flex-1 bg-transparent px-2 text-[12.5px] outline-none placeholder:text-[var(--color-faint)]"
            />
            <button
              onClick={() => setVegOnly((v) => !v)}
              className={`rounded-full border px-2.5 py-1 text-[10.5px] ${vegOnly ? "border-[var(--color-mint)]/50 bg-[var(--color-mint)]/12 text-[var(--color-mint)]" : "border-white/10 text-[var(--color-soft)]"}`}
            >
              Pure veg
            </button>
            <button
              onClick={() => setBestOnly((v) => !v)}
              className={`rounded-full border px-2.5 py-1 text-[10.5px] ${bestOnly ? "border-[var(--color-brand)]/50 bg-[var(--color-brand)]/12 text-[var(--color-brand2)]" : "border-white/10 text-[var(--color-soft)]"}`}
            >
              Bestsellers
            </button>
          </div>

          {/* menu */}
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {menu.map((m) => {
              const qty = qtyFor(m.id, activeMember);
              return (
                <div key={m.id} className="panel group flex gap-3 p-3 transition hover:border-white/20">
                  <div className="grid h-[74px] w-[74px] shrink-0 place-items-center rounded-xl bg-gradient-to-br from-white/10 to-white/2 text-[30px]">
                    {m.emoji}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start gap-1.5">
                      <DietDot diet={m.diet} />
                      <h3 className="text-[12.5px] font-semibold leading-snug">{m.name}</h3>
                      {m.bestseller && <span className="pill pill-brand !px-1.5 !py-0 !text-[8.5px]">★</span>}
                    </div>
                    <p className="mt-1 line-clamp-2 text-[10.5px] leading-snug text-[var(--color-faint)]">{m.desc}</p>
                    <div className="mt-2 flex items-center justify-between">
                      <span className="tabular text-[13px] font-bold">{inr(m.price)}</span>
                      {qty === 0 ? (
                        <button
                          onClick={() => add(activeMember, restaurant.id, m.id)}
                          className="rounded-lg border border-[var(--color-brand)]/50 bg-[var(--color-brand)]/12 px-3 py-1 text-[11px] font-semibold text-[var(--color-brand2)] transition hover:bg-[var(--color-brand)]/22"
                        >
                          Add
                        </button>
                      ) : (
                        <div className="flex items-center gap-2 rounded-lg border border-[var(--color-brand)]/50 bg-[var(--color-brand)]/12 px-1.5 py-0.5">
                          <button onClick={() => setQty(`${restaurant.id}::${m.id}::${activeMember}`, qty - 1)} className="px-1 text-[13px] text-[var(--color-brand2)]">−</button>
                          <span className="tabular text-[11.5px] font-bold text-white">{qty}</span>
                          <button onClick={() => setQty(`${restaurant.id}::${m.id}::${activeMember}`, qty + 1)} className="px-1 text-[13px] text-[var(--color-brand2)]">+</button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
            {menu.length === 0 && (
              <p className="col-span-full rounded-xl border border-white/8 bg-white/3 p-6 text-center text-[12px] text-[var(--color-soft)]">
                Nothing in this kitchen matches that filter. Try the biryani place.
              </p>
            )}
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2 rounded-2xl border border-white/8 bg-white/3 p-3 text-[10.5px] text-[var(--color-faint)]">
            <span className="pill !text-[9.5px]">{restaurant.area}</span>
            <span>{restaurant.ratingCount.toLocaleString("en-IN")} ratings</span>
            <span>·</span>
            <span>solo ETA {restaurant.etaMins} min</span>
            <span>·</span>
            <span className="text-[var(--color-mint)]">batched ETA {restaurant.batchEtaMins} min</span>
            <span className="ml-auto">Menu cached through Swiggy MCP · refreshed 2 min ago</span>
          </div>
        </div>

        {/* cart */}
        <div className="lg:sticky lg:top-20 lg:self-start">
          <div className="panel p-4">
            <div className="flex items-center justify-between">
              <p className="text-[13px] font-semibold">The shared cart</p>
              <button onClick={clear} className="text-[10.5px] text-[var(--color-faint)] hover:text-white">Clear</button>
            </div>

            <div className="mt-3 max-h-[280px] space-y-2 overflow-y-auto pr-1">
              {details.length === 0 && (
                <div className="rounded-xl border border-dashed border-white/12 p-6 text-center">
                  <p className="text-[12px] text-[var(--color-soft)]">Nothing here yet.</p>
                  <p className="mt-1 text-[10.5px] text-[var(--color-faint)]">Add a dish — the fee ladder starts moving immediately.</p>
                </div>
              )}
              {details.map((d) => (
                <div key={d.key} className="flex items-center gap-2.5 rounded-xl bg-white/3 px-2.5 py-2">
                  <Avatar initials={d.member?.initials ?? "??"} tint={d.member?.tint ?? "#666"} size={20} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[11.5px] font-medium">{d.item.name}</p>
                    <p className="text-[9.5px] text-[var(--color-faint)]">{d.member?.name.split(" ")[0]} · {d.restaurant.name}</p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button onClick={() => setQty(d.key, d.qty - 1)} className="grid h-5 w-5 place-items-center rounded border border-white/12 text-[11px] text-[var(--color-soft)]">−</button>
                    <span className="tabular w-3 text-center text-[11px]">{d.qty}</span>
                    <button onClick={() => setQty(d.key, d.qty + 1)} className="grid h-5 w-5 place-items-center rounded border border-white/12 text-[11px] text-[var(--color-soft)]">+</button>
                  </div>
                  <span className="tabular w-10 text-right text-[11px] font-semibold">{inr(d.item.price * d.qty)}</span>
                </div>
              ))}
            </div>

            <div className="mt-4 border-t border-white/8 pt-4">
              <QuotePanel quote={quote} compact />
            </div>

            <Link
              href="/checkout"
              className={`btn btn-primary mt-4 w-full ${quote.headcount === 0 ? "pointer-events-none opacity-40" : ""}`}
            >
              Split the bill · {inr(quote.total)}
            </Link>
            <div className="mt-2 flex items-center justify-between text-[10px] text-[var(--color-faint)]">
              <button onClick={() => removeMemberItems(activeMember)} className="hover:text-white">
                Remove my items
              </button>
              <Link href="/copilot" className="hover:text-white">Ask the copilot →</Link>
            </div>
          </div>

          <div className="panel mt-3 p-4">
            <p className="text-[10.5px] uppercase tracking-[0.16em] text-[var(--color-faint)]">Delivery</p>
            <p className="mt-1.5 text-[12px] font-semibold">{circle.dropPoint}</p>
            <p className="mt-0.5 text-[10.5px] text-[var(--color-soft)]">
              Scheduled for {new Date(circle.window.arriveISO).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" })} · cut-off {new Date(circle.window.cutoffISO).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" })}
            </p>
            <div className="mt-2 flex gap-2">
              <Link href="/circle" className="btn btn-ghost btn-sm flex-1">Change point</Link>
              <Link href="/track" className="btn btn-ghost btn-sm flex-1">Track live</Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

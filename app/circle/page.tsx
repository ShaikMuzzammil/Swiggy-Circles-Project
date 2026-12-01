"use client";

import Link from "next/link";
import { useState } from "react";
import { useCircle } from "@/lib/store";
import { DROP_POINTS } from "@/lib/data";
import { Avatar } from "@/components/ui";
import { clock } from "@/lib/format";

export default function CirclePage() {
  const { circle, join, leave, setDropPoint, setStreak, lines } = useCircle();
  const [name, setName] = useState("");
  const [copied, setCopied] = useState(false);

  const invite = `https://swiggy-circles.vercel.app/circle?join=${circle.joinCode}`;

  async function copy() {
    try {
      await navigator.clipboard.writeText(invite);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-[1240px] px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Circle · {circle.campus}</p>
          <h1 className="mt-2 text-[32px] font-bold tracking-[-0.045em]">{circle.name}</h1>
          <p className="mt-1.5 text-[13px] text-[var(--color-soft)]">
            A persistent group with a streak. Invite once, order every week — no group chat archaeology.
          </p>
        </div>
        <div className="flex gap-2">
          <span className="pill pill-brand">{circle.members.length} members</span>
          <span className="pill pill-mint">{circle.streakDays}-day streak</span>
          <Link href="/store" className="btn btn-primary btn-sm">Open the menu →</Link>
        </div>
      </div>

      <div className="mt-6 grid gap-5 lg:grid-cols-[1fr_380px]">
        <div className="space-y-5">
          {/* members */}
          <div className="panel p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-[15px] font-bold">Who is in this circle</h2>
              <span className="text-[10.5px] text-[var(--color-faint)]">adding food is per-person</span>
            </div>
            <div className="mt-4 grid gap-2 sm:grid-cols-2">
              {circle.members.map((m) => {
                const mine = lines.filter((l) => l.memberId === m.id);
                return (
                  <div key={m.id} className="flex items-center gap-3 rounded-xl border border-white/8 bg-white/3 p-2.5">
                    <Avatar initials={m.initials} tint={m.tint} size={34} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[12.5px] font-semibold">
                        {m.name} {m.isYou && <span className="pill ml-1 !px-1.5 !py-0 !text-[8.5px]">you</span>}
                      </p>
                      <p className="text-[10px] text-[var(--color-faint)]">Room {m.room} · {mine.length} items</p>
                    </div>
                    {!m.isYou && (
                      <button onClick={() => leave(m.id)} className="text-[10px] text-[var(--color-faint)] hover:text-[var(--color-rose)]">
                        remove
                      </button>
                    )}
                  </div>
                );
              })}
            </div>

            <form
              className="mt-4 flex gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                join(name);
                setName("");
              }}
            >
              <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Add a floor-mate by name…" className="field" />
              <button type="submit" className="btn btn-ghost">Invite</button>
            </form>
            <p className="mt-2 text-[10.5px] text-[var(--color-faint)]">
              Adding a member immediately unlocks the next fee tier — the ladder is in <span className="mono">lib/pricing.ts</span>.
            </p>
          </div>

          {/* drop point */}
          <div className="panel p-5">
            <h2 className="text-[15px] font-bold">Where the batch lands</h2>
            <p className="mt-1 text-[11.5px] text-[var(--color-soft)]">
              Staffed partner counters — no lockers, no capex, someone accountable for hot food.
            </p>
            <div className="mt-4 space-y-2">
              {DROP_POINTS.map((d) => {
                const active = circle.dropPoint === d.name;
                return (
                  <button
                    key={d.id}
                    onClick={() => setDropPoint(d.name)}
                    className={`flex w-full items-center gap-3 rounded-xl border p-3 text-left transition ${
                      active ? "border-[var(--color-brand)]/55 bg-[var(--color-brand)]/10" : "border-white/8 bg-white/3 hover:border-white/20"
                    }`}
                  >
                    <span className={`grid h-8 w-8 place-items-center rounded-full text-[13px] ${active ? "gradient-brand text-black" : "bg-white/6 text-[var(--color-soft)]"}`}>
                      {active ? "✓" : "◎"}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-[12.5px] font-semibold">{d.name}</p>
                      <p className="text-[10.5px] text-[var(--color-faint)]">{d.host} · {d.walkMins} min walk · holds {d.capacity}/window</p>
                    </div>
                    {active && <span className="pill pill-mint !text-[9.5px]">selected</span>}
                  </button>
                );
              })}
            </div>
          </div>

          {/* timeline */}
          <div className="panel p-5">
            <h2 className="text-[15px] font-bold">Today&rsquo;s batch window</h2>
            <div className="mt-5 grid grid-cols-3 gap-3">
              {[
                { k: "Cut-off", v: clock(circle.window.cutoffISO), d: "last add to cart" },
                { k: "Kitchen run", v: clock(circle.window.dispatchISO), d: "one prep list" },
                { k: "At the counter", v: clock(circle.window.arriveISO), d: "pickup opens" },
              ].map((s, i) => (
                <div key={s.k} className="relative rounded-xl border border-white/8 bg-white/3 p-3">
                  <span className="mono text-[9.5px] text-[var(--color-brand2)]">0{i + 1}</span>
                  <p className="tabular mt-2 text-[17px] font-bold">{s.v}</p>
                  <p className="mt-0.5 text-[10.5px] font-medium">{s.k}</p>
                  <p className="text-[9.5px] text-[var(--color-faint)]">{s.d}</p>
                </div>
              ))}
            </div>
            <div className="mt-4 flex items-center gap-2 text-[10.5px] text-[var(--color-faint)]">
              <span className="live-dot" /> Window rolls forward automatically so the demo never shows a dead clock.
            </div>
          </div>
        </div>

        <div className="space-y-4 lg:sticky lg:top-20 lg:self-start">
          {/* invite */}
          <div className="panel-hot p-5">
            <p className="text-[10.5px] uppercase tracking-[0.18em] text-[var(--color-brand2)]">Invite to this circle</p>
            <p className="mt-3 text-[32px] font-bold tracking-[0.12em]">{circle.joinCode}</p>
            <p className="mt-1 text-[11px] text-[var(--color-soft)]">Share the code or the link. One tap joins the cart.</p>
            <div className="mt-4 flex items-center gap-2 rounded-xl border border-white/10 bg-black/30 px-3 py-2">
              <span className="mono min-w-0 flex-1 truncate text-[10px] text-[var(--color-soft)]">{invite}</span>
              <button onClick={copy} className="shrink-0 rounded-lg bg-white/10 px-2 py-1 text-[10px] font-semibold hover:bg-white/20">
                {copied ? "Copied" : "Copy"}
              </button>
            </div>
            <div className="mt-4 grid place-items-center rounded-xl bg-white p-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={`/api/invite/${circle.joinCode}/qr?url=${encodeURIComponent(invite)}`}
                alt={`QR code to join ${circle.name}`}
                width={132}
                height={132}
              />
            </div>
            <p className="mt-2 text-center text-[9.5px] text-[var(--color-faint)]">Scan in the hostel corridor</p>
          </div>

          {/* streak */}
          <div className="panel p-5">
            <div className="flex items-center justify-between">
              <p className="text-[12.5px] font-semibold">Circle streak</p>
              <span className="pill pill-brand">{circle.streakDays} days</span>
            </div>
            <div className="mt-3 flex gap-1.5">
              {Array.from({ length: 7 }).map((_, i) => (
                <span key={i} className={`h-8 flex-1 rounded-lg ${i < Math.min(7, circle.streakDays) ? "gradient-brand" : "bg-white/7"}`} />
              ))}
            </div>
            <p className="mt-3 text-[10.5px] leading-relaxed text-[var(--color-soft)]">
              Five consecutive days unlocks ₹4 off the delivery fee permanently. Streaks are the retention mechanic —
              and the reason people open Swiggy on a Tuesday.
            </p>
            <div className="mt-3 flex gap-2">
              <button onClick={() => setStreak(circle.streakDays + 1)} className="btn btn-ghost btn-sm flex-1">+1 day</button>
              <button onClick={() => setStreak(0)} className="btn btn-ghost btn-sm">reset</button>
            </div>
          </div>

          <div className="panel p-5">
            <p className="text-[12.5px] font-semibold">Why a circle, not a group order?</p>
            <ul className="mt-3 space-y-2 text-[11px] leading-relaxed text-[var(--color-soft)]">
              <li className="flex gap-2"><span className="text-[var(--color-brand2)]">→</span> The cart persists between orders, so nobody re-asks.</li>
              <li className="flex gap-2"><span className="text-[var(--color-brand2)]">→</span> The fee is earned down by members, not charged to one person.</li>
              <li className="flex gap-2"><span className="text-[var(--color-brand2)]">→</span> Payments settle before dispatch — no chasing, ever.</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}

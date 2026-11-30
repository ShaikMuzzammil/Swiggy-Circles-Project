"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useCircle, lineDetails } from "@/lib/store";
import { Avatar, KV } from "@/components/ui";
import { Countdown } from "@/components/Countdown";
import { QuotePanel } from "@/components/QuotePanel";
import { COUPONS } from "@/lib/data";
import { inr } from "@/lib/format";

export default function CheckoutPage() {
  const { circle, quote, lines, mode, setMode, tip, setTip, coupon, setCoupon, place } = useCircle();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [code, setCode] = useState("");
  const [nudge, setNudge] = useState("");
  const details = lineDetails(lines, circle.members);

  useEffect(() => {
    fetch("/api/auth")
      .then((r) => r.json())
      .then((j) => j.user?.email && setEmail((e) => e || j.user.email))
      .catch(() => {});
  }, []);

  async function onPlace() {
    if (!email.includes("@")) return setError("Add an email so we can send the pickup code.");
    setBusy(true);
    setError("");
    try {
      const order = await place(email, note);
      router.push(`/track?id=${order.id}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Order failed");
      setBusy(false);
    }
  }

  function applyCoupon() {
    const c = code.trim().toUpperCase();
    if (!c) return;
    if (!COUPONS[c]) {
      setNudge("That code does not exist. Try CAMPUS50.");
      return;
    }
    setCoupon(c);
    setNudge(`${c} applied · ${COUPONS[c].label}`);
    setCode("");
  }

  async function sendNudge(member: { name: string; total: number }) {
    setNudge("sending…");
    try {
      const res = await fetch("/api/email", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          kind: "nudge",
          to: email || "demo@campus.edu",
          payload: { from: "Priya", amount: member.total, memberCount: quote.headcount, streak: circle.streakDays, orderId: "CIR-DRAFT" },
        }),
      });
      const j = await res.json();
      setNudge(j.ok ? (j.simulated ? "Rendered in the demo mailbox ✓" : `Sent to ${email} ✓`) : j.error);
    } catch {
      setNudge("Network error");
    }
  }

  return (
    <div className="mx-auto w-full max-w-[1240px] px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="pill pill-brand">checkout</span>
            <Countdown targetISO={circle.window.cutoffISO} label="cut-off in" />
            <span className="pill">{quote.headcount} paying members</span>
          </div>
          <h1 className="mt-3 text-[32px] font-bold tracking-[-0.045em]">Split it before it ships.</h1>
          <p className="mt-1.5 max-w-2xl text-[13px] text-[var(--color-soft)]">
            Each member authorises their own UPI share. Nobody fronts {inr(quote.total)} and nobody chases anybody.
          </p>
        </div>
        <Link href="/store" className="btn btn-ghost btn-sm">← Back to menu</Link>
      </div>

      <div className="mt-6 grid gap-5 lg:grid-cols-[1.3fr_0.7fr]">
        <div className="space-y-4">
          {/* fulfilment */}
          <div className="panel p-5">
            <p className="text-[10.5px] uppercase tracking-[0.16em] text-[var(--color-faint)]">How it reaches you</p>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              {[
                { id: "hub" as const, t: "Partner counter pickup", price: 24, d: `${circle.dropPoint} · short walk · one code`, tag: "recommended" },
                { id: "door" as const, t: "Hostel doorstep", price: 54, d: "Runner carries it from the counter to your room", tag: "late nights" },
              ].map((o) => {
                const on = mode === o.id;
                return (
                  <button
                    key={o.id}
                    onClick={() => setMode(o.id)}
                    className={`rounded-2xl border p-4 text-left transition ${
                      on ? "border-[var(--color-brand)]/60 bg-[var(--color-brand)]/10" : "border-white/8 bg-white/3 hover:border-white/20"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <p className="text-[13px] font-semibold">{o.t}</p>
                      <span className={`grid h-4 w-4 place-items-center rounded-full border ${on ? "border-[var(--color-brand)]" : "border-white/25"}`}>
                        {on && <span className="h-2 w-2 rounded-full bg-[var(--color-brand)]" />}
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] leading-relaxed text-[var(--color-soft)]">{o.d}</p>
                    <div className="mt-2 flex items-center gap-1.5">
                      <span className="tabular text-[11.5px] font-bold">base {inr(o.price)}</span>
                      <span className="pill !px-1.5 !py-0 !text-[9px]">{o.tag}</span>
                    </div>
                  </button>
                );
              })}
            </div>
            <p className="mt-2.5 text-[11.5px] text-[var(--color-soft)]">
              After unlocks the circle pays <b className="text-white">{inr(quote.deliveryFee)}</b> for {quote.headcount} people —{" "}
              {inr(quote.deliveryFee / Math.max(1, quote.headcount))} each.
            </p>
          </div>

          {/* split */}
          <div className="panel overflow-hidden">
            <div className="flex items-center justify-between border-b border-white/8 px-5 py-3.5">
              <div>
                <p className="text-[13px] font-semibold">UPI split</p>
                <p className="text-[10.5px] text-[var(--color-faint)]">Each share is authorised separately · settles before dispatch</p>
              </div>
              <span className="pill pill-mint">{quote.headcount} paying</span>
            </div>
            <div className="divide-y divide-white/6">
              {quote.perMember.map((p) => {
                const m = circle.members.find((x) => x.id === p.memberId);
                return (
                  <div key={p.memberId} className="flex items-center gap-3 px-5 py-3">
                    <Avatar initials={m?.initials ?? "?"} tint={m?.tint ?? "#666"} size={30} />
                    <div className="min-w-0 flex-1">
                      <p className="text-[12.5px] font-semibold">
                        {p.name} {m?.isYou && <span className="text-[var(--color-faint)]">· you</span>}
                      </p>
                      <p className="text-[10.5px] text-[var(--color-faint)]">
                        {p.itemCount} items {inr(p.items)} · fee {inr(p.shareFee)} · GST incl.
                      </p>
                    </div>
                    <p className="tabular text-[13px] font-bold">{inr(p.total)}</p>
                    <span className="pill mono !text-[9px]">{p.name.split(" ")[0].toLowerCase()}@upi</span>
                  </div>
                );
              })}
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/8 bg-white/2 px-5 py-3">
              <p className="text-[11px] text-[var(--color-soft)]">Somebody dragging their feet? Send the settle link.</p>
              <button className="btn btn-ghost btn-sm" onClick={() => sendNudge(quote.perMember[1] ?? quote.perMember[0])}>
                Email a settle link
              </button>
            </div>
            {nudge && <p className="px-5 pb-3 text-[10.5px] font-medium text-[var(--color-mint)]">{nudge}</p>}
          </div>

          {/* items */}
          <div className="panel p-5">
            <p className="text-[10.5px] uppercase tracking-[0.16em] text-[var(--color-faint)]">
              In this run · {quote.uniqueItems} distinct dishes · {details.length} lines
            </p>
            <div className="mt-3 divide-y divide-white/6">
              {details.map((d) => (
                <div key={d.key} className="flex items-center gap-2 py-2">
                  <span className="text-[14px]">{d.item.emoji}</span>
                  <span className="min-w-0 flex-1 truncate text-[12px]">
                    {d.item.name} <span className="text-[var(--color-faint)]">× {d.qty}</span>
                  </span>
                  <span className="pill !px-1.5 !py-0 !text-[9px]">{d.member?.name.split(" ")[0]}</span>
                  <span className="tabular w-14 text-right text-[11.5px] font-semibold">{inr(d.item.price * d.qty)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* summary */}
        <div className="space-y-4 lg:sticky lg:top-20 lg:self-start">
          <div className="panel p-5">
            <QuotePanel quote={quote} />

            <div className="mt-4 space-y-2">
              <div className="flex gap-1.5">
                {[0, 10, 20, 30].map((t) => (
                  <button
                    key={t}
                    onClick={() => setTip(t)}
                    className={`flex-1 rounded-lg border px-1 py-1.5 text-[11px] font-semibold transition ${
                      tip === t ? "border-[var(--color-brand)]/60 bg-[var(--color-brand)]/12 text-[var(--color-brand2)]" : "border-white/10 text-[var(--color-soft)]"
                    }`}
                  >
                    {t === 0 ? "No tip" : `₹${t}`}
                  </button>
                ))}
              </div>

              <div className="flex gap-1.5">
                <input
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && applyCoupon()}
                  placeholder="Coupon code"
                  className="field !py-1.5 !text-[11px]"
                />
                <button onClick={applyCoupon} className="btn btn-ghost btn-sm">Apply</button>
              </div>
              <div className="flex flex-wrap gap-1">
                {Object.keys(COUPONS).map((c) => (
                  <button
                    key={c}
                    onClick={() => {
                      setCoupon(coupon === c ? null : c);
                      setNudge(coupon === c ? "" : `${c} applied · ${COUPONS[c].label}`);
                    }}
                    className={`mono rounded border px-1.5 py-0.5 text-[9.5px] ${
                      coupon === c ? "border-[var(--color-mint)]/50 bg-[var(--color-mint)]/10 text-[var(--color-mint)]" : "border-white/10 text-[var(--color-faint)]"
                    }`}
                  >
                    {c}
                  </button>
                ))}
              </div>
              {coupon && (
                <p className="text-[10.5px] text-[var(--color-mint)]">
                  {COUPONS[coupon]?.label} applied · save {inr(quote.discount)}
                </p>
              )}
            </div>

            <div className="mt-4 space-y-2">
              <label className="text-[10.5px] font-semibold uppercase tracking-[0.12em] text-[var(--color-faint)]" htmlFor="email">
                Receipt + pickup code to
              </label>
              <input id="email" className="field" type="email" placeholder="you@college.edu" value={email} onChange={(e) => setEmail(e.target.value)} />
              <input className="field" placeholder="Note for the kitchen (optional)" value={note} onChange={(e) => setNote(e.target.value)} maxLength={160} />
            </div>

            {error && <p className="mt-2 text-[11px] text-[var(--color-rose)]">{error}</p>}

            <button className="btn btn-primary mt-3 w-full !py-3" onClick={onPlace} disabled={busy || quote.uniqueItems === 0}>
              {busy ? "Locking the kitchen run…" : `Place order · ${inr(quote.total)}`}
            </button>
            <p className="mt-2 text-center text-[10px] leading-relaxed text-[var(--color-faint)]">
              Prototype · no money moves. Places a simulated order through the Swiggy MCP path and emails a real receipt
              if <span className="mono">RESEND_API_KEY</span> is set.
            </p>
          </div>

          <div className="panel p-4">
            <div className="flex items-baseline justify-between">
              <p className="text-[11px] font-semibold">What the kitchen sees</p>
              <span className="pill !text-[9px]">prep list</span>
            </div>
            <p className="mt-1.5 text-[11.5px] leading-relaxed text-[var(--color-soft)]">
              A locked cart becomes one prep list: {quote.uniqueItems} dishes, {quote.headcount} names, one batch. Ready
              by {new Date(circle.window.dispatchISO).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" })}.
            </p>
            <div className="mt-3">
              <KV k="Kitchens" v={new Set(lines.map((l) => l.restaurantId)).size} />
              <KV k="Rider trips saved" v={`${Math.max(0, quote.headcount - 1)}`} />
              <KV k="Ops cost / order" v={`₹${quote.opsCost.batchPerOrder}`} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

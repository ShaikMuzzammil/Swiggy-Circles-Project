"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { useCircle, lineDetails } from "@/lib/store";
import { Avatar, KV } from "@/components/ui";
import { Countdown } from "@/components/Countdown";
import { QuotePanel } from "@/components/QuotePanel";
import { COUPONS, DROP_POINTS } from "@/lib/data";
import { inr } from "@/lib/format";
import { listSlots, PAYMENT_WINDOW_MIN } from "@/lib/slots";
import type { PublicOrder } from "@/lib/types";

const STEPS = ["Review", "Split", "Pay", "Done"] as const;

const PAY_METHODS = [
  { id: "gpay", name: "Google Pay", hint: "UPI · arjun@okhdfc", icon: "G" },
  { id: "phonepe", name: "PhonePe", hint: "UPI · arjun@ybl", icon: "P" },
  { id: "paytm", name: "Paytm", hint: "UPI · 98765 43210", icon: "₹" },
  { id: "card", name: "Campus card", hint: "Saved ·•• 4412", icon: "▭" },
];

export default function CheckoutPage() {
  const { circle, quote, lines, mode, setMode, tip, setTip, coupon, setCoupon, place, setQty, removeMemberItems, setDropPoint } =
    useCircle();
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [email, setEmail] = useState("");
  const [note, setNote] = useState("");
  const [code, setCode] = useState("");
  const [nudge, setNudge] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [method, setMethod] = useState("gpay");
  const [order, setOrder] = useState<PublicOrder | null>(null);
  const slots = useMemo(() => listSlots(), []);
  const [slotId, setSlotId] = useState(slots[0]?.id ?? "now");
  const slot = slots.find((s) => s.id === slotId) ?? slots[0];

  const details = lineDetails(lines, circle.members);
  const grouped = useMemo(() => {
    const map = new Map<string, typeof details>();
    for (const d of details) map.set(d.restaurantId, [...(map.get(d.restaurantId) ?? []), d]);
    return [...map.entries()];
  }, [details]);

  useEffect(() => {
    fetch("/api/auth")
      .then((r) => r.json())
      .then((j) => j.user?.email && setEmail((e) => e || j.user.email))
      .catch(() => {});
  }, []);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [step]);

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

  async function sendNudge(name: string, amount: number) {
    setNudge("Sending…");
    try {
      const res = await fetch("/api/email", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          kind: "nudge",
          to: email || "demo@campus.edu",
          payload: { from: "Priya", amount, memberCount: quote.headcount, streak: circle.streakDays, orderId: "CIR-DRAFT" },
        }),
      });
      const j = await res.json();
      setNudge(j.ok ? (j.simulated ? `Settle link for ${name} rendered in the mailbox ✓` : `Sent to ${name} ✓`) : j.error);
    } catch {
      setNudge("Network error — try again.");
    }
  }

  async function onPlace() {
    if (!email.includes("@")) return setError("Add an email so the receipt and pickup code can reach you.");
    setBusy(true);
    setError("");
    try {
      const placed = await place(email, note, slot?.id);
      setOrder(placed);
      setStep(3);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Order failed");
    } finally {
      setBusy(false);
    }
  }

  if (order) {
    return <Confirmation order={order} onTrack={() => router.push(`/track?id=${order.id}`)} />;
  }

  const canContinue = step === 0 ? quote.uniqueItems > 0 : true;

  return (
    <div className="mx-auto w-full max-w-[1200px] px-4 pb-24 pt-6 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="pill pill-brand">Checkout</span>
            <Countdown targetISO={slot?.cutoffISO ?? circle.window.cutoffISO} label="window closes in" />
            <span className="pill">{quote.headcount} paying members</span>
          </div>
          <h1 className="mt-3 text-[30px] font-bold tracking-[-0.045em]">
            {step === 0 ? "Review the run" : step === 1 ? "Split it before it ships" : "Pay your share"}
          </h1>
        </div>
        <Link href="/store" className="btn btn-ghost btn-sm">
          ← Add more dishes
        </Link>
      </div>

      {/* step rail */}
      <div className="mt-5 grid grid-cols-4 gap-2">
        {STEPS.map((s, i) => (
          <button
            key={s}
            onClick={() => i < step && setStep(i)}
            className={`group relative rounded-xl border px-2 py-2 text-left transition ${
              i === step
                ? "border-[var(--color-brand)]/60 bg-[var(--color-brand)]/10"
                : i < step
                  ? "border-[var(--color-mint)]/30 bg-[var(--color-mint)]/5"
                  : "border-white/8 bg-white/2"
            }`}
          >
            <div className="flex items-center gap-1.5">
              <span
                className={`grid h-4 w-4 place-items-center rounded-full text-[9px] font-bold ${
                  i < step ? "bg-[var(--color-mint)] text-black" : i === step ? "gradient-brand text-black" : "bg-white/10 text-[var(--color-faint)]"
                }`}
              >
                {i < step ? "✓" : i + 1}
              </span>
              <span className={`text-[11px] font-semibold ${i === step ? "text-white" : i < step ? "text-[var(--color-mint)]" : "text-[var(--color-faint)]"}`}>{s}</span>
            </div>
            <div className="mt-1.5 h-[2px] overflow-hidden rounded-full bg-white/8">
              <div className={`h-full rounded-full ${i < step ? "w-full bg-[var(--color-mint)]" : i === step ? "w-2/3 gradient-brand" : "w-0"}`} />
            </div>
          </button>
        ))}
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-[1fr_360px]">
        <div className="space-y-4">
          {step === 0 && (
            <>
              <div className="panel p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-[10.5px] uppercase tracking-[0.16em] text-[var(--color-faint)]">How it reaches you</p>
                  <span className="pill pill-mint !text-[9.5px]">one rider, one drop</span>
                </div>
                <div className="mt-3 grid gap-2 sm:grid-cols-2">
                  {[
                    { id: "hub" as const, t: "Partner counter pickup", price: 24, d: `${circle.dropPoint.split("—")[0]} · short walk · one code`, tag: "recommended" },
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

                <div className="mt-3 grid gap-2 sm:grid-cols-2">
                  <div>
                    <p className="text-[10px] uppercase tracking-[0.14em] text-[var(--color-faint)]">Drop point</p>
                    <select value={circle.dropPoint} onChange={(e) => setDropPoint(e.target.value)} className="field mt-1 !py-2 !text-[12px]">
                      {DROP_POINTS.map((d) => (
                        <option key={d.id} value={d.name}>
                          {d.name} · {d.walkMins} min walk
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <p className="text-[10px] uppercase tracking-[0.14em] text-[var(--color-faint)]">Payment window</p>
                    <div className="mt-1 rounded-xl border border-white/10 bg-white/4 px-3 py-2">
                      <p className="text-[12px] font-semibold">Share settles in {PAYMENT_WINDOW_MIN} min</p>
                      <p className="text-[9.5px] text-[var(--color-faint)]">Unpaid shares release back to the circle</p>
                    </div>
                  </div>
                </div>

                {/* time limit: pick a campus run */}
                <div className="mt-4">
                  <div className="flex items-center justify-between">
                    <p className="text-[10px] uppercase tracking-[0.14em] text-[var(--color-faint)]">Delivery window</p>
                    <span className="pill !py-0.5 !text-[9.5px]">cart locks 12 min before dispatch</span>
                  </div>
                  <div className="mt-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                    {slots.map((s) => {
                      const on = s.id === slotId;
                      const leftMin = Math.max(0, Math.round((new Date(s.cutoffISO).getTime() - Date.now()) / 60000));
                      return (
                        <button
                          key={s.id}
                          onClick={() => setSlotId(s.id)}
                          className={`rounded-xl border p-3 text-left transition ${
                            on ? "border-[var(--color-brand)]/60 bg-[var(--color-brand)]/10" : "border-white/8 bg-white/3 hover:border-white/20"
                          }`}
                        >
                          <p className="text-[11px] font-semibold">{s.label}</p>
                          <p className="tabular mt-0.5 text-[12.5px] font-bold text-white">{s.window}</p>
                          <p className="mt-1 text-[9.5px] text-[var(--color-faint)]">
                            {s.isNow ? `~${s.etaMins} min` : `${leftMin} min to lock`}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <p className="mt-2.5 text-[11.5px] text-[var(--color-soft)]">
                  After unlocks the circle pays <b className="text-white">{inr(quote.deliveryFee)}</b> for {quote.headcount} people —{" "}
                  {inr(quote.deliveryFee / Math.max(1, quote.headcount))} each.
                </p>
              </div>

              <div className="panel overflow-hidden">
                <div className="flex items-center justify-between border-b border-white/8 px-5 py-3">
                  <div>
                    <p className="text-[13px] font-semibold">Your run · {quote.uniqueItems} dishes</p>
                    <p className="text-[10px] text-[var(--color-faint)]">Every line keeps the name of the person who ordered it</p>
                  </div>
                  <Link href="/store" className="text-[10.5px] text-[var(--color-brand2)] hover:underline">
                    + add dishes
                  </Link>
                </div>
                <div className="divide-y divide-white/6">
                  {grouped.map(([rid, rows]) => {
                    const r = rows[0].restaurant;
                    return (
                      <div key={rid} className="px-5 py-3">
                        <div className="flex items-center gap-2">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={r.image} alt="" className="h-7 w-7 rounded-md object-cover" />
                          <p className="text-[11.5px] font-semibold">{r.name}</p>
                          <span className="pill !py-0 !text-[9px]">{rows.length} lines</span>
                          <span className="ml-auto text-[9.5px] text-[var(--color-mint)]">batch {r.batchEtaMins} min</span>
                        </div>
                        <div className="mt-2 space-y-1.5">
                          {rows.map((d) => (
                            <div key={d.key} className="flex items-center gap-2">
                              <span className="text-[13px]">{d.item.emoji}</span>
                              <span className="min-w-0 flex-1 truncate text-[11.5px]">{d.item.name}</span>
                              <span className="pill !px-1.5 !py-0 !text-[8.5px]">{d.member?.name.split(" ")[0]}</span>
                              <div className="flex items-center gap-1">
                                <button onClick={() => setQty(d.key, d.qty - 1)} className="grid h-5 w-5 place-items-center rounded border border-white/12 text-[10px]">−</button>
                                <span className="tabular w-3 text-center text-[10.5px]">{d.qty}</span>
                                <button onClick={() => setQty(d.key, d.qty + 1)} className="grid h-5 w-5 place-items-center rounded border border-white/12 text-[10px]">+</button>
                              </div>
                              <span className="tabular w-12 text-right text-[11px] font-semibold">{inr(d.item.price * d.qty)}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                  {grouped.length === 0 && <p className="px-5 py-8 text-center text-[12px] text-[var(--color-soft)]">The cart is empty. Add dishes first.</p>}
                </div>
              </div>
            </>
          )}

          {step === 1 && (
            <>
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
                        <button
                          onClick={() => sendNudge(p.name, p.total)}
                          className="rounded-lg border border-white/12 px-2 py-1 text-[9.5px] text-[var(--color-soft)] hover:border-white/30 hover:text-white"
                        >
                          request
                        </button>
                      </div>
                    );
                  })}
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/8 bg-white/2 px-5 py-3">
                  <p className="text-[11px] text-[var(--color-soft)]">The fee is split by headcount; items stay with their owner.</p>
                  <button className="btn btn-ghost btn-sm" onClick={() => quote.perMember[0] && sendNudge(quote.perMember[0].name, quote.perMember[0].total)}>
                    Email all settle links
                  </button>
                </div>
                {nudge && <p className="px-5 pb-3 text-[10.5px] font-medium text-[var(--color-mint)]">{nudge}</p>}
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="panel p-4">
                  <p className="text-[11px] font-semibold">Why this split works</p>
                  <p className="mt-1.5 text-[10.5px] leading-relaxed text-[var(--color-soft)]">
                    No one fronts {inr(quote.total)}. Each person authorises only their own share, so the “who owes whom”
                    conversation never happens.
                  </p>
                </div>
                <div className="panel p-4">
                  <p className="text-[11px] font-semibold">What if someone drops?</p>
                  <p className="mt-1.5 text-[10.5px] leading-relaxed text-[var(--color-soft)]">
                    Remove their lines and the fee re-splits instantly. If the circle falls below the unlock tier, the fee
                    steps back up before payment.
                  </p>
                  <div className="mt-2 space-y-1">
                    {circle.members.slice(1, 3).map((m) => (
                      <button key={m.id} onClick={() => removeMemberItems(m.id)} className="text-[10px] text-[var(--color-faint)] hover:text-[var(--color-rose)]">
                        Remove {m.name.split(" ")[0]}’s items
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </>
          )}

          {step === 2 && (
            <>
              <div className="panel p-5">
                <p className="text-[10.5px] uppercase tracking-[0.16em] text-[var(--color-faint)]">Payment method</p>
                <div className="mt-3 grid gap-2 sm:grid-cols-2">
                  {PAY_METHODS.map((m) => (
                    <button
                      key={m.id}
                      onClick={() => setMethod(m.id)}
                      className={`flex items-center gap-3 rounded-xl border p-3 text-left transition ${
                        method === m.id ? "border-[var(--color-brand)]/60 bg-[var(--color-brand)]/10" : "border-white/8 bg-white/3 hover:border-white/20"
                      }`}
                    >
                      <span className="grid h-8 w-8 place-items-center rounded-lg bg-white/8 text-[13px] font-bold">{m.icon}</span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-[12px] font-semibold">{m.name}</span>
                        <span className="block text-[10px] text-[var(--color-faint)]">{m.hint}</span>
                      </span>
                      <span className={`h-3.5 w-3.5 rounded-full border ${method === m.id ? "border-[var(--color-brand)] bg-[var(--color-brand)]" : "border-white/25"}`} />
                    </button>
                  ))}
                </div>
                <p className="mt-2 text-[10px] text-[var(--color-faint)]">
                  Simulated payment · the prototype records the authorisation and marks the order paid.
                </p>
              </div>

              <div className="panel p-5">
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label htmlFor="email" className="text-[10.5px] font-semibold uppercase tracking-[0.12em] text-[var(--color-faint)]">
                      Receipt + pickup code to
                    </label>
                    <input id="email" className="field mt-1" type="email" placeholder="you@college.edu" value={email} onChange={(e) => setEmail(e.target.value)} />
                  </div>
                  <div>
                    <label htmlFor="note" className="text-[10.5px] font-semibold uppercase tracking-[0.12em] text-[var(--color-faint)]">
                      Kitchen note (optional)
                    </label>
                    <input id="note" className="field mt-1" placeholder="Less spicy, extra raita…" value={note} onChange={(e) => setNote(e.target.value)} maxLength={160} />
                  </div>
                </div>

                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  <div>
                    <p className="text-[10.5px] font-semibold uppercase tracking-[0.12em] text-[var(--color-faint)]">Coupon</p>
                    <div className="mt-1 flex gap-1.5">
                      <input
                        value={code}
                        onChange={(e) => setCode(e.target.value)}
                        onKeyDown={(e) => e.key === "Enter" && applyCoupon()}
                        placeholder="CAMPUS50"
                        className="field !py-2 !text-[11.5px]"
                      />
                      <button onClick={applyCoupon} className="btn btn-ghost btn-sm">
                        Apply
                      </button>
                    </div>
                    <div className="mt-1.5 flex flex-wrap gap-1">
                      {Object.keys(COUPONS).map((c) => (
                        <button
                          key={c}
                          onClick={() => {
                            setCoupon(coupon === c ? null : c);
                            setNudge(coupon === c ? "" : `${c} applied · ${COUPONS[c].label}`);
                          }}
                          className={`mono rounded border px-1.5 py-0.5 text-[9px] ${
                            coupon === c ? "border-[var(--color-mint)]/50 bg-[var(--color-mint)]/10 text-[var(--color-mint)]" : "border-white/10 text-[var(--color-faint)]"
                          }`}
                        >
                          {c}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <p className="text-[10.5px] font-semibold uppercase tracking-[0.12em] text-[var(--color-faint)]">Tip the rider (per person)</p>
                    <div className="mt-1 flex gap-1.5">
                      {[0, 10, 20, 30].map((t) => (
                        <button
                          key={t}
                          onClick={() => setTip(t)}
                          className={`flex-1 rounded-lg border px-1 py-2 text-[11px] font-semibold transition ${
                            tip === t ? "border-[var(--color-brand)]/60 bg-[var(--color-brand)]/12 text-[var(--color-brand2)]" : "border-white/10 text-[var(--color-soft)]"
                          }`}
                        >
                          {t === 0 ? "None" : `₹${t}`}
                        </button>
                      ))}
                    </div>
                    {coupon && <p className="mt-1.5 text-[10px] text-[var(--color-mint)]">{COUPONS[coupon]?.label} · saves {inr(quote.discount)}</p>}
                  </div>
                </div>
                {nudge && <p className="mt-2 text-[10.5px] text-[var(--color-mint)]">{nudge}</p>}
                {error && <p className="mt-2 text-[11px] text-[var(--color-rose)]">{error}</p>}
              </div>

              <div className="panel p-5">
                <p className="text-[11px] font-semibold">What the kitchen sees</p>
                <p className="mt-1.5 text-[11.5px] leading-relaxed text-[var(--color-soft)]">
                  A locked cart becomes one prep list: {quote.uniqueItems} dishes, {quote.headcount} names, one batch. Ready by{" "}
                  {new Date(circle.window.dispatchISO).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" })}.
                </p>
                <div className="mt-3">
                  <KV k="Kitchens" v={new Set(lines.map((l) => l.restaurantId)).size} />
                  <KV k="Rider trips saved" v={`${Math.max(0, quote.headcount - 1)}`} />
                  <KV k="Ops cost / order" v={`₹${quote.opsCost.batchPerOrder}`} />
                </div>
              </div>
            </>
          )}
        </div>

        {/* summary */}
        <div className="space-y-4 lg:sticky lg:top-20 lg:self-start">
          <div className="panel p-5">
            <QuotePanel quote={quote} />
            {step < 2 && (
              <button className="btn btn-primary mt-4 w-full !py-3" onClick={() => setStep(step + 1)} disabled={!canContinue}>
                {step === 0 ? `Confirm items · ${inr(quote.total)}` : `Continue to payment · ${inr(quote.total)}`}
              </button>
            )}
            {step === 2 && (
              <button className="btn btn-primary mt-4 w-full !py-3" onClick={onPlace} disabled={busy || quote.uniqueItems === 0}>
                {busy ? "Locking the kitchen run…" : `Pay ${inr(quote.perMember.find((p) => p.memberId === "u_you")?.total ?? quote.total)} · authorise`}
              </button>
            )}
            {step > 0 && (
              <button className="btn btn-quiet mt-1 w-full !text-[11px]" onClick={() => setStep(step - 1)}>
                ← back
              </button>
            )}
            <p className="mt-2 text-center text-[9.5px] leading-relaxed text-[var(--color-faint)]">
              Prototype · no money moves. Places a simulated order through the Swiggy MCP path and emails a real receipt if{" "}
              <span className="mono">RESEND_API_KEY</span> is set.
            </p>
          </div>

          <div className="panel p-4">
            <p className="text-[10px] uppercase tracking-[0.16em] text-[var(--color-faint)]">Delivery</p>
            <p className="mt-1.5 text-[12px] font-semibold">{circle.dropPoint}</p>
            <p className="mt-0.5 text-[10.5px] text-[var(--color-soft)]">
              {new Date(circle.window.arriveISO).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" })} · cut-off{" "}
              {new Date(circle.window.cutoffISO).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" })}
            </p>
            <div className="mt-2 flex -space-x-1.5">
              {circle.members.slice(0, 7).map((m) => (
                <Avatar key={m.id} initials={m.initials} tint={m.tint} size={22} ring />
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function Confirmation({ order, onTrack }: { order: PublicOrder; onTrack: () => void }) {
  return (
    <div className="mx-auto w-full max-w-[760px] px-4 pb-24 pt-10 sm:px-6">
      <div className="fade-up panel-hot relative overflow-hidden p-7 text-center">
        <div className="pointer-events-none absolute inset-0 opacity-40 grid-bg" />
        <div className="relative">
          <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-[var(--color-mint)] text-[24px] text-[#04120c]">✓</span>
          <p className="eyebrow mt-4">The run is locked</p>
          <h1 className="display mt-2 text-[clamp(1.8rem,4vw,2.6rem)]">One kitchen run, {order.headcount} people.</h1>
          <p className="mt-2 text-[12.5px] text-[var(--color-soft)]">
            Order <span className="mono font-semibold text-white">{order.code}</span> · {order.itemCount} items · arriving{" "}
            {new Date(order.etaISO).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" })}
          </p>

          <div className="mx-auto mt-5 grid max-w-md gap-2 sm:grid-cols-3">
            {[
              { k: "Paid", v: inr(order.total) },
              { k: "You saved", v: inr(order.saved) },
              { k: "Drop point", v: order.dropPointName.split("—")[0] },
            ].map((s) => (
              <div key={s.k} className="rounded-xl border border-white/10 bg-black/20 p-3">
                <p className="text-[9.5px] uppercase tracking-[0.12em] text-[var(--color-faint)]">{s.k}</p>
                <p className="tabular mt-0.5 text-[13.5px] font-bold">{s.v}</p>
              </div>
            ))}
          </div>

          <div className="mt-5 rounded-xl border border-white/8 bg-black/20 p-3 text-left">
            <p className="text-[10px] uppercase tracking-[0.14em] text-[var(--color-faint)]">Receipt</p>
            <p className="mt-1 text-[11px] text-[var(--color-soft)]">
              {order.emailStatus.ok
                ? order.emailStatus.simulated
                  ? "Rendered in the demo mailbox — connect Resend to send it for real."
                  : `Emailed to ${order.emailStatus.to}.`
                : `Email pending: ${order.emailStatus.error ?? "queued"}`}
            </p>
          </div>

          <div className="mt-6 flex flex-wrap justify-center gap-2">
            <button onClick={onTrack} className="btn btn-primary">
              Track the rider live →
            </button>
            <Link href="/dashboard" className="btn btn-ghost">
              Back to my account
            </Link>
            <Link href="/store" className="btn btn-quiet">
              Order again
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

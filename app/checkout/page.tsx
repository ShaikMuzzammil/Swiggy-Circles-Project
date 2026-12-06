"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { useCircle, lineDetails } from "@/lib/store";
import { KV } from "@/components/ui";
import { Countdown } from "@/components/Countdown";
import { RunClock } from "@/components/RunClock";
import { QuotePanel } from "@/components/QuotePanel";
import { COUPONS, DROP_POINTS } from "@/lib/data";
import { inr, clock } from "@/lib/format";
import { listSlots } from "@/lib/slots";
import type { PublicOrder } from "@/lib/types";

const STEPS = ["Review", "Pay", "Done"] as const;

const PAY_METHODS = [
  { id: "gpay", name: "Google Pay", hint: "UPI · arjun@okhdfc", icon: "G" },
  { id: "phonepe", name: "PhonePe", hint: "UPI · arjun@ybl", icon: "P" },
  { id: "paytm", name: "Paytm", hint: "UPI · 98765 43210", icon: "₹" },
  { id: "card", name: "Campus card", hint: "Saved ·•• 4412", icon: "▭" },
];

export default function CheckoutPage() {
  const { quote, lines, mode, setMode, tip, setTip, coupon, setCoupon, place, setQty, dropPoint, setDropPoint, slotId, setSlotId, batchSize } =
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
  const slot = slots.find((s) => s.id === slotId) ?? slots[0];
  const lateFee = slot?.status === "late" ? slot.lateFee : 0;

  const details = lineDetails(lines);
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

  async function onPlace() {
    if (!email.includes("@")) return setError("Add an email so the receipt and OTP can reach you.");
    setBusy(true);
    setError("");
    try {
      const placed = await place(email, note, slot?.id);
      setOrder(placed.order);
      setStep(2);
    } catch (e) {
      const err = e as Error & { status?: number; code?: string };
      if (err.status === 401 || err.code === "auth") {
        router.push("/login?next=/checkout");
        return;
      }
      setError(err.message || "Order failed");
    } finally {
      setBusy(false);
    }
  }

  if (order) {
    const stored =
      typeof window !== "undefined"
        ? (() => {
            try {
              return (JSON.parse(localStorage.getItem("sc_order_tokens") ?? "{}") as Record<string, string>)[order.id];
            } catch {
              return undefined;
            }
          })()
        : undefined;
    return <Confirmation order={order} onTrack={() => router.push(`/track?id=${order.id}${stored ? `&token=${stored}` : ""}`)} />;
  }

  return (
    <div className="mx-auto w-full max-w-[1200px] px-4 pb-24 pt-6 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="pill pill-brand">Checkout</span>
            <Countdown targetISO={slot?.cutoffISO ?? new Date().toISOString()} label={slot?.status === "late" ? "run leaves in" : "kitchen locks in"} />
            <span className="pill">{batchSize} in this run</span>
            {lateFee > 0 && <span className="pill pill-rose">late fee +{inr(lateFee)}</span>}
          </div>
          <h1 className="mt-3 text-[30px] font-bold tracking-[-0.045em]">
            {step === 0 ? "Review your run" : "Pay once, directly"}
          </h1>
          <p className="mt-1 text-[12px] text-[var(--color-soft)]">
            No split bill, no member list. You pay for your own food; the batch lowers the delivery fee.
          </p>
        </div>
        <Link href="/store" className="btn btn-ghost btn-sm">
          ← Add more dishes
        </Link>
      </div>

      <div className="mt-4">
        <RunClock lateFee={lateFee || 25} />
      </div>

      <div className="mt-5 grid grid-cols-3 gap-2">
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
                  <p className="text-[10.5px] uppercase tracking-[0.16em] text-[var(--color-faint)]">When it reaches you</p>
                  <span className="pill pill-mint !text-[9.5px]">time-limited run</span>
                </div>

                <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                  {slots.map((s) => {
                    const on = s.id === slotId;
                    const leftMin = s.minutesToCutoff;
                    return (
                      <button
                        key={s.id}
                        onClick={() => setSlotId(s.id)}
                        className={`rounded-xl border p-3 text-left transition ${
                          on ? "border-[var(--color-brand)]/60 bg-[var(--color-brand)]/10" : "border-white/8 bg-white/3 hover:border-white/20"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <p className="text-[11px] font-semibold">{s.label}</p>
                          {s.status === "late" && <span className="rounded bg-[var(--color-rose)]/15 px-1 py-0.5 text-[8px] font-bold uppercase text-[var(--color-rose)]">late</span>}
                        </div>
                        <p className="tabular mt-0.5 text-[12.5px] font-bold text-white">{s.window}</p>
                        <p className="mt-1 text-[9.5px] text-[var(--color-faint)]">
                          {s.isNow ? `~${s.etaMins} min` : s.status === "late" ? `+${inr(s.lateFee)} after cut-off` : `${leftMin} min to cut-off`}
                        </p>
                      </button>
                    );
                  })}
                </div>

                <p className="mt-2.5 text-[11.5px] leading-relaxed text-[var(--color-soft)]">
                  {slot?.status === "late" ? (
                    <>
                      This run is past its kitchen cut-off. You can still join with a{" "}
                      <b className="text-[var(--color-rose)]">{inr(lateFee)} priority fee</b>; the kitchen adds it to the
                      sealed batch. Pick the next run to avoid it.
                    </>
                  ) : (
                    <>
                      The cart closes 15 minutes before the kitchen locks the batch. After that a {inr(25)} late fee applies,
                      and once the rider leaves the run is closed.
                    </>
                  )}
                </p>
              </div>

              <div className="panel p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-[10.5px] uppercase tracking-[0.16em] text-[var(--color-faint)]">How it reaches you</p>
                  <span className="pill pill-mint !text-[9.5px]">one rider, one drop</span>
                </div>
                <div className="mt-3 grid gap-2 sm:grid-cols-2">
                  {[
                    { id: "hub" as const, t: "Counter pickup", price: 29, d: "Collect at the campus counter with your OTP · recommended", tag: "recommended" },
                    { id: "door" as const, t: "Hostel doorstep", price: 59, d: "Runner carries the bag from the counter to your room", tag: "late nights" },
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
                          <span className="tabular text-[11.5px] font-bold">from {inr(o.price)}</span>
                          <span className="pill !px-1.5 !py-0 !text-[9px]">{o.tag}</span>
                        </div>
                      </button>
                    );
                  })}
                </div>
                <div className="mt-3">
                  <p className="text-[10px] uppercase tracking-[0.14em] text-[var(--color-faint)]">Drop point</p>
                  <select value={dropPoint} onChange={(e) => setDropPoint(e.target.value)} className="field mt-1 !py-2 !text-[12px]">
                    {DROP_POINTS.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name} · {d.walkMins} min walk
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="panel overflow-hidden">
                <div className="flex items-center justify-between border-b border-white/8 px-5 py-3">
                  <div>
                    <p className="text-[13px] font-semibold">Your items · {quote.itemCount}</p>
                    <p className="text-[10px] text-[var(--color-faint)]">One order, one payment</p>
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
                          <span className="pill !py-0 !text-[9px]">{rows.length} dishes</span>
                          <span className="ml-auto text-[9.5px] text-[var(--color-mint)]">batch {r.batchEtaMins} min</span>
                        </div>
                        <div className="mt-2 space-y-1.5">
                          {rows.map((d) => (
                            <div key={d.key} className="flex items-center gap-2">
                              <span className="text-[13px]">{d.item.emoji}</span>
                              <span className="min-w-0 flex-1 truncate text-[11.5px]">{d.item.name}</span>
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
                  Simulated payment · the prototype records one direct authorisation for this order. Nobody else owes anything.
                </p>
              </div>

              <div className="panel p-5">
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label htmlFor="email" className="text-[10.5px] font-semibold uppercase tracking-[0.12em] text-[var(--color-faint)]">
                      Receipt + OTP to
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
                    <p className="text-[10.5px] font-semibold uppercase tracking-[0.12em] text-[var(--color-faint)]">Tip the rider</p>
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
                  One prep list: {quote.uniqueItems} dishes for {quote.batchSize} order{quote.batchSize === 1 ? "" : "s"} in this run. The batch is sealed at the cut-off
                  {slot?.status === "open" ? ` (${slot.minutesToCutoff} min left)` : " — this one is already sealed"}.
                </p>
                <div className="mt-3">
                  <KV k="Kitchens" v={new Set(lines.map((l) => l.restaurantId)).size} />
                  <KV k="Run" v={`${slot?.label} · ${slot?.window}`} />
                  <KV k="Late fee" v={lateFee ? inr(lateFee) : "none"} />
                  <KV k="Ops cost / order" v={`₹${quote.opsCost.batchPerOrder}`} />
                </div>
              </div>
            </>
          )}
        </div>

        <div className="space-y-4 lg:sticky lg:top-20 lg:self-start">
          <div className="panel p-5">
            <QuotePanel quote={quote} />
            {step < 2 && (
              <button
                className="btn btn-primary mt-4 w-full !py-3"
                onClick={() => (step === 0 ? setStep(1) : onPlace())}
                disabled={quote.uniqueItems === 0 || busy}
              >
                {step === 0 ? `Continue to payment · ${inr(quote.total)}` : busy ? "Locking the kitchen run…" : `Pay ${inr(quote.total)} · authorise`}
              </button>
            )}
            {step === 1 && (
              <button className="btn btn-quiet mt-1 w-full !text-[11px]" onClick={() => setStep(0)}>
                ← back to the run
              </button>
            )}
            <p className="mt-2 text-center text-[9.5px] leading-relaxed text-[var(--color-faint)]">
              Prototype · no money moves. The order, OTP and session are written to the database before this page changes, and
              the receipt is emailed through Gmail SMTP to you and to the operator.
            </p>
          </div>

          <div className="panel p-4">
            <p className="text-[10px] uppercase tracking-[0.16em] text-[var(--color-faint)]">Delivery</p>
            <p className="mt-1.5 text-[12px] font-semibold">{DROP_POINTS.find((d) => d.id === dropPoint)?.name ?? DROP_POINTS[0].name}</p>
            <p className="mt-0.5 text-[10.5px] text-[var(--color-soft)]">
              {slot?.window} · {slot?.status === "late" ? "late add-on applies" : "cut-off open"}
            </p>
            <div className="mt-2 rounded-lg border border-white/8 bg-white/3 px-2.5 py-2">
              <p className="text-[9.5px] uppercase tracking-[0.12em] text-[var(--color-faint)]">Handover</p>
              <p className="mt-0.5 text-[11px] text-[var(--color-soft)]">A 4-digit OTP is generated after payment. The rider types it to close the drop.</p>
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
          <h1 className="display mt-2 text-[clamp(1.8rem,4vw,2.6rem)]">Paid once. One kitchen run.</h1>
          <p className="mt-2 text-[12.5px] text-[var(--color-soft)]">
            Order <span className="mono font-semibold text-white">{order.code}</span> · {order.itemCount} items · arriving{" "}
            {clock(order.etaISO)}
          </p>

          <div className="mx-auto mt-5 max-w-sm rounded-2xl border border-[var(--color-brand)]/40 bg-black/30 p-4">
            <p className="text-[9.5px] uppercase tracking-[0.16em] text-[var(--color-faint)]">Handover OTP</p>
            <p className="mt-1 text-[38px] font-bold tracking-[0.28em]">{order.handoverOtp}</p>
            <p className="text-[10px] text-[var(--color-soft)]">Read these 4 digits to your rider at the drop point.</p>
          </div>

          <div className="mx-auto mt-4 grid max-w-md gap-2 sm:grid-cols-3">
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

          <div className="mx-auto mt-4 grid max-w-lg gap-2 text-left sm:grid-cols-2">
            <div className="rounded-xl border border-white/8 bg-black/20 p-3">
              <p className="text-[10px] uppercase tracking-[0.14em] text-[var(--color-faint)]">Receipt</p>
              <p className={`mt-1 text-[11px] ${order.emailStatus.ok ? "text-[var(--color-mint)]" : "text-[var(--color-rose)]"}`}>
                {order.emailStatus.ok ? `Emailed to ${order.emailStatus.to}` : `Not sent: ${order.emailStatus.error ?? "email is not configured"}`}
              </p>
              <p className="mt-1 text-[9.5px] text-[var(--color-faint)]">A copy goes to the operator inbox, never the other way round.</p>
            </div>
            <div className="rounded-xl border border-white/8 bg-black/20 p-3">
              <p className="text-[10px] uppercase tracking-[0.14em] text-[var(--color-faint)]">Privacy after ordering</p>
              <p className="mt-1 text-[10.5px] leading-relaxed text-[var(--color-soft)]">
                Your name, email and OTP are visible only to you, your assigned rider and the password-gated ops desk. Other
                students only see that a batch is moving.
              </p>
            </div>
          </div>

          <div className="mx-auto mt-4 max-w-lg rounded-xl border border-white/8 bg-black/20 p-4 text-left">
            <p className="text-[10px] uppercase tracking-[0.14em] text-[var(--color-faint)]">What happens next</p>
            <ol className="mt-2 space-y-1.5 text-[10.5px] leading-relaxed text-[var(--color-soft)]">
              <li><b className="text-white">1.</b> The kitchen batch stays open until the cut-off, then seals your dishes.</li>
              <li><b className="text-white">2.</b> A partner claims the whole run; you get their name, vehicle and phone by email.</li>
              <li><b className="text-white">3.</b> Watch the live map, distance and ETA, and chat with the rider in the tracker.</li>
              <li><b className="text-white">4.</b> Read the 4-digit OTP at the drop point. The order closes only when the rider types it.</li>
            </ol>
          </div>

          <div className="mt-6 flex flex-wrap justify-center gap-2">
            <button onClick={onTrack} className="btn btn-primary">
              Track the rider live →
            </button>
            <Link href="/account" className="btn btn-ghost">
              My orders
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

"use client";

// Checkout, four steps: review → delivery & batch slot → pay → confirmation.
// Order is created server-side (server-authoritative pricing), then the user's
// share is "paid" through the demo gateway (UPI QR / card), clearly labelled as
// a simulation. The confirmation screen carries the pickup OTP + email status.

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import Link from "next/link";
import { Avatar, Badge, Button, Card, LiveBadge, Sheet } from "@/components/ui";
import { api, useCart, useLive, useQuote, useSession, useToast } from "@/lib/client";
import { inr, timeHM, dateDM } from "@/lib/fmt";
import { findItem, findRestaurant } from "@/lib/data";
import type { Hub, PublicOrder } from "@/lib/types";

type Step = 1 | 2 | 3 | 4;

export default function CheckoutPage() {
  const router = useRouter();
  const { lines, circle, hubId, clear } = useCart();
  const { data: catalog } = useLive<{ hubs: Hub[] }>("/api/catalog", 60000);
  const { user } = useSession();
  const { push } = useToast();
  const [step, setStep] = useState<Step>(1);
  const [mode, setMode] = useState<"hub" | "door">("hub");
  const [windowId, setWindowId] = useState<string>("");
  const [tip, setTip] = useState(0);
  const [coupon] = useState<string | null>(null);
  const { quote } = useQuote(hubId, mode, tip, coupon);
  const [form, setForm] = useState({ name: "", email: "", phone: "", room: "", note: "" });
  const [payOpen, setPayOpen] = useState(false);
  const [payMethod, setPayMethod] = useState<"upi" | "card">("upi");
  const [placed, setPlaced] = useState<PublicOrder | null>(null);
  const [busy, setBusy] = useState(false);

  const hub = catalog?.hubs.find((h) => h.id === hubId) ?? catalog?.hubs[0];
  const you = circle.members[0];

  // Available batch windows for the hub (the "time limit" options).
  const windows = useMemo(() => {
    if (!hub) return [];
    const out: { id: string; label: string; cutoff: string; arrive: string; tomorrow: boolean }[] = [];
    const now = new Date();
    for (let dayOffset = 0; dayOffset < 2 && out.length < 4; dayOffset++) {
      for (const w of hub.windows) {
        const [h, m] = w.cutoff.split(":").map(Number);
        const cutoff = new Date(now);
        cutoff.setDate(cutoff.getDate() + dayOffset);
        cutoff.setHours(h, m, 0, 0);
        if (cutoff.getTime() > now.getTime() + 60_000) {
          const [ah, am] = w.arrive.split(":").map(Number);
          const arrive = new Date(cutoff);
          arrive.setHours(ah, am, 0, 0);
          out.push({ id: w.id, label: w.label, cutoff: timeHM(cutoff), arrive: `${timeHM(arrive)}${dayOffset > 0 ? " (tomorrow)" : ""}`, tomorrow: dayOffset > 0 });
          if (out.length >= 4) break;
        }
      }
    }
    return out;
  }, [hub]);

  const chosen = windows.find((w) => w.id === windowId) ?? windows[0];
  const drop = hub?.dropPoints.find((d) => d.id === circle.dropPointId) ?? hub?.dropPoints[0];

  if (lines.length === 0 && !placed) {
    return (
      <Card className="mx-auto max-w-md p-8 text-center">
        <div className="text-3xl">🛒</div>
        <div className="mt-2 font-bold text-zinc-200">Cart is empty</div>
        <Link href="/store" className="mt-3 inline-block text-xs font-bold text-swiggy">Browse kitchens →</Link>
      </Card>
    );
  }

  // ── Step 4: confirmation ──────────────────────────────────────────────────
  if (step === 4 && placed) {
    return (
      <div className="mx-auto max-w-lg space-y-4 py-4 text-center">
        <div className="animate-rise card relative overflow-hidden p-6">
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-emerald-500/10 to-transparent" />
          <div className="text-5xl">🎉</div>
          <h1 className="mt-2 font-display text-3xl font-semibold text-white">Order confirmed</h1>
          <p className="mt-1 text-sm text-zinc-400">
            Locked into the <b className="text-zinc-200">{placed.windowLabel}</b> · arrival {timeHM(placed.arriveISO)} · {placed.hubName}
          </p>

          <div className="mx-auto mt-5 max-w-xs rounded-2xl border border-dashed border-swiggy/60 bg-swiggy/10 p-5">
            <div className="text-[10px] font-bold uppercase tracking-widest text-zinc-500">Pickup / handover code</div>
            <div className="stat-num mt-1 text-4xl font-extrabold tracking-[0.3em] text-swiggy">{placed.pickupCode}</div>
            <div className="mt-1 text-[11px] text-zinc-500">{placed.mode === "hub" ? placed.dropPointName : "Show to the campus runner"}</div>
          </div>

          <div className="mt-5 flex flex-wrap justify-center gap-2">
            <Badge tone={placed.emailStatus.simulated ? "amber" : placed.emailStatus.ok ? "mint" : "red"}>
              📧 {placed.emailStatus.simulated ? "email recorded (simulated — add RESEND_API_KEY to send)" : placed.emailStatus.ok ? "confirmation email sent" : "email failed"}
            </Badge>
            <Badge tone="sky">🤖 placed via Swiggy MCP · {placed.mcp.tools.length} tool calls</Badge>
            <Badge tone="orange">🚐 {placed.route.distanceKm} km route</Badge>
          </div>

          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link href={`/orders/${placed.id}`}>
              <Button size="lg">Track live on the map →</Button>
            </Link>
            <Link href="/store">
              <Button size="lg" variant="outline">Back to kitchens</Button>
            </Link>
          </div>
        </div>
        <Card className="p-4 text-left text-xs text-zinc-500">
          <div className="font-bold text-zinc-300">What happens next</div>
          <ol className="mt-2 list-inside list-decimal space-y-1">
            <li>Kitchen confirms and cooks the batch ({placed.restaurantIds.length} kitchen{placed.restaurantIds.length > 1 ? "s" : ""} in one run).</li>
            <li>Van dispatches — you get an email with route info, and the map goes live.</li>
            <li>{placed.mode === "hub" ? `Ready-for-pickup email with your OTP lands at ${placed.email}.` : `A campus runner picks it up and rides to ${placed.dropPointName}.`}</li>
            <li>Receipt email with everyone&apos;s payment status on delivery.</li>
          </ol>
        </Card>
      </div>
    );
  }

  const placeOrder = async () => {
    setBusy(true);
    try {
      const { order } = await api<{ id: string; order: PublicOrder }>("/api/orders", {
        method: "POST",
        body: JSON.stringify({
          lines,
          circleId: circle.id,
          hubId,
          dropPointId: circle.dropPointId,
          mode,
          windowId: chosen?.id ?? hub?.windows[0].id,
          tip,
          coupon,
          name: form.name || user?.name || you.name.replace(" (Arjun)", ""),
          email: form.email || user?.email || "",
          phone: form.phone || user?.phone || "",
          room: form.room || user?.room || you.room,
          note: form.note,
        }),
      });
      setPlaced(order);
      setPayOpen(true);
    } catch (e) {
      push(e instanceof Error ? e.message : "Could not place order", "err");
    } finally {
      setBusy(false);
    }
  };

  const completePayment = async () => {
    if (!placed) return;
    setBusy(true);
    try {
      const updated = await api<PublicOrder>(`/api/orders/${placed.id}/pay`, {
        method: "POST",
        body: JSON.stringify({ memberId: you.id, method: payMethod, vpa: payMethod === "upi" ? "arjun@okhdfcbank" : "card •••• 4242" }),
      });
      setPlaced(updated);
      setPayOpen(false);
      clear();
      setStep(4);
    } catch (e) {
      push(e instanceof Error ? e.message : "Payment failed", "err");
    } finally {
      setBusy(false);
    }
  };

  const stepTabs = [
    { n: 1, label: "Review" },
    { n: 2, label: "Delivery & slot" },
    { n: 3, label: "Pay" },
    { n: 4, label: "Done" },
  ];

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      {/* Stepper */}
      <div className="flex items-center gap-1.5">
        {stepTabs.map((t, i) => (
          <div key={t.n} className="flex flex-1 items-center gap-1.5">
            <div
              className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                step > t.n ? "bg-mint text-white" : step === t.n ? "bg-swiggy text-white" : "bg-surface2 text-zinc-500"
              }`}
            >
              {step > t.n ? "✓" : t.n}
            </div>
            <span className={`hidden text-[11px] font-semibold sm:block ${step >= t.n ? "text-zinc-200" : "text-zinc-600"}`}>{t.label}</span>
            {i < stepTabs.length - 1 && <div className={`h-0.5 flex-1 rounded ${step > t.n ? "bg-mint" : "bg-line"}`} />}
          </div>
        ))}
      </div>

      {/* Step 1: review */}
      {step === 1 && (
        <Card className="p-5">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-zinc-100">Review the circle&apos;s order</h2>
            <Link href="/cart" className="text-xs font-semibold text-swiggy">edit cart</Link>
          </div>
          <div className="mt-4 space-y-2">
            {lines.map((l) => {
              const item = findItem(l.restaurantId, l.itemId);
              const member = circle.members.find((m) => m.id === l.memberId);
              if (!item || !member) return null;
              return (
                <div key={l.key} className="flex items-center gap-3 text-sm">
                  <Avatar name={member.name} tint={member.tint} size={22} />
                  <span className="min-w-0 flex-1 truncate text-zinc-300">
                    <span className="font-semibold text-white">{l.qty}×</span> {item.name}
                    <span className="text-zinc-500"> · for {member.name.split(" ")[0]}</span>
                  </span>
                  <span className="stat-num text-zinc-200">{inr(item.price * l.qty)}</span>
                </div>
              );
            })}
          </div>
          <div className="mt-4 border-t border-line pt-3 text-sm">
            <div className="flex justify-between text-zinc-400">
              <span>Items ({new Set(lines.map((l) => l.itemId)).size} dishes · {quote?.headcount ?? 0} members)</span>
              <span className="stat-num">{inr(quote?.itemTotal ?? 0)}</span>
            </div>
            <div className="mt-1 flex justify-between text-zinc-400">
              <span>Est. total incl. fees</span>
              <span className="stat-num font-bold text-white">{inr(quote?.total ?? 0)}</span>
            </div>
            <div className="mt-1 text-xs text-emerald-300">Circle saves {inr(quote?.soloComparison.saved ?? 0)} vs solo orders</div>
          </div>
          <Button size="lg" className="mt-5 w-full" onClick={() => setStep(2)}>
            Choose delivery & slot →
          </Button>
        </Card>
      )}

      {/* Step 2: delivery + window */}
      {step === 2 && (
        <Card className="p-5">
          <h2 className="font-bold text-zinc-100">How should it arrive?</h2>
          <div className="mt-3 space-y-2">
            <button
              onClick={() => setMode("hub")}
              className={`flex w-full items-center justify-between rounded-xl border p-4 text-left ${mode === "hub" ? "border-swiggy/60 bg-swiggy/10" : "border-line bg-surface2"}`}
            >
              <div>
                <div className="text-sm font-bold text-zinc-100">📍 Hub pickup</div>
                <div className="mt-0.5 text-xs text-zinc-500">{drop?.name} · {drop?.walkMins} min walk · food held hot at 65°C</div>
              </div>
              <span className="font-bold text-swiggy">+₹{hub?.hubPickupFee}</span>
            </button>
            <button
              onClick={() => setMode("door")}
              className={`flex w-full items-center justify-between rounded-xl border p-4 text-left ${mode === "door" ? "border-swiggy/60 bg-swiggy/10" : "border-line bg-surface2"}`}
            >
              <div>
                <div className="text-sm font-bold text-zinc-100">🛵 Doorstep</div>
                <div className="mt-0.5 text-xs text-zinc-500">Campus runner delivers to {drop?.name} area blocks</div>
              </div>
              <span className="font-bold text-swiggy">+₹{hub?.doorstepFee}</span>
            </button>
          </div>

          <h3 className="mt-5 text-sm font-bold text-zinc-100">Pick a batch window</h3>
          <p className="mt-1 text-xs text-zinc-500">Orders close at the cut-off — the kitchen then cooks one run for the whole hub.</p>
          <div className="mt-3 space-y-2">
            {windows.map((w) => (
              <button
                key={w.id + w.cutoff}
                onClick={() => setWindowId(w.id)}
                className={`flex w-full items-center justify-between rounded-xl border p-3.5 text-left ${chosen?.id === w.id ? "border-swiggy/60 bg-swiggy/10" : "border-line bg-surface2"}`}
              >
                <div>
                  <div className="text-sm font-semibold text-zinc-100">{w.label}</div>
                  <div className="mt-0.5 text-xs text-zinc-500">cut-off {w.cutoff} · hot at your hub {w.arrive}</div>
                </div>
                <div className="flex items-center gap-2">
                  {w.tomorrow && <Badge>tomorrow</Badge>}
                  <Badge tone="orange">🚐 van</Badge>
                </div>
              </button>
            ))}
          </div>

          <div className="mt-5 flex gap-3">
            <Button variant="ghost" onClick={() => setStep(1)}>← Back</Button>
            <Button size="lg" className="flex-1" onClick={() => setStep(3)}>Continue to pay →</Button>
          </div>
        </Card>
      )}

      {/* Step 3: details + pay */}
      {step === 3 && (
        <Card className="p-5">
          <h2 className="font-bold text-zinc-100">Your details & payment</h2>
          <p className="mt-1 text-xs text-zinc-500">The confirmation, dispatch and OTP emails go to this address.</p>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <input value={form.name || user?.name || ""} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} placeholder="Full name" className="rounded-xl border border-line bg-surface2 px-4 py-3 text-sm text-zinc-100 placeholder-zinc-600 outline-none focus:border-swiggy/50" />
            <input value={form.phone || user?.phone || ""} onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))} placeholder="Phone" className="rounded-xl border border-line bg-surface2 px-4 py-3 text-sm text-zinc-100 placeholder-zinc-600 outline-none focus:border-swiggy/50" />
            <input type="email" value={form.email || user?.email || ""} onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))} placeholder="Email for updates" className="sm:col-span-2 rounded-xl border border-line bg-surface2 px-4 py-3 text-sm text-zinc-100 placeholder-zinc-600 outline-none focus:border-swiggy/50" />
          </div>

          <div className="mt-4 rounded-xl border border-line bg-surface2 p-4">
            <div className="flex justify-between text-sm">
              <span className="text-zinc-400">To pay now (your share)</span>
              <span className="stat-num font-bold text-white">{inr(placed ? 0 : quote?.perMember.find((m) => m.memberId === you.id)?.total ?? quote?.total ?? 0)}</span>
            </div>
            <div className="mt-1 text-[11px] text-zinc-600">
              {quote?.perMember.filter((m) => m.memberId !== you.id).length ?? 0} other member(s) get UPI settle requests by email.
            </div>
          </div>

          <div className="mt-5 flex gap-3">
            <Button variant="ghost" onClick={() => setStep(2)}>← Back</Button>
            <Button size="lg" className="flex-1" disabled={busy || !form.email && !user?.email} onClick={placeOrder}>
              {busy ? "Locking the batch…" : `Pay ${inr(quote?.perMember.find((m) => m.memberId === you.id)?.total ?? quote?.total ?? 0)} →`}
            </Button>
          </div>
          {!form.email && !user?.email && <div className="mt-2 text-center text-xs text-amber-400">Email is required — that&apos;s where your OTP and route updates land.</div>}
        </Card>
      )}

      {/* Demo payment gateway sheet */}
      <Sheet open={payOpen} onClose={() => {}} title="Swiggy Pay (demo gateway)" wide>
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-300">
          Simulation — no real money moves. A production build swaps this sheet for Razorpay/UPI intent.
        </div>
        <div className="mt-4 grid gap-2 sm:grid-cols-2">
          <button
            onClick={() => setPayMethod("upi")}
            className={`rounded-xl border p-4 text-left ${payMethod === "upi" ? "border-swiggy/60 bg-swiggy/10" : "border-line bg-surface2"}`}
          >
            <div className="text-sm font-bold text-zinc-100">UPI</div>
            <div className="mt-1 text-xs text-zinc-500">arjun@okhdfcbank · any UPI app</div>
          </button>
          <button
            onClick={() => setPayMethod("card")}
            className={`rounded-xl border p-4 text-left ${payMethod === "card" ? "border-swiggy/60 bg-swiggy/10" : "border-line bg-surface2"}`}
          >
            <div className="text-sm font-bold text-zinc-100">Card</div>
            <div className="mt-1 text-xs text-zinc-500">•••• 4242 · Visa · 12/28</div>
          </button>
        </div>
        <div className="mt-4 flex items-center justify-between rounded-xl border border-line bg-surface2 p-4">
          <div>
            <div className="text-xs text-zinc-500">Paying your share</div>
            <div className="stat-num text-xl font-extrabold text-white">{inr(placed?.payments.find((p) => p.memberId === you.id)?.amount ?? 0)}</div>
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={placed ? `/api/invite/${placed.id}/qr` : "/api/invite/demo/qr"} alt="UPI QR" className="h-20 w-20 rounded-lg bg-white p-1" />
        </div>
        <Button size="lg" className="mt-4 w-full" disabled={busy} onClick={completePayment}>
          {busy ? "Authorising…" : `Authorise ${inr(placed?.payments.find((p) => p.memberId === you.id)?.amount ?? 0)} →`}
        </Button>
      </Sheet>
    </div>
  );
}

"use client";

// The shared cart: every line knows who it is for. The fee ladder updates live
// from the server (batch count), coupons and tips re-quote, and the tier choice
// (hub pickup vs doorstep) previews before checkout.

import Link from "next/link";
import { useState } from "react";
import { Badge, Button, Card, Empty, FeeLadder } from "@/components/ui";
import { Avatar } from "@/components/ui";
import { api, useCart, useLive, useQuote, useToast } from "@/lib/client";
import { inr } from "@/lib/fmt";
import { findItem, findRestaurant } from "@/lib/data";
import type { Hub } from "@/lib/types";

const COUPON_LIST = ["CAMPUS50", "FIRSTCIRCLE", "HOSTEL10", "LATE15"];

export default function CartPage() {
  const { lines, setQty, removeLine, clear, circle, hubId } = useCart();
  const { data: catalog } = useLive<{ hubs: Hub[] }>("/api/catalog", 60000);
  const [mode, setMode] = useState<"hub" | "door">("hub");
  const [tip, setTip] = useState(0);
  const [coupon, setCoupon] = useState<string | null>(null);
  const [couponInput, setCouponInput] = useState("");
  const { quote, refresh } = useQuote(hubId, mode, tip, coupon);
  const { push } = useToast();
  const hub = catalog?.hubs.find((h) => h.id === hubId) ?? catalog?.hubs[0];

  if (lines.length === 0) {
    return (
      <Empty
        icon="🛒"
        title="The circle cart is empty"
        hint="Open any kitchen and add items — each item is tagged with the member it's for, so everyone's order rides in one batch."
      />
    );
  }

  const byMember = circle.members
    .map((m) => ({ member: m, lines: lines.filter((l) => l.memberId === m.id) }))
    .filter((g) => g.lines.length > 0);

  const applyCoupon = () => {
    const code = couponInput.trim().toUpperCase();
    if (!code) return;
    // Validation happens server-side in the quote; unknown codes just give ₹0 off.
    setCoupon(code);
    refresh();
    push(`Coupon ${code} applied — the server re-validates it at checkout`, "ok");
  };

  return (
    <div className="grid gap-5 lg:grid-cols-[1.15fr_0.85fr]">
      {/* Lines */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h1 className="font-display text-2xl font-semibold text-white">Circle cart</h1>
          <button onClick={clear} className="text-xs font-semibold text-zinc-500 hover:text-red-400">
            Clear all
          </button>
        </div>

        {byMember.map(({ member, lines: mLines }) => (
          <Card key={member.id} className="p-4">
            <div className="mb-3 flex items-center gap-2">
              <Avatar name={member.name} tint={member.tint} size={28} />
              <span className="text-sm font-bold text-zinc-100">{member.name}</span>
              {member.isYou && <Badge>(you)</Badge>}
              <span className="ml-auto text-xs text-zinc-500">
                {inr(mLines.reduce((s, l) => s + (findItem(l.restaurantId, l.itemId)?.price ?? 0) * l.qty, 0))}
              </span>
            </div>
            <div className="space-y-2.5">
              {mLines.map((l) => {
                const item = findItem(l.restaurantId, l.itemId);
                if (!item) return null;
                return (
                  <div key={l.key} className="flex items-center gap-3">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={item.image} alt={item.name} className="h-12 w-12 rounded-lg object-cover" />
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-semibold text-zinc-100">{item.name}</div>
                      <div className="text-xs text-zinc-500">{findRestaurant(l.restaurantId)?.name}</div>
                    </div>
                    <div className="flex items-center rounded-lg border border-line">
                      <button onClick={() => setQty(l.key, l.qty - 1)} className="px-2.5 py-1 text-swiggy">−</button>
                      <span className="stat-num w-6 text-center text-xs font-bold text-white">{l.qty}</span>
                      <button onClick={() => setQty(l.key, Math.min(l.qty + 1, item.maxQty ?? 6))} className="px-2.5 py-1 text-swiggy">＋</button>
                    </div>
                    <div className="stat-num w-14 text-right text-sm font-bold text-zinc-200">{inr(item.price * l.qty)}</div>
                    <button onClick={() => removeLine(l.key)} className="text-zinc-600 hover:text-red-400">✕</button>
                  </div>
                );
              })}
            </div>
          </Card>
        ))}

        <Card className="p-4">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold uppercase tracking-wider text-zinc-500">Solo comparison</span>
          </div>
          <div className="mt-2 text-sm text-zinc-400">
            Same basket as {quote?.headcount ?? "—"} separate Swiggy orders:{" "}
            <span className="line-through">{inr(quote?.soloComparison.total ?? 0)}</span>{" "}
            <span className="font-bold text-emerald-300">→ {inr(quote?.total ?? 0)}</span> together — saving{" "}
            <span className="font-bold text-emerald-300">{inr(quote?.soloComparison.saved ?? 0)}</span>
          </div>
        </Card>
      </div>

      {/* Bill */}
      <div className="space-y-4 lg:sticky lg:top-24 lg:self-start">
        <Card className="p-5">
          <h2 className="text-sm font-bold text-zinc-100">Delivery tier</h2>
          <div className="mt-3 space-y-2">
            <button
              onClick={() => setMode("hub")}
              className={`flex w-full items-center justify-between rounded-xl border p-3.5 text-left ${mode === "hub" ? "border-swiggy/60 bg-swiggy/10" : "border-line bg-surface2"}`}
            >
              <div>
                <div className="text-sm font-semibold text-zinc-100">📍 Hub pickup</div>
                <div className="text-xs text-zinc-500">{hub?.dropPoints.find((d) => d.id === circle.dropPointId)?.name ?? "Your campus hub counter"}</div>
              </div>
              <span className="font-bold text-swiggy">+₹{hub?.hubPickupFee ?? 9}</span>
            </button>
            <button
              onClick={() => setMode("door")}
              className={`flex w-full items-center justify-between rounded-xl border p-3.5 text-left ${mode === "door" ? "border-swiggy/60 bg-swiggy/10" : "border-line bg-surface2"}`}
            >
              <div>
                <div className="text-sm font-semibold text-zinc-100">🛵 Doorstep</div>
                <div className="text-xs text-zinc-500">Campus runner to your block</div>
              </div>
              <span className="font-bold text-swiggy">+₹{hub?.doorstepFee ?? 29}</span>
            </button>
          </div>
        </Card>

        <Card className="p-5">
          <h2 className="text-sm font-bold text-zinc-100">Batch fee ladder</h2>
          <div className="mt-3">
            {quote ? (
              <FeeLadder count={quote.batchCount} currentFee={quote.deliveryFee - (mode === "door" ? hub?.doorstepFee ?? 29 : hub?.hubPickupFee ?? 9)} baseFee={hub?.baseFee ?? 49} nextUnlock={quote.nextUnlock} ladder={hub?.ladder ?? []} />
            ) : (
              <div className="text-xs text-zinc-500">Quoting live…</div>
            )}
          </div>
        </Card>

        <Card className="p-5">
          <h2 className="text-sm font-bold text-zinc-100">Bill details</h2>
          {quote ? (
            <div className="mt-3 space-y-1.5 text-sm">
              <Row label="Item total" value={inr(quote.itemTotal)} />
              <Row label={`Delivery fee (${quote.headcount} members)`} value={inr(quote.deliveryFee)} hint={`solo today: ${inr((hub?.soloFeeToday ?? 59))}`} />
              <Row label="Platform fee" value={inr(quote.platformFee)} />
              <Row label="GST (5%)" value={inr(quote.gst, 2)} />
              {quote.tip > 0 && <Row label={`Tip (van + hub)`} value={inr(quote.tip)} />}
              {quote.discount > 0 && <Row label={`Coupon ${coupon}`} value={`−${inr(quote.discount)}`} tone="mint" />}
              <div className="mt-2 border-t border-line pt-2.5">
                <Row label="To pay" value={inr(quote.total)} big />
              </div>
            </div>
          ) : (
            <div className="mt-3 text-xs text-zinc-500">Quoting live…</div>
          )}

          <div className="mt-4 flex gap-1.5">
            {[0, 10, 20].map((t) => (
              <button
                key={t}
                onClick={() => setTip(t)}
                className={`flex-1 rounded-lg border py-1.5 text-xs font-bold transition ${tip === t ? "border-swiggy/60 bg-swiggy/15 text-swiggy" : "border-line text-zinc-400"}`}
              >
                {t === 0 ? "No tip" : `₹${t}`}
              </button>
            ))}
          </div>

          <div className="mt-3 flex gap-2">
            <input
              value={couponInput}
              onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
              placeholder="Coupon code"
              className="min-w-0 flex-1 rounded-xl border border-line bg-surface2 px-3 py-2 text-xs font-bold tracking-wide text-zinc-100 placeholder-zinc-600 outline-none focus:border-swiggy/50"
            />
            <Button size="sm" variant="dark" onClick={applyCoupon}>Apply</Button>
          </div>
          {coupon && (
            <div className="mt-2 flex items-center justify-between text-xs">
              <span className="text-zinc-500">Applied: <span className="font-bold text-swiggy">{coupon}</span></span>
              <button onClick={() => { setCoupon(null); setCouponInput(""); }} className="text-zinc-500 hover:text-red-400">remove</button>
            </div>
          )}
          <div className="mt-2 text-[10px] text-zinc-600">Try: {COUPON_LIST.join(" · ")}</div>
        </Card>

        <Link href="/checkout" className="block">
          <Button size="lg" className="w-full">
            Checkout · {inr(quote?.total ?? 0)} →
          </Button>
        </Link>
      </div>
    </div>
  );
}

function Row({ label, value, hint, big, tone }: { label: string; value: string; hint?: string; big?: boolean; tone?: "mint" }) {
  return (
    <div className="flex items-baseline justify-between gap-2">
      <span className={`text-zinc-500 ${big ? "text-sm font-bold text-zinc-200" : ""}`}>
        {label}
        {hint && <span className="ml-1 text-[10px] text-zinc-600 line-through">{hint}</span>}
      </span>
      <span className={`stat-num ${big ? "text-lg font-extrabold" : ""} ${tone === "mint" ? "text-emerald-300" : big ? "text-white" : "text-zinc-200"}`}>{value}</span>
    </div>
  );
}

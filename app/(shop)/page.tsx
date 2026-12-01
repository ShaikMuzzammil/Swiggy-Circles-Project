"use client";

// ─── Landing ─────────────────────────────────────────────────────────────────
// One screen, one story: the fee is a social problem → circles fix it → here
// is the live batch right now. Deliberately short (users hated scroll marathons).

import Link from "next/link";
import { CinematicIntro } from "@/components/intro";
import { BatchBannerCard } from "@/components/chrome";
import { Badge, Button, LiveBadge } from "@/components/ui";
import { useBatch, useCart } from "@/lib/client";
import { SURVEY } from "@/lib/data";

const STEPS = [
  { icon: "👥", title: "Start a circle", text: "Your floor already orders together on WhatsApp. Circles makes the group the unit of ordering — one persistent cart, one invite code." },
  { icon: "🛒", title: "Everyone adds their own", text: "Each member adds items for themselves. The fee ladder falls as the batch grows: ₹49 → ₹29 → ₹19 → ₹9." },
  { icon: "🚐", title: "One van, one window", text: "Orders close at a cut-off, kitchens cook one batch run, a heated van drives the real route to your campus hub." },
  { icon: "📍", title: "Pick up or doorstep", text: "Collect from the hub counter with an OTP — or a campus runner brings it to your block for a small tier fee." },
];

export default function LandingPage() {
  const { hubId } = useCart();
  const batch = useBatch(hubId);

  return (
    <>
      <CinematicIntro />

      {/* Hero */}
      <section className="relative overflow-hidden rounded-3xl border border-line bg-gradient-to-b from-[#17130d] to-surface px-6 py-10 sm:px-10 sm:py-14">
        <div className="pointer-events-none absolute -left-24 -top-24 h-72 w-72 rounded-full bg-swiggy/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-32 -right-16 h-72 w-72 rounded-full bg-swiggy/10 blur-3xl" />
        <div className="relative grid gap-8 lg:grid-cols-[1.15fr_0.85fr] lg:items-center">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <LiveBadge label="LIVE BATCH" />
              <Badge tone="orange">Swiggy · Food for Thought 2.0</Badge>
            </div>
            <h1 className="mt-4 font-display text-4xl font-semibold leading-[1.08] tracking-tight text-white sm:text-5xl lg:text-[3.4rem]">
              One kitchen run.
              <br />
              Thirty meals.
              <br />
              <span className="text-swiggy">₹9 fees.</span>
            </h1>
            <p className="mt-5 max-w-xl text-[15px] leading-relaxed text-zinc-400">
              Hostel floors already order together — on WhatsApp, on one person&apos;s card, with three friends owing them money. Swiggy Circles
              turns that behaviour into the product: a shared cart, a fee that falls as the circle grows, and one scheduled van to a heated hub
              on campus.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link href="/store">
                <Button size="lg">
                  Browse kitchens →
                </Button>
              </Link>
              <Link href="/circle">
                <Button size="lg" variant="outline">
                  See your circle
                </Button>
              </Link>
            </div>
            <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-zinc-500">
              <span>🛵 live map tracking</span>
              <span>📧 real email updates</span>
              <span>🔐 OTP hub pickup</span>
              <span>🗄 database-backed pricing</span>
            </div>
          </div>
          <div>
            <BatchBannerCard />
            {batch && (
              <div className="mt-3 flex items-center justify-between rounded-xl border border-line bg-surface2 px-4 py-3 text-xs text-zinc-400">
                <span>Hub pickup</span>
                <span className="font-bold text-white">+₹{batch.pickupFee}</span>
                <span>Doorstep</span>
                <span className="font-bold text-white">+₹{batch.doorstepFee}</span>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Survey proof strip */}
      <section className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {SURVEY.findings.map((f) => (
          <div key={f.label} className="card p-4 text-center">
            <div className="stat-num font-display text-3xl font-semibold text-swiggy">{f.stat}%</div>
            <div className="mt-1.5 text-[11px] font-semibold leading-snug text-zinc-300">{f.label}</div>
            <div className="mt-1 text-[10px] text-zinc-600">{f.note}</div>
          </div>
        ))}
      </section>
      <p className="mt-2 text-center text-[11px] text-zinc-600">
        Primary research · n = {SURVEY.n} students, {SURVEY.campuses} campuses · instrument in docs/RESEARCH.md
      </p>

      {/* How it works */}
      <section className="mt-8">
        <h2 className="mb-3 font-display text-2xl font-semibold tracking-tight text-white">How a circle orders</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((s, i) => (
            <div key={s.title} className="card card-hover p-5">
              <div className="flex items-center justify-between">
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-swiggy/10 text-xl">{s.icon}</span>
                <span className="font-display text-2xl font-semibold text-zinc-700">{String(i + 1).padStart(2, "0")}</span>
              </div>
              <div className="mt-3 font-bold text-zinc-100">{s.title}</div>
              <p className="mt-1.5 text-xs leading-relaxed text-zinc-500">{s.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Quote + footer */}
      <section className="mt-8 card relative overflow-hidden p-6 sm:p-8">
        <div className="font-display text-lg leading-relaxed text-zinc-300 sm:text-xl">
          “{SURVEY.quotes[0].text}”
        </div>
        <div className="mt-2 text-xs text-zinc-500">— {SURVEY.quotes[0].who}, campus interview</div>
      </section>

      <footer className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-5 text-xs text-zinc-600">
        <span>Swiggy Circles · FFT 2.0 prototype · no real money or food moves in this demo</span>
        <div className="flex items-center gap-4">
          <Link href="/mailbox" className="hover:text-zinc-300">Your mailbox</Link>
          <Link href="/admin" className="hover:text-zinc-300">Operations console</Link>
        </div>
      </footer>
    </>
  );
}

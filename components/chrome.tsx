"use client";

// ─── App chrome ──────────────────────────────────────────────────────────────
// Sticky header with hub picker + search + cart, the mobile bottom nav, and the
// live batch banner (countdown + fee ladder) that follows the user everywhere.

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useBatch, useCart, useTicker, countdown } from "@/lib/client";
import { timeHM } from "@/lib/fmt";
import type { Hub } from "@/lib/types";
import { Badge, FeeLadder, LiveBadge, Sheet } from "./ui";

export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <Link href="/" className="group flex items-center gap-2">
      <span className="relative flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-swiggy to-swiggy-deep text-sm shadow-[0_6px_18px_-8px_rgba(252,128,25,0.9)]">
        <span className="font-black text-white">C</span>
        <span className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full border-2 border-bg bg-mint" />
      </span>
      {!compact && (
        <span className="font-display text-lg font-semibold tracking-tight text-white">
          Swiggy <span className="text-swiggy">Circles</span>
        </span>
      )}
    </Link>
  );
}

export function Header({ hubs }: { hubs: Hub[] }) {
  const { count, hubId, setHubId, circle } = useCart();
  const [hubOpen, setHubOpen] = useState(false);
  const hub = hubs.find((h) => h.id === hubId) ?? hubs[0];
  const batch = useBatch(hubId);
  const router = useRouter();

  return (
    <>
      <header className="sticky top-0 z-50 border-b border-line bg-bg/85 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-3">
          <Logo />
          <button
            onClick={() => setHubOpen(true)}
            className="group flex min-w-0 items-center gap-1.5 rounded-lg px-2 py-1 text-left hover:bg-white/5"
          >
            <span className="text-sm">📍</span>
            <span className="truncate text-sm font-semibold text-zinc-200">{hub?.name ?? "Choose hub"}</span>
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" className="text-zinc-500">
              <path d="M6 9l6 6 6-6" strokeLinecap="round" />
            </svg>
          </button>
          <div className="ml-auto flex items-center gap-1.5">
            <button
              onClick={() => router.push("/search")}
              className="flex items-center gap-2 rounded-xl border border-line bg-surface px-3 py-2 text-sm text-zinc-400 transition hover:border-zinc-500 hover:text-zinc-200"
              aria-label="Search"
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4">
                <circle cx="11" cy="11" r="7" />
                <path d="M20 20l-3.5-3.5" strokeLinecap="round" />
              </svg>
              <span className="hidden sm:inline">Search dishes, kitchens…</span>
              <kbd className="hidden rounded border border-line bg-surface2 px-1.5 py-0.5 text-[10px] font-semibold text-zinc-500 md:inline">⌘K</kbd>
            </button>
            <Link
              href="/circle"
              className="hidden items-center gap-2 rounded-xl border border-line bg-surface px-3 py-2 text-sm text-zinc-300 transition hover:border-zinc-500 sm:flex"
            >
              <span className="h-2 w-2 rounded-full" style={{ background: circle.members[0]?.tint ?? "#FC8019" }} />
              {circle.name}
            </Link>
            <Link
              href="/cart"
              className="relative flex items-center gap-2 rounded-xl bg-swiggy px-3.5 py-2 text-sm font-bold text-white shadow-[0_8px_20px_-10px_rgba(252,128,25,0.9)] transition hover:bg-swiggy-deep"
            >
              🛒
              <span className="stat-num">{count}</span>
            </Link>
          </div>
        </div>
        {batch && <BatchStrip hubName={hub?.name ?? ""} />}
      </header>

      <Sheet open={hubOpen} onClose={() => setHubOpen(false)} title="Choose your campus hub">
        <p className="mb-4 text-sm text-zinc-400">Fees, batch windows and kitchens are set per hub — pricing updates the moment you pick one.</p>
        <div className="space-y-2.5">
          {hubs.map((h) => (
            <button
              key={h.id}
              onClick={() => {
                setHubId(h.id);
                setHubOpen(false);
                router.push("/store");
              }}
              className={`w-full card card-hover p-3.5 text-left ${h.id === hubId ? "border-swiggy/60" : ""}`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="truncate font-semibold text-zinc-100">{h.name}</div>
                  <div className="mt-0.5 truncate text-xs text-zinc-500">
                    {h.campus} · {h.distanceKm} km from city
                  </div>
                </div>
                <div className="shrink-0 text-right">
                  <div className="text-xs text-zinc-500 line-through">₹{h.soloFeeToday}</div>
                  <div className="font-bold text-swiggy">from ₹{h.ladder[h.ladder.length - 1]?.fee ?? h.baseFee}</div>
                </div>
              </div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                <Badge tone={h.kind === "village" ? "mint" : h.kind === "remote-campus" ? "sky" : "orange"}>
                  {h.kind === "village" ? "Village centre" : h.kind === "remote-campus" ? "Remote campus" : "Campus"}
                </Badge>
                <Badge>{h.students.toLocaleString("en-IN")} students</Badge>
                <Badge>{h.windows.length} batches/day</Badge>
              </div>
            </button>
          ))}
        </div>
      </Sheet>
    </>
  );
}

export function BatchStrip({ hubName }: { hubName: string }) {
  const batch = useBatch(null);
  const now = useTicker(1000);
  if (!batch) return null;
  const secs = Math.max(0, Math.round((Date.parse(batch.cutoffISO) - now) / 1000));
  return (
    <div className="border-t border-line/70 bg-gradient-to-r from-swiggy/10 via-transparent to-swiggy/5">
      <div className="mx-auto max-w-6xl px-4 py-2">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <span className="flex items-center gap-1.5 text-xs font-bold text-swiggy">
            <span className="live-dot" />
            {batch.label}
          </span>
          <span className="text-xs text-zinc-400">
            order in <span className="stat-num font-bold text-white">{countdown(secs)}</span> → delivery {timeHM(batch.arriveISO)} · {hubName}
          </span>
          <span className="ml-auto hidden items-center gap-1.5 text-xs text-zinc-400 sm:flex">
            <span className="stat-num font-bold text-white">{batch.count}</span> in batch · fee ₹{batch.currentFee}
            {batch.nextUnlock && (
              <>
                · next ₹{batch.nextUnlock.fee} at {batch.nextUnlock.at}
              </>
            )}
          </span>
        </div>
      </div>
    </div>
  );
}

export function BatchBannerCard() {
  const { hubId } = useCart();
  const batch = useBatch(hubId);
  const now = useTicker(1000);
  if (!batch) return null;
  const secs = Math.max(0, Math.round((Date.parse(batch.cutoffISO) - now) / 1000));
  return (
    <div className="card relative overflow-hidden p-5">
      <div className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-swiggy/15 blur-3xl" />
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <LiveBadge label={batch.label.toUpperCase()} />
          </div>
          <div className="mt-3 font-display text-3xl font-semibold tracking-tight text-white">
            Order in <span className="text-swiggy">{countdown(secs)}</span>
          </div>
          <div className="mt-1 text-sm text-zinc-400">
            Van dispatches {timeHM(batch.dispatchISO)} · hot food at your hub {timeHM(batch.arriveISO)}
          </div>
        </div>
        <div className="hidden shrink-0 text-right sm:block">
          <div className="text-xs text-zinc-500">solo delivery today</div>
          <div className="text-lg font-bold text-zinc-400 line-through">₹{batch.soloFeeToday}</div>
          <div className="text-xs font-semibold text-emerald-300">circle rate from ₹{batch.currentFee}</div>
        </div>
      </div>
      <div className="mt-4">
        <FeeLadder count={batch.count} currentFee={batch.currentFee} baseFee={batch.baseFee} nextUnlock={batch.nextUnlock} ladder={batch.ladder} />
      </div>
    </div>
  );
}

export function BottomNav() {
  const pathname = usePathname();
  const { count } = useCart();
  const items = [
    { href: "/store", label: "Home", icon: "🏠" },
    { href: "/search", label: "Search", icon: "🔍" },
    { href: "/cart", label: "Cart", icon: "🛒", badge: count },
    { href: "/orders", label: "Orders", icon: "📦" },
    { href: "/account", label: "You", icon: "👤" },
  ];
  return (
    <nav className="pb-safe fixed inset-x-0 bottom-0 z-50 border-t border-line bg-bg/90 backdrop-blur-xl lg:hidden">
      <div className="mx-auto flex max-w-md items-stretch justify-around px-2 pt-1.5">
        {items.map((it) => {
          const active = pathname === it.href || pathname.startsWith(it.href + "/");
          return (
            <Link
              key={it.href}
              href={it.href}
              className={`relative flex min-w-[64px] flex-col items-center gap-0.5 rounded-xl px-3 py-1.5 text-[10px] font-semibold transition ${
                active ? "text-swiggy" : "text-zinc-500"
              }`}
            >
              <span className="relative text-lg">
                {it.icon}
                {!!it.badge && it.badge > 0 && (
                  <span className="stat-num absolute -right-2.5 -top-1 rounded-full bg-swiggy px-1.5 text-[9px] font-bold text-white">{it.badge}</span>
                )}
              </span>
              {it.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

/** ⌘K / Ctrl+K → search page (plus "/" shortcut). */
export function SearchHotkeys() {
  const router = useRouter();
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable) return;
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        router.push("/search");
      } else if (e.key === "/") {
        e.preventDefault();
        router.push("/search");
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [router]);
  return null;
}

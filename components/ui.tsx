"use client";

// ─── Shared UI primitives ────────────────────────────────────────────────────
// Buttons, badges, cards, sheets, skeletons, stat blocks, price bits and the
// diet dot — the visual vocabulary of every screen.

import { useEffect, useState } from "react";
import type { Diet } from "@/lib/types";

// Button ──────────────────────────────────────────────────────────────────────

export function Button({
  children,
  variant = "primary",
  size = "md",
  className = "",
  ...rest
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "ghost" | "outline" | "dark" | "danger" | "mint";
  size?: "sm" | "md" | "lg";
}) {
  const base =
    "inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition-all active:scale-[0.97] disabled:opacity-40 disabled:pointer-events-none select-none";
  const sizes = { sm: "px-3 py-1.5 text-xs", md: "px-4 py-2.5 text-sm", lg: "px-6 py-3.5 text-base" };
  const variants = {
    primary: "bg-swiggy text-white hover:bg-swiggy-deep shadow-[0_8px_24px_-12px_rgba(252,128,25,0.8)]",
    ghost: "text-zinc-300 hover:text-white hover:bg-white/5",
    outline: "border border-line text-zinc-200 hover:border-zinc-500 hover:bg-white/5",
    dark: "bg-surface2 text-zinc-100 hover:bg-[#22222a] border border-line",
    danger: "bg-red-500/90 text-white hover:bg-red-500",
    mint: "bg-mint text-white hover:brightness-110",
  };
  return (
    <button className={`${base} ${sizes[size]} ${variants[variant]} ${className}`} {...rest}>
      {children}
    </button>
  );
}

// Badge / pill ────────────────────────────────────────────────────────────────

export function Badge({
  children,
  tone = "default",
  className = "",
}: {
  children: React.ReactNode;
  tone?: "default" | "orange" | "mint" | "sky" | "red" | "amber";
  className?: string;
}) {
  const tones = {
    default: "bg-white/5 text-zinc-300 border-white/10",
    orange: "bg-swiggy/10 text-swiggy border-swiggy/30",
    mint: "bg-mint/10 text-emerald-300 border-mint/30",
    sky: "bg-sky/10 text-sky-300 border-sky/30",
    red: "bg-red-500/10 text-red-300 border-red-500/30",
    amber: "bg-amber-500/10 text-amber-300 border-amber-500/30",
  };
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold ${tones[tone]} ${className}`}>
      {children}
    </span>
  );
}

export function LiveBadge({ label = "LIVE" }: { label?: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-swiggy/30 bg-swiggy/10 px-2.5 py-1 text-[11px] font-bold tracking-wide text-swiggy">
      <span className="live-dot" />
      {label}
    </span>
  );
}

// Diet dot (Swiggy convention) ────────────────────────────────────────────────

export function DietDot({ diet, className = "" }: { diet: Diet; className?: string }) {
  const border = diet === "veg" ? "border-emerald-500" : diet === "egg" ? "border-amber-400" : "border-red-500";
  const fill = diet === "veg" ? "bg-emerald-500" : diet === "egg" ? "bg-amber-400" : "bg-red-500";
  return (
    <span className={`inline-flex h-4 w-4 items-center justify-center rounded-[3px] border ${border} ${className}`}>
      <span className={`h-2 w-2 rounded-full ${fill}`} />
    </span>
  );
}

// Card ────────────────────────────────────────────────────────────────────────

export function Card({ children, className = "", hover = false }: { children: React.ReactNode; className?: string; hover?: boolean }) {
  return <div className={`card ${hover ? "card-hover" : ""} ${className}`}>{children}</div>;
}

export function SectionTitle({ children, action }: { children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="mb-3 flex items-end justify-between gap-3">
      <h2 className="text-[15px] font-bold tracking-tight text-zinc-100">{children}</h2>
      {action}
    </div>
  );
}

// Sheet (bottom drawer on mobile / dialog on desktop) ─────────────────────────

export function Sheet({
  open,
  onClose,
  title,
  children,
  wide = false,
}: {
  open: boolean;
  onClose: () => void;
  title?: string;
  children: React.ReactNode;
  wide?: boolean;
}) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  useEffect(() => {
    if (open) {
      document.body.style.overflow = "hidden";
      return () => {
        document.body.style.overflow = "";
      };
    }
  }, [open]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[90] flex items-end justify-center sm:items-center" role="dialog" aria-modal="true">
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={onClose} />
      <div
        className={`animate-rise relative max-h-[88vh] w-full overflow-y-auto rounded-t-2xl border border-line bg-surface p-5 sm:rounded-2xl ${
          wide ? "sm:max-w-2xl" : "sm:max-w-md"
        }`}
      >
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-zinc-700 sm:hidden" />
        {title && (
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-base font-bold text-white">{title}</h3>
            <button onClick={onClose} className="rounded-lg p-1.5 text-zinc-400 hover:bg-white/5 hover:text-white" aria-label="Close">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                <path d="M6 6l12 12M18 6L6 18" strokeLinecap="round" />
              </svg>
            </button>
          </div>
        )}
        {children}
      </div>
    </div>
  );
}

// Skeletons ───────────────────────────────────────────────────────────────────

export function Skeleton({ className = "" }: { className?: string }) {
  return <div className={`skeleton rounded-xl ${className}`} />;
}

// Stat block ──────────────────────────────────────────────────────────────────

export function Stat({
  value,
  label,
  sub,
  tone = "default",
}: {
  value: React.ReactNode;
  label: string;
  sub?: string;
  tone?: "default" | "orange" | "mint" | "sky";
}) {
  const tones = {
    default: "text-white",
    orange: "text-swiggy",
    mint: "text-emerald-300",
    sky: "text-sky-300",
  };
  return (
    <div className="card p-4">
      <div className={`stat-num text-2xl font-extrabold tracking-tight ${tones[tone]}`}>{value}</div>
      <div className="mt-1 text-[11px] font-semibold uppercase tracking-wider text-zinc-500">{label}</div>
      {sub && <div className="mt-1 text-xs text-zinc-400">{sub}</div>}
    </div>
  );
}

// Fee ladder progress (the unlock mechanic) ───────────────────────────────────

export function FeeLadder({
  count,
  currentFee,
  baseFee,
  nextUnlock,
  ladder,
}: {
  count: number;
  currentFee: number;
  baseFee: number;
  nextUnlock: { at: number; fee: number; label: string } | null;
  ladder: { at: number; fee: number; label: string }[];
}) {
  const maxAt = Math.max(...ladder.map((l) => l.at), nextUnlock?.at ?? 0, count, 1);
  const pct = Math.min(100, Math.round((count / maxAt) * 100));
  return (
    <div>
      <div className="flex items-baseline justify-between">
        <div className="text-xs text-zinc-400">
          <span className="stat-num font-bold text-white">{count}</span> orders in this batch
        </div>
        <div className="text-xs text-zinc-400">
          fee now <span className="stat-num text-base font-extrabold text-swiggy">₹{currentFee}</span>
          {currentFee < baseFee && <span className="ml-1 line-through opacity-50">₹{baseFee}</span>}
        </div>
      </div>
      <div className="relative mt-2 h-2.5 overflow-hidden rounded-full bg-white/10">
        <div
          className="absolute inset-y-0 left-0 rounded-full bg-gradient-to-r from-amber-600 via-swiggy to-amber-400 transition-all duration-700"
          style={{ width: `${pct}%` }}
        />
        {ladder.map((l) => (
          <div key={l.at} className="absolute top-0 h-full w-[2px] bg-black/40" style={{ left: `${Math.min(100, (l.at / maxAt) * 100)}%` }} />
        ))}
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px]">
        {nextUnlock ? (
          <span className="text-zinc-400">
            <span className="stat-num font-bold text-white">{nextUnlock.at - count}</span> more to unlock{" "}
            <span className="font-bold text-swiggy">₹{nextUnlock.fee}</span> · {nextUnlock.label}
          </span>
        ) : (
          <span className="font-bold text-emerald-300">Best rate unlocked 🎉</span>
        )}
      </div>
    </div>
  );
}

// Empty state ─────────────────────────────────────────────────────────────────

export function Empty({ icon = "🍽️", title, hint }: { icon?: string; title: string; hint?: string }) {
  return (
    <div className="card flex flex-col items-center justify-center gap-2 px-6 py-12 text-center">
      <div className="text-4xl">{icon}</div>
      <div className="font-bold text-zinc-200">{title}</div>
      {hint && <div className="max-w-sm text-sm text-zinc-500">{hint}</div>}
    </div>
  );
}

// Avatar with tint ────────────────────────────────────────────────────────────

export function Avatar({ name, tint, size = 36 }: { name: string; tint: string; size?: number }) {
  const init = name
    .split(/\s+/)
    .map((p) => p[0] ?? "")
    .slice(0, 2)
    .join("")
    .toUpperCase();
  return (
    <span
      className="inline-flex shrink-0 items-center justify-center rounded-full font-bold"
      style={{ width: size, height: size, background: `${tint}22`, color: tint, border: `1.5px solid ${tint}55`, fontSize: size * 0.36 }}
    >
      {init}
    </span>
  );
}

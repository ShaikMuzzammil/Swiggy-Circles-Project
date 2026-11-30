"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { useCircle } from "@/lib/store";
import { useLive } from "@/lib/useLive";
import { inr } from "@/lib/format";

const NAV = [
  { href: "/store", label: "Shared menu" },
  { href: "/circle", label: "Circle" },
  { href: "/copilot", label: "Copilot" },
  { href: "/track", label: "Live track" },
  { href: "/dashboard", label: "My account" },
  { href: "/ops", label: "Ops wall" },
  { href: "/impact", label: "Impact" },
  { href: "/mailbox", label: "Mailbox" },
];

const SWATCHES = [
  { href: "/", label: "Home", hint: "the pitch in one screen" },
  { href: "/store", label: "Order food", hint: "4 kitchens · shared cart" },
  { href: "/circle", label: "Build a circle", hint: "invite floor-mates" },
  { href: "/checkout", label: "Checkout", hint: "UPI split + coupons" },
  { href: "/track", label: "Track live", hint: "rider on the map" },
  { href: "/ops", label: "Ops console", hint: "live kitchen + hub load" },
  { href: "/dashboard", label: "My account", hint: "order history + savings" },
  { href: "/mailbox", label: "Email outbox", hint: "every receipt, rendered" },
  { href: "/impact", label: "Business model", hint: "the numbers and sources" },
  { href: "/login", label: "Sign in", hint: "or use the demo student" },
];

export function Shell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { lines, quote, circle } = useCircle();
  const { ops, connected } = useLive("all");
  const [open, setOpen] = useState(false);
  const [palette, setPalette] = useState(false);
  const [query, setQuery] = useState("");
  const [user, setUser] = useState<{ name: string; streakDays: number } | null>(null);
  const isLanding = pathname === "/";

  useEffect(() => setOpen(false), [pathname]);

  useEffect(() => {
    fetch("/api/auth")
      .then((r) => r.json())
      .then((j) => setUser(j.user ?? null))
      .catch(() => setUser(null));
  }, [pathname]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPalette((v) => !v);
      }
      if (e.key === "Escape") setPalette(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const go = useCallback(
    (href: string) => {
      setPalette(false);
      setQuery("");
      router.push(href);
    },
    [router]
  );

  const filtered = SWATCHES.filter(
    (s) => s.label.toLowerCase().includes(query.toLowerCase()) || s.hint.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-40 border-b border-white/8 bg-[#07070a]/80 backdrop-blur-xl">
        <div className="mx-auto flex h-16 w-full max-w-[1240px] items-center gap-3 px-4 sm:px-6">
          <Link href="/" className="group flex shrink-0 items-center gap-2.5">
            <span className="relative grid h-8 w-8 place-items-center rounded-full gradient-brand shadow-[0_6px_18px_-6px_rgba(255,106,0,0.9)]">
              <span className="absolute h-[15px] w-[15px] rounded-full border-[2.5px] border-black/85" />
              <span className="absolute h-[5px] w-[5px] rounded-full bg-black/85" />
            </span>
            <span className="text-[15px] font-bold tracking-[-0.03em]">
              Swiggy <span className="text-[var(--color-brand)]">Circles</span>
            </span>
            <span className="ml-1 hidden rounded-full border border-white/10 bg-white/5 px-2 py-0.5 text-[9.5px] font-medium text-[var(--color-soft)] sm:inline">
              v2
            </span>
          </Link>

          <nav className="ml-3 hidden items-center gap-0.5 xl:flex">
            {NAV.slice(0, 5).map((l) => {
              const active = pathname === l.href || pathname.startsWith(l.href + "/");
              return (
                <Link
                  key={l.href}
                  href={l.href}
                  className={`rounded-full px-3 py-1.5 text-[12.5px] font-medium transition ${
                    active ? "bg-white/10 text-white" : "text-[var(--color-soft)] hover:bg-white/5 hover:text-white"
                  }`}
                >
                  {l.label}
                </Link>
              );
            })}
            <span className="mx-2 h-4 w-px bg-white/10" />
            <Link
              href="/ops"
              className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[12.5px] font-medium transition ${
                pathname === "/ops" ? "bg-white/10 text-white" : "text-[var(--color-soft)] hover:text-white"
              }`}
            >
              <span className={`h-1.5 w-1.5 rounded-full ${connected ? "bg-[var(--color-mint)]" : "bg-white/30"}`} />
              {ops ? `${ops.active} live` : "Ops wall"}
            </Link>
          </nav>

          <div className="ml-auto flex items-center gap-2">
            <button
              onClick={() => setPalette(true)}
              className="hidden items-center gap-2 rounded-full border border-white/10 bg-white/4 px-3 py-1.5 text-[11.5px] text-[var(--color-soft)] transition hover:border-white/20 hover:text-white sm:flex"
            >
              <span>Jump to</span>
              <kbd className="mono rounded border border-white/15 bg-black/30 px-1.5 py-0.5 text-[9.5px]">⌘K</kbd>
            </button>

            {!isLanding && (
              <Link
                href="/checkout"
                className="hidden items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-[11.5px] font-semibold transition hover:border-white/25 sm:flex"
              >
                <span className="grid h-4.5 min-w-4.5 place-items-center rounded-full gradient-brand px-1 text-[10px] font-bold text-black">
                  {lines.length}
                </span>
                <span className="tabular">{inr(quote.total)}</span>
                <span className="text-[var(--color-soft)]">· {circle.members.length} heads</span>
              </Link>
            )}

            {user ? (
              <Link href="/dashboard" className="flex items-center gap-2 rounded-full border border-white/10 bg-white/4 py-1 pl-1 pr-3 hover:border-white/25">
                <span className="grid h-6 w-6 place-items-center rounded-full gradient-brand text-[10.5px] font-bold text-black">
                  {user.name.slice(0, 2).toUpperCase()}
                </span>
                <span className="text-[11.5px] font-medium">{user.name.split(" ")[0]}</span>
              </Link>
            ) : (
              <Link href="/login" className="btn btn-ghost btn-sm hidden sm:inline-flex">
                Sign in
              </Link>
            )}

            <button className="btn btn-ghost !px-3 xl:hidden" onClick={() => setOpen((v) => !v)} aria-label="Menu">
              <span className="text-base">{open ? "✕" : "☰"}</span>
            </button>
          </div>
        </div>

        {open && (
          <div className="border-t border-white/8 bg-[#0b0c11] px-4 py-3 xl:hidden">
            <div className="grid grid-cols-2 gap-1.5">
              {NAV.map((l) => (
                <Link
                  key={l.href}
                  href={l.href}
                  className={`rounded-xl px-3 py-2 text-sm font-medium ${
                    pathname === l.href ? "bg-white/10 text-white" : "text-[var(--color-soft)]"
                  }`}
                >
                  {l.label}
                </Link>
              ))}
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">{children}</main>

      <footer className="mt-20 border-t border-white/8">
        <div className="mx-auto w-full max-w-[1240px] px-4 py-10 sm:px-6">
          <div className="flex flex-col gap-6 md:flex-row md:items-start md:justify-between">
            <div className="max-w-md">
              <div className="flex items-center gap-2">
                <span className="relative grid h-7 w-7 place-items-center rounded-full gradient-brand">
                  <span className="absolute h-3 w-3 rounded-full border-2 border-black/85" />
                </span>
                <p className="text-[13.5px] font-bold">Swiggy Circles</p>
              </div>
              <p className="mt-3 text-[11.5px] leading-relaxed text-[var(--color-faint)]">
                An independent student entry for Swiggy Food for Thought 2.0. Not affiliated with, endorsed by, or
                deployed for Swiggy. This prototype simulates orders, payments and delivery. It is published only as a
                private preview pending Swiggy&rsquo;s written approval.
              </p>
            </div>
            <div className="flex flex-wrap gap-x-8 gap-y-2 text-[11.5px] text-[var(--color-soft)]">
              <Link href="/impact" className="hover:text-white">Business model</Link>
              <Link href="/docs" className="hover:text-white">How it works</Link>
              <Link href="/ops" className="hover:text-white">Ops console</Link>
              <Link href="/mailbox" className="hover:text-white">Email outbox</Link>
              <a href="/api/mcp" target="_blank" rel="noreferrer" className="hover:text-white">MCP status</a>
            </div>
          </div>
          <p className="mono mt-8 text-[10px] text-white/25">
            FOOD FOR THOUGHT 2.0 · CAMPUS GROUP COMMERCE · CHENNAI · {new Date().getFullYear()}
          </p>
        </div>
      </footer>

      {palette && (
        <div className="fixed inset-0 z-[90] flex items-start justify-center bg-black/70 px-4 pt-[14vh] backdrop-blur-sm" onClick={() => setPalette(false)}>
          <div className="panel w-full max-w-lg overflow-hidden" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center gap-3 border-b border-white/8 px-4 py-3">
              <span className="text-[var(--color-soft)]">⌕</span>
              <input
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && filtered[0]) go(filtered[0].href);
                }}
                placeholder="Search screens, actions, the model…"
                className="w-full bg-transparent text-[13.5px] outline-none placeholder:text-[var(--color-faint)]"
              />
              <kbd className="mono rounded border border-white/15 bg-black/30 px-1.5 py-0.5 text-[9.5px] text-[var(--color-soft)]">ESC</kbd>
            </div>
            <div className="max-h-[320px] overflow-y-auto p-1.5">
              {filtered.map((s) => (
                <button
                  key={s.href}
                  onClick={() => go(s.href)}
                  className="flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left transition hover:bg-white/6"
                >
                  <span className="text-[13px] font-medium">{s.label}</span>
                  <span className="text-[11px] text-[var(--color-faint)]">{s.hint}</span>
                </button>
              ))}
              {filtered.length === 0 && <p className="px-3 py-6 text-center text-[12px] text-[var(--color-faint)]">Nothing matches that.</p>}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Logo } from "./chrome";
import { Button } from "./ui";
import { api, useLive } from "@/lib/client";

const NAV = [
  { href: "/admin", label: "Overview", icon: "📊" },
  { href: "/admin/orders", label: "Orders", icon: "📦" },
  { href: "/admin/ops", label: "Ops views", icon: "🚐" },
  { href: "/admin/hubs", label: "Hubs & pricing", icon: "📍" },
  { href: "/admin/menu", label: "Menu", icon: "🍽" },
  { href: "/admin/outbox", label: "Mail outbox", icon: "📧" },
  { href: "/admin/users", label: "Users", icon: "👥" },
];

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { data } = useLive<{ runtime: { db: string; email: string; mcp: string } }>("/api/admin/stats", 30000);

  const logout = async () => {
    await api("/api/admin/login", { method: "DELETE" });
    router.push("/admin/login");
    router.refresh();
  };

  const rt = data?.runtime;

  return (
    <div className="min-h-screen bg-bg">
      <header className="sticky top-0 z-40 border-b border-line bg-bg/85 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center gap-4 px-4 py-3">
          <Logo />
          <span className="hidden text-xs font-bold uppercase tracking-wider text-zinc-500 sm:inline">Operations console</span>
          <div className="ml-auto flex items-center gap-2">
            <span className={`rounded-lg border px-2.5 py-1 text-[10px] font-bold ${rt?.db === "supabase" ? "border-mint/40 bg-mint/10 text-emerald-300" : "border-amber-500/40 bg-amber-500/10 text-amber-300"}`}>
              🗄 {rt?.db === "supabase" ? "Supabase live" : "demo store (JSON)"}
            </span>
            <span className={`hidden rounded-lg border px-2.5 py-1 text-[10px] font-bold sm:inline ${rt?.email === "resend" ? "border-mint/40 bg-mint/10 text-emerald-300" : "border-amber-500/40 bg-amber-500/10 text-amber-300"}`}>
              📧 {rt?.email === "resend" ? "Resend live" : "email simulated"}
            </span>
            <span className="hidden rounded-lg border border-sky-500/40 bg-sky-500/10 px-2.5 py-1 text-[10px] font-bold text-sky-300 md:inline">
              🤖 MCP {rt?.mcp ?? "simulated"}
            </span>
            <Link href="/" className="text-xs font-semibold text-zinc-400 hover:text-white">storefront ↗</Link>
            <Button variant="outline" size="sm" onClick={logout}>Log out</Button>
          </div>
        </div>
        <nav className="no-scrollbar overflow-x-auto border-t border-line/60">
          <div className="mx-auto flex max-w-7xl gap-1 px-4 py-2">
            {NAV.map((n) => {
              const active = pathname === n.href;
              return (
                <Link
                  key={n.href}
                  href={n.href}
                  className={`flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${active ? "bg-swiggy/15 text-swiggy" : "text-zinc-400 hover:bg-white/5 hover:text-zinc-200"}`}
                >
                  <span>{n.icon}</span>
                  {n.label}
                </Link>
              );
            })}
          </div>
        </nav>
      </header>
      <main className="mx-auto max-w-7xl px-4 py-6">{children}</main>
    </div>
  );
}

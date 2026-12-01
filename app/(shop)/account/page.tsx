"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Avatar, Badge, Button, Card, Stat } from "@/components/ui";
import { api, useLive, useSession } from "@/lib/client";
import { dateDM, inr } from "@/lib/fmt";
import type { PublicOrder } from "@/lib/types";

export default function AccountPage() {
  const { user, loading } = useSession();
  const { data } = useLive<{ orders: PublicOrder[] }>("/api/orders", 15000);
  const router = useRouter();

  const orders = data?.orders ?? [];
  const delivered = orders.filter((o) => o.stage === "DELIVERED");
  const saved = orders.reduce((s, o) => s + o.saved, 0);

  const logout = async () => {
    await api("/api/auth", { method: "DELETE" });
    router.push("/");
    router.refresh();
  };

  if (!loading && !user) {
    return (
      <Card className="mx-auto max-w-sm p-8 text-center">
        <div className="text-4xl">👤</div>
        <h1 className="mt-2 font-display text-2xl font-semibold text-white">Your account</h1>
        <p className="mt-2 text-sm text-zinc-500">Log in to see saved fees, order history and your mailbox — accounts are stored in the database.</p>
        <Link href="/login" className="mt-4 inline-block">
          <Button size="lg">Log in / Sign up →</Button>
        </Link>
      </Card>
    );
  }

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <Card className="flex items-center gap-4 p-5">
        <Avatar name={user?.name ?? "…"} tint="#FC8019" size={52} />
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-xl font-bold text-white">{user?.name}</h1>
          <div className="truncate text-xs text-zinc-500">{user?.email} · room {user?.room || "—"}</div>
          <div className="mt-1.5 flex gap-1.5">
            <Badge tone="orange">🔥 {user?.streakDays ?? 0}-day streak</Badge>
            <Badge tone="mint">🛡 scrypt-secured</Badge>
          </div>
        </div>
        <Button variant="outline" size="sm" onClick={logout}>Log out</Button>
      </Card>

      <div className="grid grid-cols-3 gap-3">
        <Stat value={orders.length} label="orders" />
        <Stat value={inr(Math.round(saved))} label="saved vs solo" tone="mint" />
        <Stat value={delivered.length} label="delivered" />
      </div>

      <Card className="p-5">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-zinc-100">Order history</h2>
          <Link href="/orders" className="text-xs font-bold text-swiggy">All orders →</Link>
        </div>
        <div className="mt-3 space-y-2">
          {orders.slice(0, 6).map((o) => (
            <Link key={o.id} href={`/orders/${o.id}`} className="flex items-center justify-between rounded-xl border border-line bg-surface2 p-3">
              <div className="min-w-0">
                <div className="truncate text-sm font-semibold text-zinc-100">{o.windowLabel} · {dateDM(o.createdAt)}</div>
                <div className="text-xs text-zinc-500">{o.itemCount} dishes · {o.headcount} members · {o.stage === "DELIVERED" ? "delivered" : "live"}</div>
              </div>
              <div className="stat-num text-sm font-bold text-white">{inr(o.total)}</div>
            </Link>
          ))}
          {orders.length === 0 && <div className="py-6 text-center text-sm text-zinc-500">No orders yet — place your first circle order.</div>}
        </div>
      </Card>

      <div className="grid gap-3 sm:grid-cols-2">
        <Link href="/mailbox" className="card card-hover p-4">
          <div className="text-sm font-bold text-zinc-100">📧 Your mailbox</div>
          <div className="mt-1 text-xs text-zinc-500">Every confirmation, dispatch note and OTP — same HTML Resend delivers.</div>
        </Link>
        <Link href="/circle" className="card card-hover p-4">
          <div className="text-sm font-bold text-zinc-100">👥 Your circle</div>
          <div className="mt-1 text-xs text-zinc-500">Invite code, drop point, members and streak.</div>
        </Link>
      </div>
    </div>
  );
}

"use client";

// Users stored in the database (Supabase sc_users / demo JSON): scrypt-secured
// signups + auto-created checkout guests, with saved fees and order counts.

import { AdminTable } from "@/components/admin-ui";
import { Badge, LiveBadge, Skeleton } from "@/components/ui";
import { useLive } from "@/lib/client";
import { dateDM, inr } from "@/lib/fmt";

interface AdminUser {
  id: string;
  name: string;
  email: string;
  phone: string;
  room: string;
  createdAt: string;
  streakDays: number;
  totalSaved: number;
  ordersCount: number;
  hasPassword: boolean;
}

export default function UsersPage() {
  const { data, loading } = useLive<{ users: AdminUser[] }>("/api/admin/users", 10000);
  const users = data?.users ?? [];

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <LiveBadge label="DATABASE" />
        <h1 className="font-display text-2xl font-semibold text-white">Users</h1>
        <span className="text-xs text-zinc-500">{users.length} accounts persisted</span>
      </div>

      {loading ? (
        <div className="space-y-2">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-14 rounded-xl" />)}</div>
      ) : (
        <AdminTable head={["User", "Contact", "Room", "Orders", "Saved vs solo", "Streak", "Joined"]}>
          {users.map((u) => (
            <tr key={u.id} className="hover:bg-white/[0.02]">
              <td className="px-4 py-3">
                <div className="text-xs font-semibold text-zinc-100">{u.name}</div>
                <div className="text-[10px] text-zinc-600">{u.id}</div>
              </td>
              <td className="px-4 py-3">
                <div className="text-xs text-zinc-300">{u.email}</div>
                {u.phone && <div className="text-[10px] text-zinc-600">{u.phone}</div>}
              </td>
              <td className="px-4 py-3 text-xs text-zinc-400">{u.room || "—"}</td>
              <td className="stat-num px-4 py-3 text-xs font-bold text-white">{u.ordersCount}</td>
              <td className="stat-num px-4 py-3 text-xs font-bold text-emerald-300">{inr(Math.round(u.totalSaved))}</td>
              <td className="px-4 py-3">
                <Badge tone="orange">🔥 {u.streakDays}d</Badge>
              </td>
              <td className="px-4 py-3 text-xs text-zinc-500">{dateDM(u.createdAt)}</td>
            </tr>
          ))}
          {users.length === 0 && (
            <tr>
              <td colSpan={7} className="px-4 py-10 text-center text-sm text-zinc-500">
                No users yet — sign up on the storefront or complete a checkout.
              </td>
            </tr>
          )}
        </AdminTable>
      )}
    </div>
  );
}

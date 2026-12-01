import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/admin";
import { dbBackend, dbReady, dbStatus, readDB } from "@/lib/db";
import { emailProviderInfo } from "@/lib/email";
import { publicOrder, opsSnapshot } from "@/lib/orders";
import { ensureSeedOrders } from "@/lib/seed";
import { DROP_POINTS } from "@/lib/data";
import { pgConfigured, pgHealth } from "@/lib/pg";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET() {
  if (!(await isAdmin())) {
    return NextResponse.json({ error: "admin auth required" }, { status: 401 });
  }
  await dbReady();
  ensureSeedOrders();

  const db = readDB();
  const orders = db.orders
    .slice()
    .sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt))
    .map((o) => publicOrder(o));

  const gmv = orders.reduce((s, o) => s + o.total, 0);
  const collected = orders.reduce((s, o) => s + o.collected, 0);
  const pending = orders.reduce((s, o) => s + o.pendingAmount, 0);
  const expired = orders.reduce((s, o) => s + o.expiredAmount, 0);
  const realMail = db.mail.filter((m) => !m.simulated && m.ok).length;

  const users = db.users.map((u) => ({
    id: u.id,
    name: u.name,
    email: u.email,
    phone: u.phone,
    room: u.room,
    createdAt: u.createdAt,
    streakDays: u.streakDays,
    totalSaved: u.totalSaved,
    orders: db.orders.filter((o) => o.userId === u.id).length,
  }));

  const health = pgConfigured() ? await pgHealth() : null;

  return NextResponse.json({
    at: new Date().toISOString(),
    database: { ...dbStatus(), backend: dbBackend(), health },
    email: emailProviderInfo(),
    settings: db.settings,
    totals: {
      orders: orders.length,
      active: orders.filter((o) => o.stage !== "READY" && !o.cancelledAt).length,
      ready: orders.filter((o) => o.stage === "READY").length,
      cancelled: orders.filter((o) => o.cancelledAt).length,
      gmv: Math.round(gmv),
      collected: Math.round(collected),
      pending: Math.round(pending),
      expired: Math.round(expired),
      users: users.length,
      mail: db.mail.length,
      realMail,
      sessions: db.sessions.filter((s) => s.exp > Date.now()).length,
    },
    ops: opsSnapshot(orders),
    orders: orders.slice(0, 40).map((o) => ({
      id: o.id,
      code: o.code,
      user: o.userName,
      email: o.email,
      stage: o.stage,
      stageIndex: o.stageIndex,
      slot: o.slotWindow ?? "Fastest run",
      slotLabel: o.slotLabel ?? "Fastest run",
      dispatchISO: o.dispatchISO ?? o.createdAt,
      etaISO: o.etaISO,
      paySecondsLeft: o.paySecondsLeft,
      total: o.total,
      collected: o.collected,
      pendingAmount: o.pendingAmount,
      expiredAmount: o.expiredAmount,
      headcount: o.headcount,
      itemCount: o.itemCount,
      dropPoint: o.dropPointName,
      mode: o.mode,
      emailOk: o.emailStatus?.ok ?? false,
      emailSimulated: o.emailStatus?.simulated ?? true,
      emailError: o.emailStatus?.error,
      cancelledAt: o.cancelledAt,
      createdAt: o.createdAt,
      rider: o.rider,
      lines: o.lines,
      payments: o.payments,
      manualStage: o.manualStage,
    })),
    mail: db.mail.slice(0, 60),
    users,
    counters: DROP_POINTS,
  });
}

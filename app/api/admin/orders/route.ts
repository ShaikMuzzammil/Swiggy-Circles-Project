import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/admin";
import { dbReady, readDB, writeDB } from "@/lib/db";
import { sendEmail } from "@/lib/email";
import { publicOrder, STAGES, sweepPayments } from "@/lib/orders";
import type { OrderStage } from "@/lib/types";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const VALID = new Set(STAGES.map((s) => s.key));

export async function PATCH(req: Request) {
  if (!(await isAdmin())) return NextResponse.json({ error: "admin auth required" }, { status: 401 });
  await dbReady();

  const body = await req.json().catch(() => ({}));
  const id = String(body?.id ?? "");
  const action = String(body?.action ?? "");
  if (!id || !action) return NextResponse.json({ error: "id and action required" }, { status: 400 });

  const before = readDB().orders.find((o) => o.id === id);
  if (!before) return NextResponse.json({ error: "Order not found" }, { status: 404 });

  if (action === "advance" || action === "setStage") {
    const current = publicOrder(before).stageIndex;
    const next =
      action === "setStage" && VALID.has(body?.stage)
        ? (body.stage as OrderStage)
        : STAGES[Math.min(STAGES.length - 1, current + 1)].key;
    writeDB((d) => {
      const o = d.orders.find((x) => x.id === id);
      if (o) o.manualStage = next;
    });
    return NextResponse.json({ ok: true, stage: next });
  }

  if (action === "cancel") {
    writeDB((d) => {
      const o = d.orders.find((x) => x.id === id);
      if (!o) return;
      o.cancelledAt = new Date().toISOString();
      for (const p of o.payments) if (p.status === "pending") p.status = "expired";
    });
    return NextResponse.json({ ok: true, cancelled: true });
  }

  if (action === "settle") {
    writeDB((d) => {
      const o = d.orders.find((x) => x.id === id);
      if (!o) return;
      sweepPayments(o);
      for (const p of o.payments) {
        if (p.status !== "paid") {
          p.status = "paid";
          p.paidAt = new Date().toISOString();
        }
      }
    });
    return NextResponse.json({ ok: true });
  }

  if (action === "resend") {
    const order = before;
    const arriveAt = new Date(order.etaISO).toLocaleTimeString("en-IN", {
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    });
    const sent = await sendEmail("receipt", order.email, {
      orderId: order.id,
      code: order.code,
      mode: order.mode,
      dropPoint: order.dropPointName,
      arriveAt,
      window: order.slotWindow,
      slot: order.slotLabel,
      payBy: order.payByISO
        ? new Date(order.payByISO).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", hour12: true })
        : undefined,
      route: `${order.dropPointName} · one kitchen pass`,
      memberCount: order.headcount,
      itemCount: order.itemCount,
      total: order.total,
      yourShare: order.yourShare,
      saved: order.saved,
      items: order.lines.map((l) => ({ name: l.name, qty: l.qty, member: l.memberName, price: l.price })),
    });
    writeDB((d) => {
      const o = d.orders.find((x) => x.id === id);
      if (o) o.emailStatus = { ok: sent.ok, simulated: sent.simulated, to: order.email, error: sent.error };
    });
    return NextResponse.json({ ok: sent.ok, simulated: sent.simulated, error: sent.error });
  }

  if (action === "pickupMail") {
    const order = before;
    const sent = await sendEmail("pickup", order.email, {
      code: order.code,
      dropPoint: order.dropPointName,
      temp: 66,
      walkMins: 3,
    });
    return NextResponse.json({ ok: sent.ok, simulated: sent.simulated, error: sent.error });
  }

  return NextResponse.json({ error: "unknown action" }, { status: 400 });
}

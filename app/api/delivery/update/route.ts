import { NextResponse } from "next/server";
import { dbReady, readDB, writeDBAsync } from "@/lib/db";
import { getSessionPartner } from "@/lib/delivery";
import { sendEmail } from "@/lib/email";
import type { OrderStage } from "@/lib/types";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const ALLOWED: OrderStage[] = ["PICKED_UP", "EN_ROUTE", "AT_DROP"];

export async function POST(req: Request) {
  await dbReady();
  const partner = await getSessionPartner();
  if (!partner) return NextResponse.json({ error: "Sign in as a delivery partner." }, { status: 401 });

  const body = (await req.json().catch(() => null)) as
    | { action?: string; orderId?: string; stage?: OrderStage; otp?: string; lat?: number; lng?: number }
    | null;
  if (!body?.action) return NextResponse.json({ error: "No action." }, { status: 400 });

  const db = readDB();

  if (body.action === "location") {
    const lat = Number(body.lat);
    const lng = Number(body.lng);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
      return NextResponse.json({ error: "Bad coordinates." }, { status: 400 });
    }
    await writeDBAsync((d) => {
      const p = d.partners.find((x) => x.id === partner.id);
      if (p) {
        p.lat = lat;
        p.lng = lng;
        p.status = "on_run";
      }
      for (const o of d.orders) {
        if (o.partnerId === partner.id && !o.deliveredAt) {
          o.riderLatOverride = lat;
          o.riderLngOverride = lng;
          o.locationAt = new Date().toISOString();
        }
      }
    });
    return NextResponse.json({ ok: true, at: new Date().toISOString() });
  }

  if (body.action === "stage") {
    const stage = body.stage;
    if (!stage || !ALLOWED.includes(stage)) {
      return NextResponse.json({ error: "That stage cannot be set by a rider." }, { status: 400 });
    }
    const order = db.orders.find((o) => o.id === body.orderId);
    if (!order) return NextResponse.json({ error: "Order not found." }, { status: 404 });
    if (order.partnerId !== partner.id) {
      return NextResponse.json({ error: "This order is not on your run." }, { status: 403 });
    }
    await writeDBAsync((d) => {
      const o = d.orders.find((x) => x.id === body.orderId);
      if (o) o.manualStage = stage;
    });
    return NextResponse.json({ ok: true, stage });
  }

  if (body.action === "otp") {
    const order = db.orders.find((o) => o.id === body.orderId);
    if (!order) return NextResponse.json({ error: "Order not found." }, { status: 404 });
    if (order.partnerId !== partner.id) {
      return NextResponse.json({ error: "This order is not on your run." }, { status: 403 });
    }
    const entered = String(body.otp ?? "").trim();
    if (entered !== order.handoverOtp) {
      return NextResponse.json({ error: "Wrong OTP. Ask the student to read the 4 digits in their tracker." }, { status: 400 });
    }
    if (order.deliveredAt) {
      return NextResponse.json({ ok: true, already: true });
    }

    const sent = await sendEmail("pickup", order.email, {
      code: order.handoverOtp,
      dropPoint: order.dropPointName,
      temp: 66,
      walkMins: 3,
      orderId: order.id,
    });

    await writeDBAsync((d) => {
      const o = d.orders.find((x) => x.id === order.id);
      if (o) {
        o.deliveredAt = new Date().toISOString();
        o.manualStage = "DELIVERED";
        o.payment = { ...o.payment, status: "paid" };
        o.deliveryMailSent = sent.ok || sent.simulated;
      }
      const p = d.partners.find((x) => x.id === partner.id);
      if (p) {
        p.deliveries += 1;
        p.earnings += 18;
        const active = d.orders.some((x) => x.partnerId === p.id && !x.deliveredAt && !x.cancelledAt);
        p.status = active ? "on_run" : "available";
      }
    });
    return NextResponse.json({ ok: true, deliveredAt: new Date().toISOString() });
  }

  return NextResponse.json({ error: "Unknown action." }, { status: 400 });
}

import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { findItem, RIDERS, DROP_POINTS } from "@/lib/data";
import { newOrderId, pickupCode, readDB, writeDB } from "@/lib/db";
import { sendEmail } from "@/lib/email";
import { publicOrder, opsSnapshot } from "@/lib/orders";
import { couponDiscount, feeFor } from "@/lib/pricing";
import { ensureSeedOrders } from "@/lib/seed";
import type { StoredOrder } from "@/lib/types";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(req: Request) {
  ensureSeedOrders();
  const url = new URL(req.url);
  const scope = url.searchParams.get("scope") ?? "all";
  const user = await getSessionUser();
  const db = readDB();
  const orders = db.orders
    .slice()
    .sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt))
    .filter((o) => (scope === "mine" && user ? o.userId === user.id : true))
    .slice(0, 40)
    .map((o) => publicOrder(o));

  return NextResponse.json({
    orders,
    ops: opsSnapshot(orders),
    user,
    source: "live",
    at: new Date().toISOString(),
  });
}

interface Body {
  email?: string;
  note?: string;
  mode?: "hub" | "door";
  dropPointId?: string;
  coupon?: string | null;
  tipPerMember?: number;
  lines?: {
    restaurantId: string;
    restaurantName?: string;
    itemId: string;
    qty: number;
    memberId: string;
    memberName: string;
  }[];
  payments?: { memberId: string; name: string; amount: number }[];
}

export async function POST(req: Request) {
  ensureSeedOrders();
  const body = (await req.json().catch(() => null)) as Body | null;
  if (!body || !Array.isArray(body.lines) || body.lines.length === 0) {
    return NextResponse.json({ error: "Cart is empty." }, { status: 400 });
  }

  const user = await getSessionUser();
  const email = String(body.email || user?.email || "").trim();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
    return NextResponse.json({ error: "A valid email is needed for the receipt." }, { status: 400 });
  }

  const lines = body.lines
    .map((l) => {
      const item = findItem(l.restaurantId, l.itemId);
      if (!item) return null;
      return {
        memberId: String(l.memberId),
        memberName: String(l.memberName || "Member"),
        restaurantId: l.restaurantId,
        restaurantName: String(l.restaurantName || ""),
        itemId: l.itemId,
        name: item.name,
        qty: Math.max(1, Math.min(20, Number(l.qty) || 1)),
        price: item.price,
      };
    })
    .filter(Boolean) as StoredOrder["lines"];

  if (lines.length === 0) return NextResponse.json({ error: "No valid items." }, { status: 400 });

  const heads = new Set(lines.map((l) => l.memberId)).size;
  const unique = new Set(lines.map((l) => l.itemId)).size;
  const mode = body.mode === "door" ? "door" : "hub";
  const itemTotal = lines.reduce((s, l) => s + l.price * l.qty, 0);
  const delivery = feeFor(mode, heads, unique, user?.streakDays ?? 6);
  const platform = 5 * heads;
  const gst = Math.round((itemTotal + delivery + platform) * 0.05 * 100) / 100;
  const discount = couponDiscount(body.coupon, itemTotal);
  const tip = Math.max(0, Number(body.tipPerMember) || 0) * heads;
  const total = Math.round((itemTotal + delivery + platform + gst + tip - discount) * 100) / 100;

  // Build the UPI split: each member's food + an equal share of fees/tax.
  const byMember = new Map<string, { name: string; amount: number }>();
  for (const l of lines) {
    const cur = byMember.get(l.memberId) ?? { name: l.memberName, amount: 0 };
    cur.amount += l.price * l.qty;
    byMember.set(l.memberId, cur);
  }
  const feeShare = delivery / heads;
  const gstShare = gst / heads;
  const discountShare = discount / heads;
  const payments =
    body.payments && body.payments.length > 0
      ? body.payments.map((p) => ({
          memberId: p.memberId,
          name: p.name,
          amount: Math.round((Number(p.amount) || 0) * 100) / 100,
          status: "pending" as const,
          vpa: `${p.name.split(" ")[0].toLowerCase().replace(/[^a-z]/g, "")}@upi`,
        }))
      : [...byMember.entries()].map(([memberId, m]) => ({
          memberId,
          name: m.name,
          amount: Math.round((m.amount + feeShare + 5 + gstShare + (body.tipPerMember ?? 0) - discountShare) * 100) / 100,
          status: "pending" as const,
          vpa: `${m.name.split(" ")[0].toLowerCase().replace(/[^a-z]/g, "")}@upi`,
        }));

  const now = new Date();
  const rider = RIDERS[Math.floor(Math.random() * RIDERS.length)];
  const dropPoint = DROP_POINTS.find((d) => d.id === body.dropPointId) ?? DROP_POINTS[0];
  const id = newOrderId();
  const code = pickupCode();

  const order: StoredOrder = {
    id,
    code,
    userId: user?.id ?? "u_guest",
    userName: user?.name ?? "Guest student",
    email,
    mode,
    dropPointId: dropPoint.id,
    dropPointName: dropPoint.name,
    restaurantIds: [...new Set(lines.map((l) => l.restaurantId))],
    lines,
    total,
    yourShare: payments.find((p) => p.memberId === "u_you")?.amount ?? payments[0]?.amount ?? total,
    saved: Math.max(0, Math.round((heads * 55 - delivery) * 100) / 100),
    headcount: heads,
    itemCount: unique,
    payments,
    createdAt: now.toISOString(),
    etaISO: new Date(now.getTime() + 245_000).toISOString(),
    rider,
    emailStatus: { ok: false, simulated: true, to: email, error: "sending" },
    mcp: {
      mode: process.env.SWIGGY_MCP_ACCESS_TOKEN ? "live" : "simulate",
      orderId: id,
      tools: ["get_food_cart", "search_restaurants", "update_food_cart", "place_food_order", "track_food_order"],
    },
    note: body.note?.slice(0, 240),
  };

  const sent = await sendEmail("receipt", email, {
    orderId: id,
    code,
    mode,
    dropPoint: dropPoint.name,
    arriveAt: now.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", hour12: true }),
    memberCount: heads,
    itemCount: unique,
    total,
    yourShare: order.yourShare,
    saved: order.saved,
  });
  order.emailStatus = { ok: sent.ok, simulated: sent.simulated, to: email, error: sent.error };

  writeDB((db) => {
    db.orders.unshift(order);
    db.orders = db.orders.slice(0, 120);
    if (user) {
      const u = db.users.find((x) => x.id === user.id);
      if (u) {
        u.ordersCount += 1;
        u.totalSaved += order.saved;
        u.streakDays += 1;
      }
    }
  });

  return NextResponse.json({ order: publicOrder(order), email: order.emailStatus });
}

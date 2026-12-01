import { NextResponse, type NextRequest } from "next/server";
import { currentUserId } from "@/lib/auth";
import { createOrder, tick, toPublicOrder } from "@/lib/repo";

export async function GET() {
  const db = await tick();
  const uid = await currentUserId();
  if (!uid) return NextResponse.json({ orders: [] });
  const user = db.users.find((u) => u.id === uid);
  const mine = db.orders
    .filter((o) => o.userId === uid || (user && o.email.toLowerCase() === user.email.toLowerCase()))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map((o) => toPublicOrder(o, db));
  return NextResponse.json({ orders: mine });
}

export async function POST(req: NextRequest) {
  const body = (await req.json()) as {
    lines: { restaurantId: string; itemId: string; memberId: string; qty: number }[];
    circleId: string;
    hubId: string;
    dropPointId: string;
    mode: "hub" | "door";
    windowId: string;
    tip: number;
    coupon: string | null;
    name: string;
    email: string;
    phone: string;
    room: string;
    note?: string;
  };
  if (!Array.isArray(body.lines) || body.lines.length === 0) {
    return NextResponse.json({ error: "Cart is empty" }, { status: 400 });
  }
  if (!body.email || !body.name) {
    return NextResponse.json({ error: "Name and email are required for the confirmation mail" }, { status: 400 });
  }
  const { order, error } = await createOrder(body);
  if (error || !order) return NextResponse.json({ error: error ?? "Could not place order" }, { status: 400 });
  const db = await tick();
  return NextResponse.json({ id: order.id, order: toPublicOrder(order, db) });
}

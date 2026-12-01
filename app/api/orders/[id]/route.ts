import { NextResponse, type NextRequest } from "next/server";
import { isAdmin } from "@/lib/auth";
import { adminSetStage, orderGeometry, tick, toPublicOrder } from "@/lib/repo";
import type { OrderStage } from "@/lib/types";

export async function GET(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const withGeometry = req.nextUrl.searchParams.get("geometry") === "1";
  const db = await tick();
  const order = db.orders.find((o) => o.id === id);
  if (!order) return NextResponse.json({ error: "Order not found" }, { status: 404 });
  const payload = toPublicOrder(order, db);
  if (withGeometry) {
    return NextResponse.json({ ...payload, geometry: orderGeometry(db, order) });
  }
  return NextResponse.json(payload);
}

/** Admin: force an order into a later stage (triggers the stage email). */
export async function PATCH(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Admin auth required" }, { status: 401 });
  const { id } = await ctx.params;
  const body = (await req.json()) as { stage: OrderStage };
  await adminSetStage(id, body.stage);
  const db = await tick();
  const order = db.orders.find((o) => o.id === id);
  if (!order) return NextResponse.json({ error: "Order not found" }, { status: 404 });
  return NextResponse.json(toPublicOrder(order, db));
}

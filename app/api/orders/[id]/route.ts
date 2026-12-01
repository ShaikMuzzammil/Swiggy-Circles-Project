import { NextResponse } from "next/server";
import { dbReady, readDB, writeDB } from "@/lib/db";
import { publicOrder, sweepPayments } from "@/lib/orders";
import { ensureSeedOrders } from "@/lib/seed";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  await dbReady();
  ensureSeedOrders();
  const { id } = await params;
  const db = writeDB((d) => {
    const order = d.orders.find((o) => o.id === id);
    if (order) sweepPayments(order);
  });
  const order = db.orders.find((o) => o.id === id);
  if (!order) return NextResponse.json({ error: "Order not found" }, { status: 404 });
  return NextResponse.json({ order: publicOrder(order) });
}

import { NextResponse } from "next/server";
import { readDB } from "@/lib/db";
import { publicOrder } from "@/lib/orders";
import { ensureSeedOrders } from "@/lib/seed";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  ensureSeedOrders();
  const { id } = await params;
  const order = readDB().orders.find((o) => o.id === id);
  if (!order) return NextResponse.json({ error: "Order not found" }, { status: 404 });
  return NextResponse.json({ order: publicOrder(order) });
}

import { NextResponse } from "next/server";
import { readDB, writeDB } from "@/lib/db";
import { publicOrder } from "@/lib/orders";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

// Marks one member's UPI share as collected. This is the one mutation every
// connected client sees instantly: the payer's screen, the friend's screen and
// the ops console all read the same order row through the SSE stream.
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const body = await req.json().catch(() => ({}));
  const memberId = String(body?.memberId ?? "");
  if (!memberId) return NextResponse.json({ error: "memberId required" }, { status: 400 });

  const db = readDB();
  if (!db.orders.some((o) => o.id === id)) {
    return NextResponse.json({ error: "Order not found" }, { status: 404 });
  }

  let changed = false;
  writeDB((d) => {
    const order = d.orders.find((o) => o.id === id);
    if (!order) return;
    const payment = order.payments.find((p) => p.memberId === memberId);
    if (payment && payment.status !== "paid") {
      payment.status = "paid";
      payment.paidAt = new Date().toISOString();
      changed = true;
    }
  });

  const fresh = readDB().orders.find((o) => o.id === id)!;
  return NextResponse.json({ order: publicOrder(fresh), changed });
}

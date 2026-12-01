import { NextResponse, type NextRequest } from "next/server";
import { payShare, tick, toPublicOrder } from "@/lib/repo";

/** Simulated payment gateway: records a paid share + txn ref for a member.
 *  Clearly labelled as a demo — no real money moves. */
export async function POST(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const body = (await req.json()) as { memberId: string; method: "upi" | "card"; vpa?: string };
  if (!body.memberId) return NextResponse.json({ error: "memberId required" }, { status: 400 });
  await payShare(id, body.memberId, body.method ?? "upi", body.vpa ?? "");
  const db = await tick();
  const order = db.orders.find((o) => o.id === id);
  if (!order) return NextResponse.json({ error: "Order not found" }, { status: 404 });
  return NextResponse.json(toPublicOrder(order, db));
}

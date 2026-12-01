import { NextResponse } from "next/server";
import { dbReady, readDB, writeDB } from "@/lib/db";
import { sendEmail } from "@/lib/email";
import { publicOrder, sweepPayments } from "@/lib/orders";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

// Marks one member's UPI share as collected. This is the one mutation every
// connected client sees instantly: the payer's screen, the friend's screen and
// the ops console all read the same order row through the SSE stream.
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  await dbReady();
  const { id } = await params;
  const body = await req.json().catch(() => ({}));
  const memberId = String(body?.memberId ?? "");
  if (!memberId) return NextResponse.json({ error: "memberId required" }, { status: 400 });

  const existing = readDB().orders.find((o) => o.id === id);
  if (!existing) return NextResponse.json({ error: "Order not found" }, { status: 404 });

  sweepPayments(existing);
  const current = existing.payments.find((p) => p.memberId === memberId);
  if (!current) return NextResponse.json({ error: "That share is not part of this order." }, { status: 404 });
  if (current.status === "expired") {
    return NextResponse.json(
      { error: "The 10-minute payment window closed for this share. Re-join the next run." },
      { status: 409 }
    );
  }

  writeDB((d) => {
    const order = d.orders.find((o) => o.id === id);
    if (!order) return;
    const payment = order.payments.find((p) => p.memberId === memberId);
    if (payment && payment.status === "pending") {
      payment.status = "paid";
      payment.paidAt = new Date().toISOString();
    }
  });

  const fresh = readDB().orders.find((o) => o.id === id)!;

  // A real payment receipt, sent once per order.
  let paymentEmail: { ok: boolean; simulated: boolean; error?: string } | null = null;
  if (!fresh.paymentMailSent) {
    const paid = fresh.payments.find((p) => p.memberId === memberId);
    const remaining = fresh.payments.filter((p) => p.status === "pending").length;
    const sent = await sendEmail("paid", fresh.email, {
      orderId: fresh.id,
      code: fresh.code,
      amount: paid?.amount ?? 0,
      name: paid?.name ?? fresh.userName,
      memberCount: fresh.headcount,
      remaining,
      window: fresh.slotWindow,
      dropPoint: fresh.dropPointName,
    });
    paymentEmail = { ok: sent.ok, simulated: sent.simulated, error: sent.error };
    if (sent.ok) {
      writeDB((d) => {
        const o = d.orders.find((x) => x.id === id);
        if (o) o.paymentMailSent = true;
      });
    }
  }

  return NextResponse.json({ order: publicOrder(fresh), paymentEmail });
}

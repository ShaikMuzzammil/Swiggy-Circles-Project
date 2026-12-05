import { NextResponse } from "next/server";
import { dbReady, readDB, writeDBAsync } from "@/lib/db";
import { getSessionPartner } from "@/lib/delivery";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/**
 * Claim a whole run. The check and the assignment happen in one synchronous
 * mutation of the shared store, so two partners tapping at once cannot both
 * win — and a claimed run disappears from every other partner's pool.
 */
export async function POST(req: Request) {
  await dbReady();
  const partner = await getSessionPartner();
  if (!partner) return NextResponse.json({ error: "Sign in as a delivery partner." }, { status: 401 });

  const body = (await req.json().catch(() => null)) as { slotId?: string } | null;
  const slotId = String(body?.slotId ?? "");
  if (!slotId) return NextResponse.json({ error: "Pick a run." }, { status: 400 });

  let claimed = 0;
  let failure = "";

  await writeDBAsync((db) => {
    const now = Date.now();
    const rows = db.orders.filter(
      (o) =>
        (o.slotId ?? "now") === slotId &&
        !o.cancelledAt &&
        !o.deliveredAt &&
        now - new Date(o.createdAt).getTime() < 240_000
    );
    if (rows.length === 0) {
      failure = "That run has already been delivered or left the kitchen.";
      return;
    }
    const taken = rows.find((o) => o.partnerId && o.partnerId !== partner.id);
    if (taken) {
      failure = "Another partner claimed this run first. Pick another.";
      return;
    }
    for (const o of rows) {
      o.partnerId = partner.id;
      o.partnerName = partner.name;
      o.acceptedAt = new Date().toISOString();
      o.manualStage = o.manualStage === "DELIVERED" ? o.manualStage : "RIDER_ASSIGNED";
      claimed += 1;
    }
    const p = db.partners.find((x) => x.id === partner.id);
    if (p) p.status = "on_run";
  });

  if (failure) return NextResponse.json({ error: failure }, { status: 409 });
  return NextResponse.json({ ok: true, claimed, slotId });
}

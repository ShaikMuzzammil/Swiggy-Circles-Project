import { NextResponse, type NextRequest } from "next/server";
import { isAdmin } from "@/lib/auth";
import { readDB, saveSettings } from "@/lib/repo";
import type { Hub } from "@/lib/types";

export async function GET() {
  if (!(await isAdmin())) return NextResponse.json({ error: "Admin auth required" }, { status: 401 });
  const db = await readDB();
  return NextResponse.json({ hubs: db.settings.hubs });
}

/** Edit hub pricing: base fee, ladder rungs, tiers, windows, capacity.
 *  This is the "college nearby centres, database-based price" control room. */
export async function POST(req: NextRequest) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Admin auth required" }, { status: 401 });
  const body = (await req.json()) as { hubs: Hub[] };
  if (!Array.isArray(body.hubs) || body.hubs.length === 0) {
    return NextResponse.json({ error: "hubs[] required" }, { status: 400 });
  }
  for (const h of body.hubs) {
    if (h.baseFee < 0 || h.hubPickupFee < 0 || h.doorstepFee < 0) {
      return NextResponse.json({ error: "Fees must be ≥ 0" }, { status: 400 });
    }
    if (!Array.isArray(h.ladder) || h.ladder.length === 0) {
      return NextResponse.json({ error: `${h.name}: ladder required` }, { status: 400 });
    }
  }
  await saveSettings({ hubs: body.hubs });
  return NextResponse.json({ ok: true, saved: body.hubs.length });
}

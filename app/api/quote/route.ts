import { NextResponse, type NextRequest } from "next/server";
import { batchState, getHub, tick } from "@/lib/repo";
import { buildQuote } from "@/lib/pricing";
import { freshCircle } from "@/lib/data";
import type { CartLine } from "@/lib/types";

/** Server-side pricing: the ladder and batch count are authoritative here. */
export async function POST(req: NextRequest) {
  const body = (await req.json()) as {
    lines: CartLine[];
    circleId?: string;
    hubId?: string;
    mode?: "hub" | "door";
    tip?: number;
    coupon?: string | null;
  };
  const db = await tick();
  const hub = getHub(db, body.hubId ?? "hub_avv_main");
  const circle = db.circles.find((c) => c.id === body.circleId) ?? db.circles[0] ?? freshCircle();
  const bs = batchState(db, hub.id);
  const quote = buildQuote(
    body.lines ?? [],
    circle,
    hub,
    body.mode ?? "hub",
    bs?.count ?? 0,
    body.tip ?? 0,
    body.coupon ?? null
  );
  return NextResponse.json(quote);
}

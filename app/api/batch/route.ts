import { NextResponse, type NextRequest } from "next/server";
import { batchState, tick } from "@/lib/repo";

export async function GET(req: NextRequest) {
  const hubId = req.nextUrl.searchParams.get("hub") ?? "hub_avv_main";
  const db = await tick();
  const state = batchState(db, hubId);
  if (!state) return NextResponse.json({ error: "No hub" }, { status: 404 });
  return NextResponse.json(state);
}

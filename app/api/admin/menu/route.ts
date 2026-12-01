import { NextResponse, type NextRequest } from "next/server";
import { isAdmin } from "@/lib/auth";
import { RESTAURANTS, allMenuItems } from "@/lib/data";
import { readDB, saveSettings, mutate } from "@/lib/repo";
import type { MenuOverride } from "@/lib/types";

export async function GET() {
  if (!(await isAdmin())) return NextResponse.json({ error: "Admin auth required" }, { status: 401 });
  const db = await readDB();
  return NextResponse.json({ overrides: db.settings.menuOverrides, items: allMenuItems() });
}

/** Upsert a menu override: price change and/or sold-out toggle. */
export async function POST(req: NextRequest) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Admin auth required" }, { status: 401 });
  const body = (await req.json()) as MenuOverride;
  const item = allMenuItems().find((i) => i.id === body.itemId);
  if (!item) return NextResponse.json({ error: "Unknown item" }, { status: 404 });
  if (body.price !== undefined && (body.price < 1 || body.price > 2000)) {
    return NextResponse.json({ error: "Price out of range" }, { status: 400 });
  }
  await mutate((db) => {
    const existing = db.settings.menuOverrides.find((o) => o.itemId === body.itemId);
    if (existing) {
      existing.price = body.price ?? existing.price;
      existing.soldOut = body.soldOut ?? existing.soldOut;
    } else {
      db.settings.menuOverrides.push({ itemId: body.itemId, price: body.price, soldOut: body.soldOut });
    }
  });
  return NextResponse.json({ ok: true, kitchens: RESTAURANTS.length });
}

import { NextResponse } from "next/server";
import { CATEGORIES, COLLECTIONS, RESTAURANTS, SURVEY } from "@/lib/data";
import { dbMode, readDB } from "@/lib/repo";

export async function GET() {
  const db = await readDB();
  const overrides = new Map(db.settings.menuOverrides.map((o) => [o.itemId, o]));
  const restaurants = RESTAURANTS.map((r) => ({
    ...r,
    menu: r.menu.map((m) => {
      const o = overrides.get(m.id);
      return o ? { ...m, price: o.price ?? m.price, soldOut: o.soldOut ?? m.soldOut } : m;
    }),
  }));
  return NextResponse.json({
    hubs: db.settings.hubs,
    categories: CATEGORIES,
    collections: COLLECTIONS,
    restaurants,
    survey: SURVEY,
    runtime: {
      db: dbMode(),
      email: process.env.RESEND_API_KEY ? "resend" : "simulated",
      mcp: process.env.SWIGGY_MCP_URL ? "live" : "simulated",
      maps: "osm+carto",
    },
  });
}

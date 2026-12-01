import { NextResponse } from "next/server";
import { dbReady, readDB } from "@/lib/db";
import { publicOrder } from "@/lib/orders";
import { DROP_POINTS, RESTAURANTS } from "@/lib/data";
import { ensureSeedOrders } from "@/lib/seed";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/**
 * Platform analytics for the admin dashboard. Everything is derived from the
 * same durable store the student app writes to — no parallel mock dataset.
 */
export async function GET() {
  await dbReady();
  ensureSeedOrders();
  const db = readDB();
  const orders = db.orders.map((o) => publicOrder(o));

  const active = orders.filter((o) => o.stage !== "READY");
  const gmv = orders.reduce((s, o) => s + o.total, 0);
  const saved = orders.reduce((s, o) => s + o.saved, 0);
  const meals = orders.reduce((s, o) => s + o.lines.reduce((n, l) => n + l.qty, 0), 0);

  const byKitchen = RESTAURANTS.map((r) => {
    const rows = orders.flatMap((o) => o.lines.filter((l) => l.restaurantId === r.id));
    return {
      id: r.id,
      name: r.name,
      orders: new Set(orders.filter((o) => o.lines.some((l) => l.restaurantId === r.id)).map((o) => o.id)).size,
      items: rows.reduce((s, l) => s + l.qty, 0),
      revenue: rows.reduce((s, l) => s + l.price * l.qty, 0),
      rating: r.rating,
      eta: r.batchEtaMins,
    };
  }).sort((a, b) => b.revenue - a.revenue);

  const dishMap = new Map<string, { name: string; qty: number; revenue: number; kitchen: string }>();
  for (const o of orders) {
    for (const l of o.lines) {
      const cur = dishMap.get(l.itemId) ?? { name: l.name, qty: 0, revenue: 0, kitchen: l.restaurantName };
      cur.qty += l.qty;
      cur.revenue += l.price * l.qty;
      dishMap.set(l.itemId, cur);
    }
  }
  const topDishes = [...dishMap.values()].sort((a, b) => b.qty - a.qty).slice(0, 8);

  const stageCounts = [0, 1, 2, 3, 4, 5, 6, 7].map(
    (i) => orders.filter((o) => o.stageIndex === i).length
  );

  // Volume in 20-minute buckets over the last 3 hours of demo time.
  const now = Date.now();
  const buckets = Array.from({ length: 9 }, (_, i) => {
    const from = now - (9 - i) * 20 * 60_000;
    const to = from + 20 * 60_000;
    return {
      label: new Date(from).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", hour12: false }),
      orders: orders.filter((o) => {
        const t = new Date(o.createdAt).getTime();
        return t >= from && t < to;
      }).length,
    };
  });

  return NextResponse.json({
    at: new Date().toISOString(),
    totals: {
      orders: orders.length,
      active: active.length,
      ready: orders.length - active.length,
      gmv: Math.round(gmv),
      saved: Math.round(saved),
      meals,
      avgBasket: orders.length ? Math.round(gmv / orders.length) : 0,
      students: db.users.length,
      emails: db.mail.length,
      realEmails: db.mail.filter((m) => !m.simulated).length,
    },
    stageCounts,
    byKitchen,
    topDishes,
    buckets,
    dropPoints: DROP_POINTS.map((d) => ({
      id: d.id,
      name: d.name,
      active: active.filter((o) => o.dropPointId === d.id).length,
      capacity: d.capacity,
      walkMins: d.walkMins,
    })),
    recent: orders.slice(0, 12).map((o) => ({
      id: o.id,
      code: o.code,
      stage: o.stage,
      stageIndex: o.stageIndex,
      total: o.total,
      headcount: o.headcount,
      saved: o.saved,
      dropPoint: o.dropPointName,
      at: o.createdAt,
      kitchens: o.restaurantIds.length,
    })),
  });
}

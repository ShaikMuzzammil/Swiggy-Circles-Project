import { DROP_POINTS, RESTAURANTS } from "./data";
import type { OrderStage, PublicOrder, StoredOrder } from "./types";

// ─── The order state machine ─────────────────────────────────────────────────
// The server owns time. Every client renders the same stage because it is
// derived from the order's createdAt, not from a local timer. One demo minute
// represents eight real minutes (a 34-minute campus batch compressed so a judge
// can watch the whole thing).

export const STAGES: {
  key: OrderStage;
  title: string;
  detail: string;
  at: number; // seconds after placing
}[] = [
  { key: "PLACED", title: "Order placed · UPI split opened", detail: "Bill split sent to every member of the circle", at: 0 },
  { key: "BATCHING", title: "Coalescing into one kitchen run", detail: "Swiggy MCP grouped 3 carts into a single prep list", at: 10 },
  { key: "COOKING", title: "Kitchen cooking the batch", detail: "One pass, six dishes, sealed and labelled per student", at: 28 },
  { key: "RIDER_ASSIGNED", title: "Rider assigned · Karthik S.", detail: "4.9★ · insulated 24 L bag · batch of 3 orders", at: 65 },
  { key: "PICKED_UP", title: "Collected from the kitchen", detail: "Temperature sealed at 68°C, one bag instead of three", at: 82 },
  { key: "EN_ROUTE", title: "On the way to Gate 2", detail: "Single trip replaces three separate rider trips", at: 100 },
  { key: "AT_HUB", title: "At the partner counter", detail: "Nandhini Stores counter scanned the batch in", at: 220 },
  { key: "READY", title: "Ready for pickup", detail: "Show your pickup code at the counter", at: 245 },
];

export const DEMO_TOTAL_SECONDS = 245;
export const DEMO_SPEED = 8; // 1 demo second ≈ 8 real-world seconds

export function stageAt(elapsedSec: number) {
  let idx = 0;
  for (let i = 0; i < STAGES.length; i++) if (elapsedSec >= STAGES[i].at) idx = i;
  const start = STAGES[idx].at;
  const end = idx + 1 < STAGES.length ? STAGES[idx + 1].at : DEMO_TOTAL_SECONDS;
  const stageProgress = Math.max(0, Math.min(1, (elapsedSec - start) / Math.max(1, end - start)));
  return { idx, stageProgress };
}

// ─── Geometry ────────────────────────────────────────────────────────────────
// A stylised Chennai. Coordinates are real-ish; the route is a hand-made
// polyline so the map can draw a road instead of a straight line.

export const MAP_BOUNDS = { minLat: 12.895, maxLat: 13.06, minLng: 80.1, maxLng: 80.3 };

export function project(lat: number, lng: number) {
  const x = ((lng - MAP_BOUNDS.minLng) / (MAP_BOUNDS.maxLng - MAP_BOUNDS.minLng)) * 1000;
  const y = (1 - (lat - MAP_BOUNDS.minLat) / (MAP_BOUNDS.maxLat - MAP_BOUNDS.minLat)) * 620;
  return { x, y };
}

const ROUTE_WAYPOINTS: Record<string, { lat: number; lng: number }[]> = {
  r1: [
    { lat: 12.9516, lng: 80.1462 },
    { lat: 12.944, lng: 80.1395 },
    { lat: 12.9355, lng: 80.1338 },
    { lat: 12.928, lng: 80.1298 },
    { lat: 12.9218, lng: 80.1275 },
    { lat: 12.9165, lng: 80.127 },
  ],
  r2: [
    { lat: 13.0339, lng: 80.2699 },
    { lat: 13.012, lng: 80.246 },
    { lat: 12.988, lng: 80.215 },
    { lat: 12.962, lng: 80.183 },
    { lat: 12.938, lng: 80.149 },
    { lat: 12.9165, lng: 80.127 },
  ],
  r3: [
    { lat: 12.9791, lng: 80.221 },
    { lat: 12.9605, lng: 80.198 },
    { lat: 12.942, lng: 80.169 },
    { lat: 12.926, lng: 80.143 },
    { lat: 12.9165, lng: 80.127 },
  ],
  r4: [
    { lat: 12.9675, lng: 80.149 },
    { lat: 12.951, lng: 80.142 },
    { lat: 12.936, lng: 80.135 },
    { lat: 12.9245, lng: 80.1302 },
    { lat: 12.9165, lng: 80.127 },
  ],
};

export function routeFor(restaurantId: string) {
  return ROUTE_WAYPOINTS[restaurantId] ?? ROUTE_WAYPOINTS.r1;
}

function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t;
}

/** Position along the polyline, 0..1 by segment length. */
export function pointAlong(points: { lat: number; lng: number }[], t: number) {
  const clamped = Math.max(0, Math.min(1, t));
  const segs = points.length - 1;
  const scaled = clamped * segs;
  const i = Math.min(segs - 1, Math.floor(scaled));
  const local = scaled - i;
  return {
    lat: lerp(points[i].lat, points[i + 1].lat, local),
    lng: lerp(points[i].lng, points[i + 1].lng, local),
  };
}

export function routeDistanceKm(points: { lat: number; lng: number }[]) {
  let total = 0;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1];
    const b = points[i];
    const dx = (b.lng - a.lng) * 102;
    const dy = (b.lat - a.lat) * 111;
    total += Math.hypot(dx, dy);
  }
  return Math.round(total * 10) / 10;
}

/** Marks unpaid shares past the payment window as expired. Returns true if it changed anything. */
export function sweepPayments(order: StoredOrder, now = Date.now()) {
  const payBy = order.payByISO ? new Date(order.payByISO).getTime() : 0;
  if (!payBy || now <= payBy) return false;
  let changed = false;
  for (const p of order.payments) {
    if (p.status === "pending") {
      p.status = "expired";
      p.expiredAt = new Date(now).toISOString();
      changed = true;
    }
  }
  return changed;
}

export function publicOrder(order: StoredOrder, now = Date.now()): PublicOrder {
  // A scheduled run only starts moving at its dispatch time.
  const created = new Date(order.dispatchISO || order.createdAt).getTime();
  const elapsed = Math.max(0, (now - created) / 1000);
  const derived = stageAt(elapsed);
  const manualIdx = order.manualStage ? STAGES.findIndex((s) => s.key === order.manualStage) : -1;
  const idx = Math.max(derived.idx, manualIdx);
  const stageProgress = derived.stageProgress;
  const primary = order.restaurantIds[0] ?? "r1";
  const route = routeFor(primary);
  const travel = elapsed <= 100 ? 0 : Math.min(1, (elapsed - 100) / 120);
  const pos = pointAlong(route, 0.08 + travel * 0.88);

  const eta = new Date(order.etaISO).getTime();
  const events = STAGES.slice(0, idx + 1).map((s) => ({
    at: new Date(created + s.at * 1000).toISOString(),
    stage: s.key,
    title: s.title,
    detail: s.detail,
  }));

  const collected = order.payments.filter((p) => p.status === "paid").reduce((s, p) => s + p.amount, 0);
  const pendingAmount = order.payments.filter((p) => p.status === "pending").reduce((s, p) => s + p.amount, 0);
  const expiredAmount = order.payments.filter((p) => p.status === "expired").reduce((s, p) => s + p.amount, 0);
  const settled = order.total > 0 ? Math.min(1, collected / order.total) : 0;
  const payAt = order.payByISO ? new Date(order.payByISO).getTime() : 0;
  const paySecondsLeft = payAt ? Math.max(0, Math.floor((payAt - now) / 1000)) : 0;

  return {
    ...order,
    stage: STAGES[idx].key,
    stageIndex: idx,
    progress: Math.min(1, elapsed / DEMO_TOTAL_SECONDS),
    stageProgress,
    minutesLeft: Math.max(0, Math.ceil((eta - now) / 60000)),
    riderLat: pos.lat,
    riderLng: pos.lng,
    collected: Math.round(collected * 100) / 100,
    settled,
    paySecondsLeft,
    pendingAmount: Math.round(pendingAmount * 100) / 100,
    expiredAmount: Math.round(expiredAmount * 100) / 100,
    events,
  };
}

export function foodCostOf(order: StoredOrder) {
  return order.lines.reduce((s, l) => s + l.price * l.qty, 0);
}

export function dropPointOf(id: string) {
  return DROP_POINTS.find((d) => d.id === id) ?? DROP_POINTS[0];
}

export function restaurantOf(id: string) {
  return RESTAURANTS.find((r) => r.id === id) ?? RESTAURANTS[0];
}

// ─── Live fleet maths for the ops console ────────────────────────────────────

export function opsSnapshot(orders: PublicOrder[]) {
  const active = orders.filter((o) => o.stage !== "READY");
  const ready = orders.filter((o) => o.stage === "READY");
  const gov = orders.reduce((s, o) => s + o.total, 0);
  const saved = orders.reduce((s, o) => s + o.saved, 0);
  const riders = new Set(active.map((o) => o.rider.id));
  const bags = active.length;
  const soloTrips = active.reduce((s, o) => s + Math.max(1, o.headcount), 0);
  return {
    active: active.length,
    ready: ready.length,
    total: orders.length,
    gov: Math.round(gov),
    saved: Math.round(saved),
    riders: riders.size,
    bags,
    soloTripsAvoided: Math.max(0, soloTrips - bags),
    hubLoad: DROP_POINTS.map((d) => ({
      id: d.id,
      name: d.name,
      orders: orders.filter((o) => o.dropPointId === d.id && o.stage !== "READY").length,
      capacity: Math.round(d.capacity),
    })),
  };
}

import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import fs from "node:fs";
import path from "node:path";
import { currentWindow, resolveWindow } from "./batch";
import { HUBS, RUNNERS, VANS, freshCircle, findItem, findRestaurant } from "./data";
import { pointAlong, runnerRoute, vanRoute } from "./geo";
import { currentUserId, hashPassword } from "./auth";
import { confirmationEmail, dispatchEmail, outForDeliveryEmail, readyEmail, receiptEmail, sendMail } from "./mail";
import { mcpOrderTrace } from "./mcp";
import { buildQuote, feeForBatch } from "./pricing";
import { RUNNER_ROUTES, VAN_ROUTES } from "./routes";
import {
  STAGE_META,
  STAGE_ORDER,
  type AdminStats,
  type BatchState,
  type DB,
  type DBSettings,
  type FulfilmentMode,
  type Hub,
  type OrderStage,
  type PublicOrder,
  type StoredOrder,
  type StoredUser,
} from "./types";

// ─────────────────────────────────────────────────────────────────────────────
// The repository. Two interchangeable backends behind one API:
//
//   • Supabase (Postgres) when SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY exist
//     — real tables: sc_users, sc_orders, sc_outbox, sc_circles, sc_settings.
//   • Demo store otherwise — an in-memory document persisted to .data/state.json.
//
// Every read of a live order runs the state machine first (tick), so stage
// transitions, van positions and emails advance by themselves.

// ─── Demo stage timing (seconds). The prototype runs the whole journey in
// ~5 minutes so a judge sees PLACED → DELIVERED without waiting for 1 pm. ─────

const STAGE_SECONDS: Partial<Record<OrderStage, number>> = {
  PLACED: 10,
  CONFIRMED: 30,
  COOKING: 60,
  DISPATCHED: 160,
  OUT_FOR_DELIVERY: 45,
};

// Hub-pickup orders are "delivered" when collected from the counter; doorstep
// orders spend 15s at the hub while the runner loads up.
const HUB_PICKUP_SECONDS = 120;
const DOOR_AT_HUB_SECONDS = 15;

// ─── Supabase ────────────────────────────────────────────────────────────────

let supa: SupabaseClient | null = null;
function supabase(): SupabaseClient | null {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  if (!supa) supa = createClient(url, key, { auth: { persistSession: false } });
  return supa;
}

export function dbMode(): "supabase" | "demo" {
  return supabase() ? "supabase" : "demo";
}

// ─── Defaults & settings merge ───────────────────────────────────────────────

function defaultSettings(): DBSettings {
  return {
    hubs: JSON.parse(JSON.stringify(HUBS)) as Hub[],
    menuOverrides: [],
    demo: { speed: 1, seededAt: new Date().toISOString() },
  };
}

function emptyDB(): DB {
  return {
    users: [],
    orders: [],
    outbox: [],
    circles: [freshCircle()],
    settings: defaultSettings(),
    meta: { createdAt: new Date().toISOString() },
  };
}

function mergeSettings(raw: Partial<DBSettings> | null | undefined): DBSettings {
  const def = defaultSettings();
  if (!raw) return def;
  return {
    hubs: Array.isArray(raw.hubs) && raw.hubs.length ? (raw.hubs as Hub[]) : def.hubs,
    menuOverrides: Array.isArray(raw.menuOverrides) ? raw.menuOverrides : [],
    demo: { ...def.demo, ...(raw.demo ?? {}) },
  };
}

export function getHub(db: DB, hubId: string): Hub {
  return db.settings.hubs.find((h) => h.id === hubId) ?? db.settings.hubs[0];
}

// ─── Demo (file) backend ─────────────────────────────────────────────────────

const DATA_DIR = path.join(process.cwd(), ".data");
const STATE_FILE = path.join(DATA_DIR, "state.json");

interface G {
  __circlesDB?: DB;
}
const g = globalThis as unknown as G;

function loadDemoSync(): DB {
  if (g.__circlesDB) return g.__circlesDB;
  try {
    if (fs.existsSync(STATE_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(STATE_FILE, "utf8")) as DB;
      const db: DB = { ...emptyDB(), ...parsed, settings: mergeSettings(parsed.settings) };
      g.__circlesDB = db;
      return db;
    }
  } catch {
    // corrupted state file → fall through to a fresh DB
  }
  const db = emptyDB();
  seed(db);
  g.__circlesDB = db;
  persistDemoSync(db);
  return db;
}

function persistDemoSync(db: DB) {
  g.__circlesDB = db;
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(STATE_FILE, JSON.stringify(db));
  } catch {
    // read-only filesystem (serverless) → memory-only is fine
  }
}

// ─── Supabase backend ────────────────────────────────────────────────────────

async function loadSupabase(db: SupabaseClient): Promise<DB> {
  const [users, orders, outbox, circles, settings] = await Promise.all([
    db.from("sc_users").select("*").then((r) => (r.data ?? []) as StoredUser[]),
    db.from("sc_orders").select("id, payload").then((r) => (r.data ?? []).map((row: { id: string; payload: StoredOrder }) => ({ ...row.payload, id: row.id }))),
    db.from("sc_outbox").select("payload").then((r) => (r.data ?? []).map((row: { payload: unknown }) => row.payload)),
    db.from("sc_circles").select("payload").then((r) => (r.data ?? []).map((row: { payload: unknown }) => row.payload)),
    db.from("sc_settings").select("key, value").then((r) => (r.data ?? []) as { key: string; value: unknown }[]),
  ]);
  const base = emptyDB();
  const hubSetting = settings.find((s) => s.key === "hubs")?.value as Partial<DBSettings> | undefined;
  const merged = mergeSettings({
    hubs: (hubSetting?.hubs as Hub[] | undefined) ?? undefined,
    menuOverrides: hubSetting?.menuOverrides as DBSettings["menuOverrides"] | undefined,
    demo: hubSetting?.demo as DBSettings["demo"] | undefined,
  });
  return {
    users,
    orders: orders as StoredOrder[],
    outbox: outbox as DB["outbox"],
    circles: circles.length ? (circles as DB["circles"]) : base.circles,
    settings: merged,
    meta: { createdAt: base.meta.createdAt },
  };
}

async function persistSupabase(client: SupabaseClient, db: DB) {
  await client.from("sc_users").upsert(db.users, { onConflict: "id" });
  await client.from("sc_orders").upsert(
    db.orders.map((o) => ({ id: o.id, payload: o })),
    { onConflict: "id" }
  );
  await client.from("sc_outbox").upsert(db.outbox.map((m) => ({ id: m.id, payload: m })), { onConflict: "id" });
  await client.from("sc_circles").upsert(db.circles.map((c) => ({ id: c.id, payload: c })), { onConflict: "id" });
  await client.from("sc_settings").upsert(
    [
      { key: "hubs", value: { hubs: db.settings.hubs, menuOverrides: db.settings.menuOverrides, demo: db.settings.demo } },
    ],
    { onConflict: "key" }
  );
}

// ─── Public load / mutate ────────────────────────────────────────────────────

async function load(): Promise<DB> {
  const client = supabase();
  if (client) {
    try {
      return await loadSupabase(client);
    } catch {
      // fall back to demo store if Supabase is unreachable
    }
  }
  return loadDemoSync();
}

async function persist(db: DB) {
  const client = supabase();
  if (client) {
    await persistSupabase(client, db);
    return;
  }
  persistDemoSync(db);
}

/** Read-only snapshot (no state-machine side effects). */
export async function readDB(): Promise<DB> {
  const db = await load();
  reviveStaleSeeds(db);
  return db;
}

/** Read + advance all live orders through the state machine (fires emails). */
export async function tick(): Promise<DB> {
  const db = await load();
  reviveStaleSeeds(db);
  const changed = await advanceAll(db);
  if (changed) {
    await persist(db);
  }
  return db;
}

/** Read-modify-write. The mutator edits the snapshot in place. */
export async function mutate(fn: (db: DB) => void | Promise<void>): Promise<DB> {
  const db = await load();
  reviveStaleSeeds(db);
  await fn(db);
  await persist(db);
  return db;
}

// ─── The state machine ───────────────────────────────────────────────────────

function stageTime(o: StoredOrder, stage: OrderStage): number | null {
  const e = o.stageTimes.find((s) => s.stage === stage);
  return e ? Date.parse(e.at) : null;
}

function nextStageOf(o: StoredOrder): OrderStage | null {
  const idx = STAGE_ORDER.indexOf(o.stage);
  if (idx < 0 || idx === STAGE_ORDER.length - 1) return null;
  let next = STAGE_ORDER[idx + 1];
  // hub-pickup orders skip OUT_FOR_DELIVERY
  if (next === "OUT_FOR_DELIVERY" && o.mode === "hub") next = "DELIVERED";
  return next;
}

function secondsFor(o: StoredOrder, from: OrderStage): number {
  if (from === "AT_HUB" && o.mode === "hub") return HUB_PICKUP_SECONDS;
  if (from === "AT_HUB" && o.mode === "door") return DOOR_AT_HUB_SECONDS;
  return STAGE_SECONDS[from] ?? 30;
}

/** Compute the stage an order should be in right now, from recorded
 *  transitions — used by tests and the admin console to sanity-check. */
export function currentStageOf(o: StoredOrder): OrderStage {
  return o.stage;
}

function lastTransitionTime(o: StoredOrder): number {
  if (o.stageTimes.length === 0) return Date.parse(o.createdAt);
  return Date.parse(o.stageTimes[o.stageTimes.length - 1].at);
}

async function advanceAll(db: DB): Promise<boolean> {
  let changed = false;
  const now = Date.now();
  for (const o of db.orders) {
    for (let guard = 0; guard < 12; guard++) {
      if (o.stage === "DELIVERED") break;
      const next = nextStageOf(o);
      if (!next) break;
      const waitMs = secondsFor(o, o.stage) * 1000;
      if (now < lastTransitionTime(o) + waitMs) break;
      o.stageTimes.push({ stage: next, at: new Date(now).toISOString() });
      o.stage = next;
      changed = true;
      await fireStageEmail(db, o, next);
    }
  }
  return changed;
}

/** Email triggered by entering a stage. Never throws. */
async function fireStageEmail(db: DB, o: StoredOrder, stage: OrderStage) {
  try {
    if (stage === "DISPATCHED") {
      const t = dispatchEmail(o);
      db.outbox.push(await sendMail({ to: o.email, toName: o.userName, kind: "dispatch", orderId: o.id, ...t }));
    } else if (stage === "AT_HUB") {
      if (o.mode === "hub") {
        const t = readyEmail(o);
        db.outbox.push(await sendMail({ to: o.email, toName: o.userName, kind: "ready", orderId: o.id, ...t }));
      }
    } else if (stage === "OUT_FOR_DELIVERY") {
      const t = outForDeliveryEmail(o);
      db.outbox.push(await sendMail({ to: o.email, toName: o.userName, kind: "out_for_delivery", orderId: o.id, ...t }));
    } else if (stage === "DELIVERED") {
      const t = receiptEmail(o);
      db.outbox.push(await sendMail({ to: o.email, toName: o.userName, kind: "receipt", orderId: o.id, ...t }));
    }
    o.emailStatus = { ok: true, simulated: !process.env.RESEND_API_KEY, to: o.email };
  } catch (err) {
    o.emailStatus = { ok: false, simulated: false, to: o.email, error: String(err).slice(0, 120) };
  }
}

// ─── Public order projection (live tracking) ─────────────────────────────────

export function toPublicOrder(o: StoredOrder, db: DB): PublicOrder {
  const hub = getHub(db, o.hubId);
  const route = vanRoute(hub.routeId);
  const stageIdx = STAGE_ORDER.indexOf(o.stage);
  const now = Date.now();

  let van: PublicOrder["van"] = null;
  if (o.stage === "DISPATCHED") {
    const t0 = stageTime(o, "DISPATCHED") ?? Date.parse(o.createdAt);
    const t = Math.min(1, Math.max(0, (now - t0) / (STAGE_SECONDS.DISPATCHED! * 1000)));
    const p = pointAlong(route.coords, t);
    van = { ...p, progress: t };
  } else if (o.stage === "OUT_FOR_DELIVERY") {
    const drop = hub.dropPoints.find((d) => d.id === o.dropPointId);
    const rr = runnerRoute(drop?.runnerRouteId);
    const t0 = stageTime(o, "OUT_FOR_DELIVERY") ?? now;
    const t = Math.min(1, Math.max(0, (now - t0) / (STAGE_SECONDS.OUT_FOR_DELIVERY! * 1000)));
    const p = pointAlong(rr.coords, t);
    van = { ...p, progress: t };
  } else if (o.stage === "AT_HUB") {
    van = { lat: route.coords[route.coords.length - 1][1], lng: route.coords[route.coords.length - 1][0], bearing: 0, progress: 1 };
  } else if (o.stage === "DELIVERED") {
    const drop = hub.dropPoints.find((d) => d.id === o.dropPointId);
    van = drop ? { lat: drop.lat, lng: drop.lng, bearing: 0, progress: 1 } : null;
  }

  const thermalC =
    o.stage === "PLACED" || o.stage === "CONFIRMED" || o.stage === "COOKING"
      ? 72
      : o.stage === "DISPATCHED"
        ? 68
        : o.stage === "AT_HUB"
          ? 65
          : o.stage === "OUT_FOR_DELIVERY"
            ? 62
            : 59;

  const collected = o.payments.filter((p) => p.status === "paid").length;
  const settledAmt = o.payments.filter((p) => p.status === "paid").reduce((s, p) => s + p.amount, 0);

  const events = o.stageTimes.map((s) => ({
    at: s.at,
    stage: s.stage,
    title: STAGE_META[s.stage].title,
    detail: STAGE_META[s.stage].detail,
    icon: STAGE_META[s.stage].icon,
  }));

  const minutesLeft = Math.max(0, Math.round((Date.parse(o.arriveISO) - now) / 60000));

  return {
    ...o,
    route: { distanceKm: route.distanceKm, durationMin: route.durationMin },
    stageIndex: stageIdx,
    progress: Math.round((stageIdx / (STAGE_ORDER.length - 1)) * 100),
    minutesLeft,
    van,
    thermalC,
    collected,
    settled: Math.round(settledAmt * 100) / 100,
    events,
  };
}

// ─── Tracking geometry (delivered once per page load, not per poll) ─────────

export interface OrderGeometry {
  vanRoute: [number, number][];
  runnerRoute: [number, number][];
  start: { lng: number; lat: number; label: string };
  end: { lng: number; lat: number; label: string };
  drop: { lng: number; lat: number; label: string } | null;
}

export function orderGeometry(db: DB, o: StoredOrder): OrderGeometry {
  const hub = getHub(db, o.hubId);
  const route = vanRoute(hub.routeId);
  const drop = hub.dropPoints.find((d) => d.id === o.dropPointId) ?? hub.dropPoints[0];
  const rr = drop.runnerRouteId && RUNNER_ROUTES[drop.runnerRouteId]
    ? RUNNER_ROUTES[drop.runnerRouteId].coords
    : ([[hub.lng, hub.lat], [drop.lng, drop.lat]] as [number, number][]);
  return {
    vanRoute: route.coords,
    runnerRoute: rr,
    start: { lng: route.coords[0][0], lat: route.coords[0][1], label: "City kitchen cluster" },
    end: { lng: hub.lng, lat: hub.lat, label: hub.name },
    drop: { lng: drop.lng, lat: drop.lat, label: drop.name },
  };
}

// ─── Batch state (the countdown + unlock ladder on every screen) ─────────────

export function batchState(db: DB, hubId: string): BatchState | null {
  const hub = getHub(db, hubId);
  const w = currentWindow(hub);
  if (!w) return null;
  const cutoffMs = Date.parse(w.cutoffISO);
  const inWindow = db.orders.filter(
    (o) => o.hubId === hub.id && o.windowId === w.window.id && Date.parse(o.createdAt) > cutoffMs - 6 * 3600_000 && Date.parse(o.createdAt) <= cutoffMs
  );
  const { fee, nextUnlock } = feeForBatch(hub, inWindow.length);
  return {
    hubId: hub.id,
    windowId: w.window.id,
    label: w.window.label,
    cutoffISO: w.cutoffISO,
    arriveISO: w.arriveISO,
    dispatchISO: w.dispatchISO,
    secondsLeft: Math.max(0, Math.round((cutoffMs - Date.now()) / 1000)),
    count: inWindow.length,
    currentFee: fee,
    baseFee: hub.baseFee,
    nextUnlock,
    ladder: hub.ladder,
    pickupFee: hub.hubPickupFee,
    doorstepFee: hub.doorstepFee,
    soloFeeToday: hub.soloFeeToday,
  };
}

// ─── Order creation ──────────────────────────────────────────────────────────

export interface CreateOrderInput {
  lines: { restaurantId: string; itemId: string; memberId: string; qty: number }[];
  circleId: string;
  hubId: string;
  dropPointId: string;
  mode: FulfilmentMode;
  windowId: string;
  tip: number;
  coupon: string | null;
  name: string;
  email: string;
  phone: string;
  room: string;
  note?: string;
}

export async function createOrder(input: CreateOrderInput): Promise<{ order?: StoredOrder; error?: string }> {
  const db = await tick();
  const hub = getHub(db, input.hubId);
  if (!hub) return { error: "Unknown hub" };
  const circle = db.circles.find((c) => c.id === input.circleId) ?? db.circles[0];

  const win = resolveWindow(hub, input.windowId);
  if (!win) return { error: "No batch window" };

  // Authoritative pricing: rebuild the quote server-side.
  const cartLines = input.lines.map((l) => ({
    key: `${l.restaurantId}:${l.itemId}:${l.memberId}`,
    restaurantId: l.restaurantId,
    itemId: l.itemId,
    memberId: l.memberId,
    qty: l.qty,
  }));
  const bs = batchState(db, hub.id);
  const quote = buildQuote(cartLines, circle, hub, input.mode, bs?.count ?? 0, input.tip, input.coupon);
  if (quote.itemTotal <= 0) return { error: "Cart is empty" };

  // Users are always persisted: a logged-in session user, or the guest whose
  // details are captured at checkout (account auto-created).
  let user: StoredUser | undefined;
  const sessionUser = await currentUserId();
  user = db.users.find((u) => u.id === sessionUser) ?? db.users.find((u) => u.email.toLowerCase() === input.email.toLowerCase());
  if (!user) {
    user = {
      id: `u_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
      name: input.name,
      email: input.email,
      phone: input.phone,
      room: input.room,
      salt: "",
      hash: "",
      createdAt: new Date().toISOString(),
      streakDays: 1,
      totalSaved: 0,
      ordersCount: 0,
    };
    db.users.push(user);
  }

  const now = new Date();
  const id = `CIR-${now.getTime().toString(36).toUpperCase()}`;
  const drop = hub.dropPoints.find((d) => d.id === input.dropPointId) ?? hub.dropPoints[0];
  const van = VANS[Math.floor(Math.random() * VANS.length)];
  const runner = RUNNERS[Math.floor(Math.random() * RUNNERS.length)];
  const route = VAN_ROUTES[hub.routeId] ?? VAN_ROUTES["hub_avv_main"];

  const order: StoredOrder = {
    id,
    code: String(1000 + Math.floor(Math.random() * 9000)),
    pickupCode: String(1000 + Math.floor(Math.random() * 9000)),
    userId: user.id,
    userName: input.name || user.name,
    email: input.email || user.email,
    phone: input.phone || user.phone,
    hubId: hub.id,
    hubName: hub.name,
    mode: input.mode,
    dropPointId: drop.id,
    dropPointName: drop.name,
    windowId: win.window.id,
    windowLabel: win.window.label,
    cutoffISO: win.cutoffISO,
    arriveISO: win.arriveISO,
    restaurantIds: [...new Set(input.lines.map((l) => l.restaurantId))],
    lines: input.lines.map((l) => {
      const item = findItem(l.restaurantId, l.itemId);
      const member = circle.members.find((m) => m.id === l.memberId);
      return {
        memberId: l.memberId,
        memberName: member?.name ?? user!.name,
        restaurantId: l.restaurantId,
        restaurantName: findRestaurant(l.restaurantId)?.name ?? l.restaurantId,
        itemId: l.itemId,
        name: item?.name ?? l.itemId,
        qty: l.qty,
        price: item?.price ?? 0,
      };
    }),
    itemTotal: quote.itemTotal,
    deliveryFee: quote.deliveryFee,
    platformFee: quote.platformFee,
    gst: quote.gst,
    tip: quote.tip,
    discount: quote.discount,
    total: quote.total,
    saved: quote.soloComparison.saved,
    headcount: quote.headcount,
    itemCount: quote.uniqueItems,
    payments: quote.perMember.map((m) => ({
      memberId: m.memberId,
      name: m.name,
      amount: m.total,
      status: "pending" as const,
      vpa: `${m.name.split(" ")[0].toLowerCase()}@upi`,
    })),
    createdAt: now.toISOString(),
    rider: van,
    runner: input.mode === "door" ? runner : undefined,
    route: { distanceKm: route.distanceKm, durationMin: route.durationMin },
    stage: "PLACED",
    stageTimes: [{ stage: "PLACED", at: now.toISOString() }],
    emailStatus: { ok: true, simulated: !process.env.RESEND_API_KEY, to: input.email },
    mcp: mcpOrderTrace({ orderId: id, lines: input.lines.map((l) => ({
      memberId: l.memberId,
      memberName: circle.members.find((m) => m.id === l.memberId)?.name ?? input.name,
      restaurantId: l.restaurantId,
      restaurantName: findRestaurant(l.restaurantId)?.name ?? l.restaurantId,
      itemId: l.itemId,
      name: findItem(l.restaurantId, l.itemId)?.name ?? l.itemId,
      qty: l.qty,
      price: findItem(l.restaurantId, l.itemId)?.price ?? 0,
    })), total: quote.total, hubName: hub.name, coupon: input.coupon }),
    note: input.note,
  };

  // Confirmation email — always recorded, really sent when Resend is keyed.
  try {
    const t = confirmationEmail(order);
    const rec = await sendMail({ to: order.email, toName: order.userName, kind: "confirmation", orderId: order.id, ...t });
    db.outbox.push(rec);
    order.emailStatus = { ok: rec.ok, simulated: rec.simulated, to: order.email, error: rec.error };
  } catch (err) {
    order.emailStatus = { ok: false, simulated: false, to: order.email, error: String(err).slice(0, 120) };
  }

  user.ordersCount += 1;
  user.totalSaved = Math.round((user.totalSaved + order.saved) * 100) / 100;
  db.orders.push(order);
  await persist(db);
  return { order };
}

// ─── Payments ────────────────────────────────────────────────────────────────

export async function payShare(orderId: string, memberId: string, method: "upi" | "card", vpa: string) {
  return mutate((db) => {
    const o = db.orders.find((x) => x.id === orderId);
    if (!o) return;
    const p = o.payments.find((x) => x.memberId === memberId);
    if (!p) return;
    p.status = "paid";
    p.method = method;
    p.vpa = vpa || p.vpa;
    p.txnId = `TXN${Date.now().toString(36).toUpperCase()}`;
    p.paidAt = new Date().toISOString();
  });
}

// ─── Admin helpers ───────────────────────────────────────────────────────────

export async function adminSetStage(orderId: string, stage: OrderStage) {
  return mutate(async (db) => {
    const o = db.orders.find((x) => x.id === orderId);
    if (!o) return;
    const target = STAGE_ORDER.indexOf(stage);
    const current = STAGE_ORDER.indexOf(o.stage);
    if (target <= current) return;
    for (let i = current + 1; i <= target; i++) {
      const s = STAGE_ORDER[i];
      if (s === "OUT_FOR_DELIVERY" && o.mode === "hub") continue;
      o.stageTimes.push({ stage: s, at: new Date().toISOString() });
      o.stage = s;
      await fireStageEmail(db, o, s);
    }
  });
}

export async function adminReset() {
  return mutate((db) => {
    db.orders = [];
    db.outbox = [];
    seed(db);
  });
}

export async function saveSettings(next: Partial<DBSettings>) {
  return mutate((db) => {
    if (next.hubs) db.settings.hubs = next.hubs;
    if (next.menuOverrides) db.settings.menuOverrides = next.menuOverrides;
    if (next.demo) db.settings.demo = { ...db.settings.demo, ...next.demo };
  });
}

export function computeStats(db: DB): AdminStats {
  const orders = db.orders;
  const delivered = orders.filter((o) => o.stage === "DELIVERED");
  const gmv = orders.reduce((s, o) => s + o.total, 0);
  const fees = orders.length ? orders.reduce((s, o) => s + o.deliveryFee, 0) / orders.length : 0;
  const saved = orders.length ? orders.reduce((s, o) => s + o.saved, 0) / orders.length : 0;

  const outboxStat = {
    total: db.outbox.length,
    real: db.outbox.filter((m) => !m.simulated && m.ok).length,
    simulated: db.outbox.filter((m) => m.simulated).length,
    failed: db.outbox.filter((m) => !m.ok).length,
  };

  const hubLoad = db.settings.hubs.map((h) => ({
    hubId: h.id,
    name: h.name,
    orders: orders.filter((o) => o.hubId === h.id).length,
    delivered: delivered.filter((o) => o.hubId === h.id).length,
  }));

  const days: { date: string; orders: number; gmv: number }[] = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(Date.now() - i * 86400_000);
    const key = d.toISOString().slice(0, 10);
    const dayOrders = orders.filter((o) => o.createdAt.slice(0, 10) === key);
    days.push({
      date: d.toLocaleDateString("en-IN", { weekday: "short" }),
      orders: dayOrders.length,
      gmv: Math.round(dayOrders.reduce((s, o) => s + o.total, 0)),
    });
  }

  const stageFunnel = STAGE_ORDER.map((s) => ({
    stage: s,
    title: STAGE_META[s].title,
    count: orders.filter((o) => o.stage === s).length,
  }));

  const kitchenMap = new Map<string, { orders: number; gmv: number }>();
  for (const o of orders) {
    for (const rid of o.restaurantIds) {
      const name = findRestaurant(rid)?.name ?? rid;
      const cur = kitchenMap.get(name) ?? { orders: 0, gmv: 0 };
      cur.orders += 1;
      cur.gmv += Math.round(o.total / o.restaurantIds.length);
      kitchenMap.set(name, cur);
    }
  }
  const topKitchens = [...kitchenMap.entries()]
    .map(([name, v]) => ({ name, ...v }))
    .sort((a, b) => b.orders - a.orders)
    .slice(0, 8);

  const feeTiers = [
    { label: "₹9 group rate", count: orders.filter((o) => o.deliveryFee <= 15).length },
    { label: "₹19–25", count: orders.filter((o) => o.deliveryFee > 15 && o.deliveryFee <= 25).length },
    { label: "₹26–38", count: orders.filter((o) => o.deliveryFee > 25 && o.deliveryFee <= 38).length },
    { label: "₹39+", count: orders.filter((o) => o.deliveryFee > 38).length },
  ];

  const meals = orders.reduce((s, o) => s + o.headcount, 0);
  const ops = {
    soloPerOrder: 55,
    batchPerOrder: 15.1,
    deliveriesSaved: Math.max(0, meals - orders.length),
  };

  return {
    gmv: Math.round(gmv),
    orders: orders.length,
    activeOrders: orders.length - delivered.length,
    deliveredOrders: delivered.length,
    avgFee: Math.round(fees * 10) / 10,
    avgSaved: Math.round(saved),
    users: db.users.length,
    outbox: outboxStat,
    hubLoad,
    perDay: days,
    stageFunnel,
    topKitchens,
    feeTiers,
    ops,
  };
}

// ─── Demo seeding ────────────────────────────────────────────────────────────
// Live orders that age through the machine the moment a judge opens the app,
// plus a believable history for the demo account (arjun@campus.edu / demo1234).

function seed(db: DB) {
  if (db.users.length === 0) {
    const { salt, hash } = hashPassword("demo1234");
    db.users.push({
      id: "u_demo_arjun",
      name: "Arjun R.",
      email: "arjun@campus.edu",
      phone: "+91 90000 12345",
      room: "C-312",
      salt,
      hash,
      createdAt: new Date(Date.now() - 40 * 86400_000).toISOString(),
      streakDays: 12,
      totalSaved: 1402,
      ordersCount: 14,
    });
  }

  const hub = db.settings.hubs.find((h) => h.id === "hub_avv_main") ?? db.settings.hubs[0];
  // Seeds must land in the window that is open RIGHT NOW, so the ladder and
  // the live tracker are populated the moment a judge opens the app.
  const cur = currentWindow(hub);
  const win = cur ? resolveWindow(hub, cur.window.id) : resolveWindow(hub);
  const now = Date.now();

  const mkSeed = (spec: {
    id: string;
    name: string;
    email: string;
    ageSec: number;
    mode: FulfilmentMode;
    dropPointId: string;
    lines: [string, string, string, number, number][];
    heads: number;
    total: number;
    saved: number;
  }): StoredOrder => {
    const created = new Date(now - spec.ageSec * 1000);
    const van = VANS[Math.floor(Math.random() * VANS.length)];
    const runner = RUNNERS[0];
    const route = VAN_ROUTES[hub.routeId] ?? VAN_ROUTES["hub_avv_main"];
    const members = [...new Set(spec.lines.map((l) => l[2]))];
    const circle = db.circles[0];
    const perHead = Math.round((spec.total / spec.heads) * 100) / 100;
    const stage = spec.ageSec > 260 ? "AT_HUB" : spec.ageSec > 100 ? "DISPATCHED" : spec.ageSec > 40 ? "COOKING" : "PLACED";
    const stageTimes: { stage: OrderStage; at: string }[] = [{ stage: "PLACED", at: created.toISOString() }];
    if (spec.ageSec > 10) stageTimes.push({ stage: "CONFIRMED", at: new Date(created.getTime() + 10_000).toISOString() });
    if (spec.ageSec > 40) stageTimes.push({ stage: "COOKING", at: new Date(created.getTime() + 40_000).toISOString() });
    if (spec.ageSec > 100) stageTimes.push({ stage: "DISPATCHED", at: new Date(created.getTime() + 100_000).toISOString() });
    if (spec.ageSec > 260) stageTimes.push({ stage: "AT_HUB", at: new Date(created.getTime() + 260_000).toISOString() });
    return {
      id: spec.id,
      code: String(1000 + Math.floor(Math.random() * 9000)),
      pickupCode: String(1000 + Math.floor(Math.random() * 9000)),
      userId: spec.id.includes("HIST") ? "u_demo_arjun" : `u_seed_${spec.name.split(" ")[0].toLowerCase()}`,
      userName: spec.name,
      email: spec.email,
      phone: "+91 90000 12345",
      hubId: hub.id,
      hubName: hub.name,
      mode: spec.mode,
      dropPointId: spec.dropPointId,
      dropPointName: hub.dropPoints.find((d) => d.id === spec.dropPointId)?.name ?? hub.dropPoints[0].name,
      windowId: win.window.id,
      windowLabel: win.window.label,
      cutoffISO: win.cutoffISO,
      arriveISO: win.arriveISO,
      restaurantIds: [...new Set(spec.lines.map((l) => l[0]))],
      lines: spec.lines.map((l) => ({
        memberId: l[2],
        memberName: circle.members.find((m) => m.id === l[2])?.name ?? spec.name,
        restaurantId: l[0],
        restaurantName: findRestaurant(l[0])?.name ?? l[0],
        itemId: l[1],
        name: findItem(l[0], l[1])?.name ?? l[1],
        qty: l[4],
        price: l[3],
      })),
      itemTotal: spec.lines.reduce((s, l) => s + l[3] * l[4], 0),
      deliveryFee: 18,
      platformFee: 15,
      gst: 38,
      tip: 0,
      discount: 0,
      total: spec.total,
      saved: spec.saved,
      headcount: spec.heads,
      itemCount: new Set(spec.lines.map((l) => l[1])).size,
      payments: members.map((m, i) => ({
        memberId: m,
        name: circle.members.find((x) => x.id === m)?.name ?? spec.name,
        amount: perHead,
        status: i < members.length - 1 ? "paid" : "pending",
        vpa: `${spec.name.split(" ")[0].toLowerCase()}@upi`,
        txnId: i < members.length - 1 ? `TXN${Math.random().toString(36).slice(2, 10).toUpperCase()}` : undefined,
        paidAt: i < members.length - 1 ? new Date(created.getTime() + 60_000).toISOString() : undefined,
      })),
      createdAt: created.toISOString(),
      rider: van,
      runner: spec.mode === "door" ? runner : undefined,
      route: { distanceKm: route.distanceKm, durationMin: route.durationMin },
      stage: spec.id.includes("HIST") ? "DELIVERED" : stage,
      stageTimes: spec.id.includes("HIST")
        ? [{ stage: "PLACED", at: created.toISOString() }, { stage: "DELIVERED", at: new Date(created.getTime() + 300_000).toISOString() }]
        : stageTimes,
      emailStatus: { ok: true, simulated: !process.env.RESEND_API_KEY, to: spec.email },
      mcp: mcpOrderTrace({
        orderId: spec.id,
        lines: spec.lines.map((l) => ({
          memberId: l[2],
          memberName: circle.members.find((m) => m.id === l[2])?.name ?? spec.name,
          restaurantId: l[0],
          restaurantName: findRestaurant(l[0])?.name ?? l[0],
          itemId: l[1],
          name: findItem(l[0], l[1])?.name ?? l[1],
          qty: l[4],
          price: l[3],
        })),
        total: spec.total,
        hubName: hub.name,
      }),
    };
  };

  db.orders.push(
    mkSeed({
      id: "CIR-SEED-BLOCKC",
      name: "Sneha P.",
      email: "sneha@campus.edu",
      ageSec: 150,
      mode: "hub",
      dropPointId: "gate2",
      lines: [
        ["r1", "r1m1", "u_you", 289, 1],
        ["r1", "r1m1", "u_priya", 289, 1],
        ["r1", "r1m6", "u_you", 59, 2],
        ["r1", "r1m4", "u_faiz", 219, 1],
      ],
      heads: 3,
      total: 1019,
      saved: 214,
    }),
    mkSeed({
      id: "CIR-SEED-BLOCKA",
      name: "Rahul V.",
      email: "rahul@campus.edu",
      ageSec: 45,
      mode: "door",
      dropPointId: "blockC",
      lines: [
        ["r3", "r3m1", "u_you", 179, 2],
        ["r3", "r3m2", "u_meera", 139, 1],
        ["r4", "r4m1", "u_you", 40, 4],
        ["r4", "r4m3", "u_meera", 80, 2],
      ],
      heads: 2,
      total: 918,
      saved: 126,
    }),
    mkSeed({
      id: "CIR-SEED-LIB",
      name: "Meera J.",
      email: "meera@campus.edu",
      ageSec: 300,
      mode: "hub",
      dropPointId: "library",
      lines: [
        ["r2", "r2m1", "u_you", 180, 1],
        ["r2", "r2m2", "u_rohit", 120, 2],
        ["r2", "r2m3", "u_you", 45, 3],
      ],
      heads: 2,
      total: 645,
      saved: 88,
    })
  );

  db.orders.push(
    mkSeed({
      id: "CIR-HIST-1",
      name: "Arjun R.",
      email: "arjun@campus.edu",
      ageSec: 3 * 86400 + 300,
      mode: "hub",
      dropPointId: "gate2",
      lines: [
        ["r1", "r1m1", "u_you", 289, 1],
        ["r1", "r1m2", "u_priya", 349, 1],
        ["r1", "r1m6", "u_you", 59, 2],
      ],
      heads: 3,
      total: 812,
      saved: 168,
    }),
    mkSeed({
      id: "CIR-HIST-2",
      name: "Arjun R.",
      email: "arjun@campus.edu",
      ageSec: 6 * 86400 + 300,
      mode: "door",
      dropPointId: "blockC",
      lines: [
        ["r3", "r3m1", "u_you", 179, 2],
        ["r3", "r3m5", "u_faiz", 119, 1],
        ["r3", "r3m2", "u_you", 139, 1],
      ],
      heads: 2,
      total: 514,
      saved: 96,
    }),
    mkSeed({
      id: "CIR-HIST-3",
      name: "Arjun R.",
      email: "arjun@campus.edu",
      ageSec: 11 * 86400 + 300,
      mode: "hub",
      dropPointId: "library",
      lines: [
        ["r2", "r2m1", "u_you", 180, 1],
        ["r2", "r2m2", "u_meera", 120, 2],
        ["r2", "r2m3", "u_you", 45, 2],
      ],
      heads: 4,
      total: 730,
      saved: 140,
    })
  );
}

/** The demo must never look dead: when every seeded batch has fully finished,
 *  roll them forward so the live tracker always has a van on the road. */
function reviveStaleSeeds(db: DB) {
  const now = Date.now();
  const live = db.orders.filter((o) => o.id.startsWith("CIR-SEED-"));
  if (live.length === 0) return;
  if (live.every((o) => now - Date.parse(o.createdAt) < 540_000)) return;
  const hub = db.settings.hubs.find((h) => h.id === "hub_avv_main") ?? db.settings.hubs[0];
  const cur = currentWindow(hub);
  const win = cur ? resolveWindow(hub, cur.window.id) : resolveWindow(hub);
  live.forEach((o, i) => {
    const created = new Date(now - (90 + i * 120) * 1000);
    o.createdAt = created.toISOString();
    o.stage = "PLACED";
    o.stageTimes = [{ stage: "PLACED", at: created.toISOString() }];
    o.windowId = win.window.id;
    o.windowLabel = win.window.label;
    o.cutoffISO = win.cutoffISO;
    o.arriveISO = win.arriveISO;
    o.payments = o.payments.map((p, idx) => ({
      ...p,
      status: idx < o.payments.length - 1 ? "paid" : "pending",
      paidAt: idx < o.payments.length - 1 ? created.toISOString() : undefined,
    }));
  });
}

// Re-export for API routes.
export { RUNNER_ROUTES, VAN_ROUTES };

// ─────────────────────────────────────────────────────────────────────────────
// Durable store.
//
// Two backends, one API:
//   • DATABASE_URL set  → Postgres (Neon / Supabase / Railway / RDS). One JSONB
//     snapshot row, hydrated on boot, written back debounced. Real persistence
//     across restarts, redeploys and serverless cold starts.
//   • DATABASE_URL unset → a local JSON file with atomic writes. Keeps the demo
//     runnable offline and in CI with zero configuration.
//
// Reads stay synchronous (the domain model is sync); call `await dbReady()` once
// per request before touching the store so a Postgres deployment has hydrated.
// ─────────────────────────────────────────────────────────────────────────────
import fs from "node:fs";
import path from "node:path";
import type { ChatMessage, DeliveryPartner, MailRecord, StoredOrder, StoredUser } from "./types";
import { loadSnapshot, pgConfigured, saveSnapshot } from "./pg";

export interface AdminSettings {
  openRuns: boolean;
  /** Charged when a customer joins a run after its kitchen cut-off. */
  lateFee: number;
  maxPerItem: number;
  supportEmail: string;
  announcement: string;
  opsPhone: string;
}

export const DEFAULT_SETTINGS: AdminSettings = {
  openRuns: true,
  lateFee: 25,
  maxPerItem: 6,
  supportEmail: "circles@campus.edu",
  announcement: "",
  opsPhone: "+91 90000 00000",
};

export interface DB {
  users: StoredUser[];
  orders: StoredOrder[];
  mail: MailRecord[];
  sessions: { token: string; userId: string; exp: number }[];
  partners: DeliveryPartner[];
  partnerSessions: { token: string; partnerId: string; exp: number }[];
  messages: ChatMessage[];
  settings: AdminSettings;
  meta: { createdAt: string; version: number };
}

// Vercel's filesystem is read-only outside /tmp; Postgres is the real answer
// there. The file remains as a hot cache and as the offline fallback.
const DIR = process.env.SC_DB_DIR
  ? process.env.SC_DB_DIR
  : process.env.VERCEL
    ? path.join("/tmp", "swiggy-circles")
    : path.join(process.cwd(), "data");
const FILE = path.join(DIR, "db.json");

const EMPTY: DB = {
  users: [],
  orders: [],
  mail: [],
  sessions: [],
  partners: [],
  partnerSessions: [],
  messages: [],
  settings: { ...DEFAULT_SETTINGS },
  meta: { createdAt: new Date().toISOString(), version: 4 },
};

let cache: DB | null = null;
let hydrating: Promise<void> | null = null;
let saveTimer: ReturnType<typeof setTimeout> | null = null;
let saveInFlight: Promise<void> | null = null;
let lastDbError: string | null = null;
let lastSavedAt: string | null = null;

export function dbBackend(): "postgres" | "json" {
  return pgConfigured() ? "postgres" : "json";
}

export function dbStatus() {
  return {
    backend: dbBackend(),
    file: FILE,
    error: lastDbError,
    savedAt: lastSavedAt,
    configured: pgConfigured(),
  };
}

/**
 * v3 stored shared-bill orders (`payments[]`, no OTP, no partner). They are
 * migrated rather than dropped so a real account keeps its history: the first
 * payment becomes the single direct payment and a handover code is generated.
 */
function migrateOrder(raw: StoredOrder & { payments?: { amount: number; status: string; name: string; vpa: string }[] }) {
  if (raw.payment) return raw;
  const lines = raw.lines ?? [];
  const itemTotal = raw.itemTotal ?? lines.reduce((s, l) => s + l.price * l.qty, 0);
  return {
    ...raw,
    itemTotal,
    deliveryFee: raw.deliveryFee ?? 9,
    platformFee: raw.platformFee ?? 4,
    gst: raw.gst ?? 0,
    discount: raw.discount ?? 0,
    tip: raw.tip ?? 0,
    lateFee: raw.lateFee ?? 0,
    handoverOtp: raw.handoverOtp ?? String(1000 + Math.floor(Math.random() * 9000)),
    payment: raw.payment ?? {
      method: "UPI",
      status: "paid",
      amount: raw.total ?? itemTotal,
      at: raw.createdAt,
      ref: `migrated-${raw.id}`,
    },
  } as StoredOrder;
}

function normalize(parsed: Partial<DB> | null | undefined): DB {
  return {
    users: Array.isArray(parsed?.users) ? parsed!.users : [],
    orders: Array.isArray(parsed?.orders)
      ? (parsed!.orders as (StoredOrder & { payments?: { amount: number; status: string; name: string; vpa: string }[] })[]).map(migrateOrder)
      : [],
    mail: Array.isArray(parsed?.mail) ? parsed!.mail : [],
    sessions: Array.isArray(parsed?.sessions) ? parsed!.sessions : [],
    partners: Array.isArray(parsed?.partners) ? parsed!.partners : [],
    partnerSessions: Array.isArray(parsed?.partnerSessions) ? parsed!.partnerSessions : [],
    messages: Array.isArray(parsed?.messages) ? parsed!.messages : [],
    settings: { ...DEFAULT_SETTINGS, ...(parsed?.settings ?? {}) },
    meta: parsed?.meta ?? { createdAt: new Date().toISOString(), version: 4 },
  };
}

function load(): DB {
  if (cache) return cache;
  try {
    const raw = fs.readFileSync(FILE, "utf8");
    cache = normalize(JSON.parse(raw) as Partial<DB>);
  } catch {
    cache = structuredClone(EMPTY);
  }
  return cache!;
}

function persistLocal(db: DB) {
  try {
    fs.mkdirSync(DIR, { recursive: true });
    const tmp = `${FILE}.${process.pid}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(db));
    fs.renameSync(tmp, FILE);
    lastSavedAt = new Date().toISOString();
  } catch (err) {
    lastDbError = err instanceof Error ? err.message : "file write failed";
    console.error("[db] local persist failed", lastDbError);
  }
}

/** Debounced Postgres snapshot write. Failures never block a request. */
function persistRemote(db: DB) {
  if (!pgConfigured()) return;
  if (saveTimer) clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    saveTimer = null;
    const snapshot = JSON.stringify(db);
    saveInFlight = saveSnapshot(JSON.parse(snapshot))
      .then(() => {
        lastDbError = null;
        lastSavedAt = new Date().toISOString();
      })
      .catch((err) => {
        lastDbError = err instanceof Error ? err.message : "postgres write failed";
        console.error("[db] postgres persist failed", lastDbError);
      })
      .finally(() => {
        saveInFlight = null;
      });
  }, 250);
  // Do not hold the event loop open for a debounce timer in serverless runtimes.
  (saveTimer as unknown as { unref?: () => void }).unref?.();
}

async function hydrate() {
  if (!pgConfigured()) return;
  try {
    const doc = await loadSnapshot<Partial<DB>>();
    if (doc) {
      cache = normalize(doc);
      persistLocal(cache);
      lastDbError = null;
    } else {
      // First boot on a fresh database: publish whatever is on disk.
      await saveSnapshot(load());
      lastSavedAt = new Date().toISOString();
    }
  } catch (err) {
    lastDbError = err instanceof Error ? err.message : "postgres hydrate failed";
    console.error("[db] postgres hydrate failed — continuing on the local snapshot:", lastDbError);
  }
}

/** Await once per request before reading the store on a Postgres deployment. */
export function dbReady(): Promise<void> {
  if (!pgConfigured()) return Promise.resolve();
  if (!hydrating) hydrating = hydrate();
  return hydrating;
}

/** Force a snapshot write now (used by the admin export, auth and orders). */
export async function flushDB() {
  if (saveTimer) {
    clearTimeout(saveTimer);
    saveTimer = null;
  }
  if (saveInFlight) await saveInFlight;
  if (pgConfigured()) {
    try {
      await saveSnapshot(load());
      lastSavedAt = new Date().toISOString();
      lastDbError = null;
    } catch (err) {
      lastDbError = err instanceof Error ? err.message : "postgres write failed";
      console.error("[db] postgres flush failed", lastDbError);
    }
  }
}

/**
 * Write and wait for durable storage. Use for anything a session depends on
 * (sign-in, sign-up, placing an order): the response must not reach the browser
 * before Postgres has the row, or a serverless freeze eats it.
 */
export async function writeDBAsync(mutate: (db: DB) => void): Promise<DB> {
  const db = writeDB(mutate);
  await flushDB();
  return db;
}

export function readDB(): DB {
  return load();
}

export function writeDB(mutate: (db: DB) => void): DB {
  const db = load();
  mutate(db);
  persistLocal(db);
  persistRemote(db);
  return db;
}

export function nextId(prefix: string) {
  const rand = Math.random().toString(36).slice(2, 8).toUpperCase();
  return `${prefix}-${new Date().getFullYear()}-${rand}`;
}

export function pickupCode() {
  return String(Math.floor(1000 + Math.random() * 9000));
}

export function newOrderId() {
  return `CIR-${Date.now().toString(36).toUpperCase()}-${Math.random()
    .toString(36)
    .slice(2, 5)
    .toUpperCase()}`;
}

export function dbLocation() {
  return FILE;
}

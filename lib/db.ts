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
import type { MailRecord, StoredOrder, StoredUser } from "./types";
import { loadSnapshot, pgConfigured, saveSnapshot } from "./pg";

export interface AdminSettings {
  openRuns: boolean;
  autoCancelUnpaid: boolean;
  paymentWindowMin: number;
  maxPerItem: number;
  supportEmail: string;
  announcement: string;
  opsPhone: string;
}

export const DEFAULT_SETTINGS: AdminSettings = {
  openRuns: true,
  autoCancelUnpaid: true,
  paymentWindowMin: 10,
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
  settings: { ...DEFAULT_SETTINGS },
  meta: { createdAt: new Date().toISOString(), version: 3 },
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

function normalize(parsed: Partial<DB> | null | undefined): DB {
  return {
    users: Array.isArray(parsed?.users) ? parsed!.users : [],
    orders: Array.isArray(parsed?.orders) ? parsed!.orders : [],
    mail: Array.isArray(parsed?.mail) ? parsed!.mail : [],
    sessions: Array.isArray(parsed?.sessions) ? parsed!.sessions : [],
    settings: { ...DEFAULT_SETTINGS, ...(parsed?.settings ?? {}) },
    meta: parsed?.meta ?? { createdAt: new Date().toISOString(), version: 3 },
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

/** Force a snapshot write now (used by the admin export and by tests). */
export async function flushDB() {
  if (saveTimer) {
    clearTimeout(saveTimer);
    saveTimer = null;
    await saveSnapshot(load());
  }
  if (saveInFlight) await saveInFlight;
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

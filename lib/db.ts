// A tiny durable JSON store. It is deliberately boring: one file, atomic writes,
// an in-process cache. That is enough for a prototype that has to keep users,
// orders and payments across restarts without a database server.
import fs from "node:fs";
import path from "node:path";
import type { MailRecord, StoredOrder, StoredUser } from "./types";

export interface DB {
  users: StoredUser[];
  orders: StoredOrder[];
  mail: MailRecord[];
  sessions: { token: string; userId: string; exp: number }[];
  meta: { createdAt: string; version: number };
}

// Vercel's filesystem is read-only outside /tmp, so the deployed demo writes
// there and falls back to an in-memory store if even that is unavailable.
// Local development keeps a real file in ./data (gitignored).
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
  meta: { createdAt: new Date().toISOString(), version: 2 },
};

let cache: DB | null = null;

function load(): DB {
  if (cache) return cache;
  try {
    const raw = fs.readFileSync(FILE, "utf8");
    const parsed = JSON.parse(raw) as DB;
    cache = {
      users: parsed.users ?? [],
      orders: parsed.orders ?? [],
      mail: parsed.mail ?? [],
      sessions: parsed.sessions ?? [],
      meta: parsed.meta ?? EMPTY.meta,
    };
  } catch {
    cache = structuredClone(EMPTY);
  }
  return cache!;
}

function persist(db: DB) {
  try {
    fs.mkdirSync(DIR, { recursive: true });
    const tmp = `${FILE}.${process.pid}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(db, null, 2));
    fs.renameSync(tmp, FILE);
  } catch (err) {
    console.error("db persist failed", err);
  }
}

export function readDB(): DB {
  return load();
}

export function writeDB(mutate: (db: DB) => void): DB {
  const db = load();
  mutate(db);
  persist(db);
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

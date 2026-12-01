// ─────────────────────────────────────────────────────────────────────────────
// Postgres adapter (server-only). Works with Neon, Supabase, Railway, RDS or a
// local Postgres: anything that hands you a DATABASE_URL.
//
// The app stores one JSONB snapshot row. That keeps the prototype's sync domain
// model while every user, order, payment, session and email lives in a real
// database that survives cold starts and redeploys.
// ─────────────────────────────────────────────────────────────────────────────
import { Pool, type PoolClient } from "pg";

const g = globalThis as unknown as { __scPool?: Pool; __scSchema?: Promise<void> };

export function pgConfigured() {
  return Boolean(process.env.DATABASE_URL);
}

export function getPool(): Pool {
  if (!g.__scPool) {
    const connectionString = process.env.DATABASE_URL!;
    const local = /localhost|127\.0\.0\.1/.test(connectionString);
    g.__scPool = new Pool({
      connectionString,
      max: Number(process.env.PG_POOL_MAX || 5),
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 10_000,
      ssl: local ? undefined : { rejectUnauthorized: false },
    });
    g.__scPool.on("error", (err) => console.error("[pg] idle client error", err.message));
  }
  return g.__scPool;
}

/** Create the snapshot table once per process (or once per serverless instance). */
export function ensureSchema() {
  if (!g.__scSchema) {
    g.__scSchema = (async () => {
      await getPool().query(`
        create table if not exists circles_state (
          id          text primary key,
          doc         jsonb not null,
          updated_at  timestamptz not null default now()
        )
      `);
    })().catch((err) => {
      g.__scSchema = undefined;
      throw err;
    });
  }
  return g.__scSchema;
}

export async function loadSnapshot<T>(): Promise<T | null> {
  await ensureSchema();
  const res = await getPool().query<{ doc: T }>(
    "select doc from circles_state where id = 'main'"
  );
  return res.rows[0]?.doc ?? null;
}

export async function saveSnapshot(doc: unknown): Promise<void> {
  await ensureSchema();
  await getPool().query(
    `insert into circles_state (id, doc, updated_at) values ('main', $1::jsonb, now())
     on conflict (id) do update set doc = excluded.doc, updated_at = now()`,
    [JSON.stringify(doc)]
  );
}

export async function withClient<T>(fn: (c: PoolClient) => Promise<T>): Promise<T> {
  const client = await getPool().connect();
  try {
    return await fn(client);
  } finally {
    client.release();
  }
}

/** Health probe for the admin panel: is the database reachable right now? */
export async function pgHealth(): Promise<{ ok: boolean; latencyMs: number; error?: string }> {
  const started = Date.now();
  try {
    await getPool().query("select 1");
    return { ok: true, latencyMs: Date.now() - started };
  } catch (err) {
    return { ok: false, latencyMs: Date.now() - started, error: err instanceof Error ? err.message : "unknown" };
  }
}

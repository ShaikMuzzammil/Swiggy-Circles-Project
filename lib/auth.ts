import { createHmac, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

// ─── Sessions ────────────────────────────────────────────────────────────────
// Students sign up / log in with email + password (scrypt-hashed, stored in the
// DB — Supabase or the demo JSON store). Sessions are HMAC-signed cookies, so
// no third-party auth dependency is needed. The admin console uses a separate
// cookie gated by ADMIN_PASSWORD from the environment.

const SESSION_COOKIE = "sc_session";
const ADMIN_COOKIE = "sc_admin";
const SECRET = process.env.SESSION_SECRET || "circles-dev-secret-change-me";

export function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, 64).toString("hex");
  return { salt, hash };
}

export function verifyPassword(password: string, salt: string, hash: string) {
  try {
    const candidate = scryptSync(password, salt, 64);
    const expected = Buffer.from(hash, "hex");
    return candidate.length === expected.length && timingSafeEqual(candidate, expected);
  } catch {
    return false;
  }
}

function sign(value: string) {
  return createHmac("sha256", SECRET).update(value).digest("base64url");
}

function makeToken(value: string) {
  return `${value}.${sign(value)}`;
}

function readToken(token: string | undefined): string | null {
  if (!token) return null;
  const idx = token.lastIndexOf(".");
  if (idx <= 0) return null;
  const value = token.slice(0, idx);
  const mac = token.slice(idx + 1);
  const expected = sign(value);
  if (mac.length !== expected.length) return null;
  try {
    if (!timingSafeEqual(Buffer.from(mac), Buffer.from(expected))) return null;
  } catch {
    return null;
  }
  return value;
}

// ─── Student sessions ────────────────────────────────────────────────────────

export async function createSession(userId: string) {
  const jar = await cookies();
  jar.set(SESSION_COOKIE, makeToken(userId), {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
}

export async function currentUserId(): Promise<string | null> {
  const jar = await cookies();
  return readToken(jar.get(SESSION_COOKIE)?.value);
}

export async function destroySession() {
  const jar = await cookies();
  jar.delete(SESSION_COOKIE);
}

// ─── Admin sessions ──────────────────────────────────────────────────────────

export const DEFAULT_ADMIN_PASSWORD = "circles-admin";

export function adminPassword() {
  return process.env.ADMIN_PASSWORD || DEFAULT_ADMIN_PASSWORD;
}

export async function createAdminSession() {
  const jar = await cookies();
  jar.set(ADMIN_COOKIE, makeToken("admin"), {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 12,
  });
}

export async function isAdmin(): Promise<boolean> {
  const jar = await cookies();
  return readToken(jar.get(ADMIN_COOKIE)?.value) === "admin";
}

export async function destroyAdminSession() {
  const jar = await cookies();
  jar.delete(ADMIN_COOKIE);
}

export function newId(prefix: string) {
  return `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
}

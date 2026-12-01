// ─────────────────────────────────────────────────────────────────────────────
// Admin gate.
//
// Access is a password held in ADMIN_PASSWORD (never in the bundle). The session
// is a signed, expiring cookie — no database row needed, so it works with or
// without Postgres. The password is compared in constant time.
//
// Local default: ADMIN_PASSWORD is "circles2026". Set your own in production.
// ─────────────────────────────────────────────────────────────────────────────
import crypto from "node:crypto";
import { cookies } from "next/headers";

const COOKIE = "sc_admin";
const HOURS = 8;

const FALLBACK_PASSWORD = "circles2026";

function password() {
  return process.env.ADMIN_PASSWORD || FALLBACK_PASSWORD;
}

function secret() {
  return process.env.ADMIN_SESSION_SECRET || process.env.ADMIN_PASSWORD || "circles-dev-secret";
}

function sign(payload: string) {
  return crypto.createHmac("sha256", secret()).update(payload).digest("base64url");
}

export function adminPasswordIsDefault() {
  return !process.env.ADMIN_PASSWORD;
}

export function checkPassword(input: string) {
  const a = Buffer.from(String(input ?? ""));
  const b = Buffer.from(password());
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function makeAdminToken(now = Date.now()) {
  const exp = now + HOURS * 60 * 60 * 1000;
  const payload = `admin.${exp}`;
  return `${payload}.${sign(payload)}`;
}

export function verifyAdminToken(token: string | undefined, now = Date.now()) {
  if (!token) return false;
  const parts = token.split(".");
  if (parts.length !== 3) return false;
  const [role, exp, sig] = parts;
  if (role !== "admin") return false;
  if (!Number(exp) || Number(exp) < now) return false;
  const expected = sign(`${role}.${exp}`);
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export async function isAdmin() {
  const jar = await cookies();
  return verifyAdminToken(jar.get(COOKIE)?.value);
}

export async function setAdminCookie() {
  const jar = await cookies();
  jar.set(COOKIE, makeAdminToken(), {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: process.env.NODE_ENV === "production",
    maxAge: HOURS * 60 * 60,
  });
}

export async function clearAdminCookie() {
  const jar = await cookies();
  jar.delete(COOKIE);
}

export const ADMIN_COOKIE = COOKIE;

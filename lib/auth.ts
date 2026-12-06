import crypto from "node:crypto";
import { cookies, headers } from "next/headers";
import { audit, readDB, writeDB, writeDBAsync } from "./db";
import type { StoredUser } from "./types";

const COOKIE = "sc_session";
const WEEK = 30 * 24 * 60 * 60 * 1000;

/**
 * A `Secure` cookie is silently dropped by the browser over plain HTTP, which
 * is exactly how a "signed in, then logged out" bug looks. Decide from the
 * actual request scheme instead of NODE_ENV.
 */
export async function cookieSecure() {
  try {
    const h = await headers();
    const proto = (h.get("x-forwarded-proto") ?? "").split(",")[0].trim();
    if (proto) return proto === "https";
    const origin = h.get("origin") ?? "";
    if (origin) return origin.startsWith("https://");
  } catch {
    /* outside a request */
  }
  return (process.env.APP_URL ?? "").startsWith("https://");
}

export function hashPassword(password: string, salt: string) {
  return crypto.scryptSync(password, salt, 32).toString("hex");
}

function publicUser(u: StoredUser) {
  return {
    id: u.id,
    name: u.name,
    email: u.email,
    phone: u.phone,
    room: u.room,
    streakDays: u.streakDays,
    totalSaved: u.totalSaved,
    ordersCount: u.ordersCount,
    createdAt: u.createdAt,
  };
}

export type SessionUser = ReturnType<typeof publicUser>;

export function ensureDemoUser() {
  const db = readDB();
  if (db.users.some((u) => u.email === "arjun@campus.edu")) return;
  const salt = crypto.randomBytes(8).toString("hex");
  writeDB((d) => {
    d.users.push({
      id: "u_demo_arjun",
      name: "Arjun R.",
      email: "arjun@campus.edu",
      phone: "98765 43210",
      room: "C-312",
      salt,
      hash: hashPassword("circles123", salt),
      createdAt: new Date().toISOString(),
      streakDays: 6,
      totalSaved: 0,
      ordersCount: 0,
    });
  });
}

export async function signup(input: {
  name: string;
  email: string;
  phone: string;
  password: string;
}): Promise<{ user: SessionUser } | { error: string }> {
  const name = input.name.trim();
  const email = input.email.trim().toLowerCase();
  const phone = input.phone.trim();
  if (name.length < 2) return { error: "Please enter your name." };
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return { error: "That email does not look right." };
  if (input.password.length < 6) return { error: "Password needs at least 6 characters." };

  const db = readDB();
  if (db.users.some((u) => u.email === email)) return { error: "That email is already registered." };

  const salt = crypto.randomBytes(8).toString("hex");
  const user: StoredUser = {
    id: `u_${crypto.randomBytes(4).toString("hex")}`,
    name,
    email,
    phone: phone || "—",
    room: `C-${310 + Math.floor(Math.random() * 30)}`,
    salt,
    hash: hashPassword(input.password, salt),
    createdAt: new Date().toISOString(),
    streakDays: 0,
    totalSaved: 0,
    ordersCount: 0,
  };
  await writeDBAsync((d) => {
    d.users.push(user);
  });
  return { user: publicUser(user) };
}

export function authenticate(emailRaw: string, password: string): { user: SessionUser } | { error: string } {
  const email = emailRaw.trim().toLowerCase();
  const db = readDB();
  const user = db.users.find((u) => u.email === email);
  if (!user) return { error: "No account with that email. Create one in a second." };
  if (hashPassword(password, user.salt) !== user.hash) return { error: "Wrong password." };
  return { user: publicUser(user) };
}

/**
 * Creates the session row and waits until it is durable. If this resolves, the
 * cookie the caller is about to set will actually authenticate on the next
 * request — including after a redeploy on a serverless host.
 */
export async function createSession(userId: string) {
  const token = crypto.randomBytes(24).toString("hex");
  const exp = Date.now() + WEEK;
  await writeDBAsync((d) => {
    // Keep other devices signed in. Only expired sessions are pruned; a hard cap
    // stops a runaway client from filling the store.
    d.sessions = d.sessions.filter((s) => s.exp > Date.now());
    d.sessions.push({ token, userId, exp });
    if (d.sessions.length > 500) d.sessions = d.sessions.slice(-500);
  });
  return { token, exp };
}

export async function setSessionCookie(token: string, exp: number) {
  const jar = await cookies();
  jar.set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: await cookieSecure(),
    expires: new Date(exp),
  });
}

export async function clearSessionCookie() {
  const jar = await cookies();
  jar.delete(COOKIE);
}

export async function getSessionUser(): Promise<SessionUser | null> {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (!token) return null;
  const db = readDB();
  const session = db.sessions.find((s) => s.token === token && s.exp > Date.now());
  if (!session) return null;
  const user = db.users.find((u) => u.id === session.userId);
  return user ? publicUser(user) : null;
}

export async function logoutToken(token: string | undefined) {
  if (!token) return;
  await writeDBAsync((d) => {
    d.sessions = d.sessions.filter((s) => s.token !== token);
  });
}

export async function currentToken() {
  const jar = await cookies();
  return jar.get(COOKIE)?.value;
}

export { publicUser };

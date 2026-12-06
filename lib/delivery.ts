import crypto from "node:crypto";
import { cookies } from "next/headers";
import { cookieSecure } from "./auth";
import { dbReady, readDB, writeDBAsync } from "./db";
import type { DeliveryPartner } from "./types";

// ─────────────────────────────────────────────────────────────────────────────
// Delivery partner sessions.
//
// Partners sign in with their phone and a 6-digit PIN. The session is a random
// token stored in the database (not a stateless cookie), so ops can revoke a
// lost phone from the admin console. The cookie is httpOnly and same-site.
// ─────────────────────────────────────────────────────────────────────────────

const COOKIE = "sc_partner";
const WEEK = 30 * 24 * 60 * 60 * 1000;

export function hashPin(pin: string, salt: string) {
  return crypto.scryptSync(pin, salt, 32).toString("hex");
}

export function partnerPin() {
  return (process.env.DELIVERY_PIN ?? "").trim() || "rider123";
}

export function publicPartner(p: DeliveryPartner) {
  return {
    id: p.id,
    name: p.name,
    phone: p.phone,
    vehicle: p.vehicle,
    zone: p.zone,
    rating: p.rating,
    deliveries: p.deliveries,
    earnings: p.earnings,
    status: p.status,
    lat: p.lat,
    lng: p.lng,
  };
}

export type SessionPartner = ReturnType<typeof publicPartner>;

const SEED_PARTNERS: Omit<DeliveryPartner, "salt" | "hash" | "createdAt">[] = [
  {
    id: "dp_karthik",
    name: "Karthik S.",
    phone: "9000041122",
    vehicle: "EV scooter · TN 09 EK 4412",
    zone: "Chromepet · Gate 2",
    rating: 4.9,
    deliveries: 812,
    earnings: 62400,
    status: "available",
    lat: 12.9516,
    lng: 80.1462,
  },
  {
    id: "dp_divya",
    name: "Divya M.",
    phone: "9000041123",
    vehicle: "EV scooter · TN 09 EQ 8891",
    zone: "Velachery · Block C",
    rating: 4.8,
    deliveries: 604,
    earnings: 48150,
    status: "available",
    lat: 12.9791,
    lng: 80.221,
  },
  {
    id: "dp_suresh",
    name: "Suresh K.",
    phone: "9000041124",
    vehicle: "Cargo bike · TN 09 CB 2201",
    zone: "Mylapore · Library",
    rating: 4.7,
    deliveries: 1044,
    earnings: 71200,
    status: "offline",
    lat: 13.0339,
    lng: 80.2699,
  },
];

/** Seeds the demo fleet once. Safe to call on every request. */
export async function ensurePartners() {
  const db = readDB();
  if (db.partners.length > 0) return;
  const pin = partnerPin();
  await writeDBAsync((d) => {
    for (const p of SEED_PARTNERS) {
      if (d.partners.some((x) => x.id === p.id)) continue;
      const salt = crypto.randomBytes(8).toString("hex");
      d.partners.push({
        ...p,
        salt,
        hash: hashPin(pin, salt),
        createdAt: new Date().toISOString(),
      });
    }
  });
}

export async function verifyPartner(phoneRaw: string, pin: string) {
  await ensurePartners();
  const phone = phoneRaw.replace(/\D/g, "").slice(-10);
  const db = readDB();
  const partner = db.partners.find((p) => p.phone.replace(/\D/g, "").slice(-10) === phone);
  if (!partner) return { error: "No partner account with that phone." as const };
  if (hashPin(pin.trim(), partner.salt) !== partner.hash) return { error: "Wrong PIN." as const };
  return { partner };
}

export async function createPartnerSession(partnerId: string) {
  const token = crypto.randomBytes(24).toString("hex");
  const exp = Date.now() + WEEK;
  await writeDBAsync((d) => {
    d.partnerSessions = d.partnerSessions.filter((s) => s.exp > Date.now());
    d.partnerSessions.push({ token, partnerId, exp });
  });
  return { token, exp };
}

export async function setPartnerCookie(token: string, exp: number) {
  const jar = await cookies();
  jar.set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: await cookieSecure(),
    expires: new Date(exp),
  });
}

export async function clearPartnerCookie() {
  const jar = await cookies();
  jar.delete(COOKIE);
}

export async function getSessionPartner() {
  await dbReady();
  await ensurePartners();
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (!token) return null;
  const db = readDB();
  const session = db.partnerSessions.find((s) => s.token === token && s.exp > Date.now());
  if (!session) return null;
  const partner = db.partners.find((p) => p.id === session.partnerId);
  return partner ? publicPartner(partner) : null;
}

export async function logoutPartner() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (!token) return;
  await writeDBAsync((d) => {
    d.partnerSessions = d.partnerSessions.filter((s) => s.token !== token);
  });
}

import type { MailRecord, StoredOrder } from "./types";
import { inr, timeHM, dateDM } from "./fmt";

// ─── Transactional email ─────────────────────────────────────────────────────
// Real email through Resend when RESEND_API_KEY is set; otherwise the exact same
// HTML is recorded with simulated=true. Either way every message lands in the
// outbox (Supabase `sc_outbox` / demo JSON) so the admin console and the user's
// in-app mailbox always show what was "sent".

const SITE = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

export type MailKind = "confirmation" | "dispatch" | "ready" | "out_for_delivery" | "receipt" | "test";

interface SendResult {
  ok: boolean;
  simulated: boolean;
  providerId?: string;
  error?: string;
}

async function deliver(to: string, subject: string, html: string): Promise<SendResult> {
  const key = process.env.RESEND_API_KEY;
  const from = process.env.RESEND_FROM || "Swiggy Circles <onboarding@resend.dev>";
  if (!key) return { ok: true, simulated: true };
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from, to: [to], subject, html }),
    });
    if (!res.ok) {
      const body = await res.text();
      return { ok: false, simulated: false, error: `Resend ${res.status}: ${body.slice(0, 200)}` };
    }
    const data = (await res.json()) as { id?: string };
    return { ok: true, simulated: false, providerId: data.id };
  } catch (err) {
    return { ok: false, simulated: false, error: String(err).slice(0, 200) };
  }
}

// ─── Layout ──────────────────────────────────────────────────────────────────

function layout(opts: { title: string; preheader: string; body: string; order?: StoredOrder }) {
  return `<!doctype html><html><body style="margin:0;padding:0;background:#0e0e10;font-family:'Segoe UI',Roboto,Helvetica,Arial,sans-serif;">
  <div style="display:none;max-height:0;overflow:hidden;">${opts.preheader}</div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#0e0e10;padding:24px 12px;">
  <tr><td align="center">
    <table role="presentation" width="560" cellpadding="0" cellspacing="0" style="max-width:560px;width:100%;background:#17171a;border:1px solid #2a2a2e;border-radius:16px;overflow:hidden;">
      <tr><td style="background:linear-gradient(135deg,#FC8019 0%,#f0620a 60%,#c94d00 100%);padding:26px 28px;">
        <div style="color:#fff;font-size:13px;letter-spacing:2.5px;text-transform:uppercase;opacity:.9;">Swiggy Circles</div>
        <div style="color:#fff;font-size:22px;font-weight:700;margin-top:6px;">${opts.title}</div>
        ${opts.order ? `<div style="color:#fff;opacity:.85;font-size:13px;margin-top:4px;">Order ${opts.order.id} · ${dateDM(opts.order.createdAt)}</div>` : ""}
      </td></tr>
      <tr><td style="padding:26px 28px;color:#e7e7ea;font-size:14px;line-height:1.65;">${opts.body}</td></tr>
      <tr><td style="padding:18px 28px 26px;">
        <a href="${SITE}/orders/${opts.order?.id ?? ""}" style="display:inline-block;background:#FC8019;color:#fff;text-decoration:none;font-weight:600;padding:12px 22px;border-radius:10px;font-size:14px;">Track your order live →</a>
      </td></tr>
      <tr><td style="padding:16px 28px;border-top:1px solid #2a2a2e;color:#8a8a92;font-size:12px;line-height:1.6;">
        You are receiving this because you ordered with your campus circle.<br/>
        Swiggy Circles · Food for Thought 2.0 prototype — no real money or food moves in this demo.
      </td></tr>
    </table>
  </td></tr></table></body></html>`;
}

function rowsTable(lines: { name: string; qty: number; price: number; memberName: string }[]) {
  const rows = lines
    .map(
      (l) => `<tr>
        <td style="padding:7px 0;color:#e7e7ea;">${l.qty} × ${l.name}</td>
        <td style="padding:7px 0;color:#9a9aa2;font-size:12px;">${l.memberName}</td>
        <td style="padding:7px 0;color:#e7e7ea;text-align:right;">${inr(l.price * l.qty)}</td>
      </tr>`
    )
    .join("");
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="font-size:13px;border-top:1px solid #2a2a2e;margin-top:10px;">${rows}</table>`;
}

function pill(text: string, color = "#FC8019") {
  return `<span style="display:inline-block;background:${color}1a;color:${color};border:1px solid ${color}55;border-radius:999px;padding:4px 12px;font-size:12px;font-weight:600;">${text}</span>`;
}

// ─── Templates ───────────────────────────────────────────────────────────────

export function confirmationEmail(o: StoredOrder) {
  const subject = `Order confirmed — ${o.id} · ${o.windowLabel}, arriving ${timeHM(o.arriveISO)}`;
  const html = layout({
    title: "Your batch order is confirmed 🔒",
    preheader: `Locked into the ${o.windowLabel} · fees frozen at the group rate · pickup code ${o.pickupCode}`,
    order: o,
    body: `
      <p>Hi ${o.userName.split(" ")[0]}, your circle's order is locked into the <b>${o.windowLabel}</b> for <b>${o.hubName}</b>.</p>
      <p style="margin:16px 0 6px;">${pill(o.windowLabel)} ${pill(o.mode === "hub" ? `Hub pickup · ${inr(o.hubId.includes("svpes") ? 19 : o.hubId.includes("vandalur") ? 15 : 9)}` : "Doorstep delivery", "#2C7BE5")}</p>
      <p style="margin:14px 0 4px;color:#9a9aa2;font-size:12px;text-transform:uppercase;letter-spacing:1.5px;">The batch</p>
      ${rowsTable(o.lines)}
      <table role="presentation" width="100%" style="font-size:13px;margin-top:14px;border-top:1px solid #2a2a2e;padding-top:10px;">
        <tr><td style="color:#9a9aa2;">Items</td><td style="text-align:right;">${inr(o.itemTotal)}</td></tr>
        <tr><td style="color:#9a9aa2;">Delivery (group rate, ${o.headcount} members)</td><td style="text-align:right;">${inr(o.deliveryFee)}</td></tr>
        <tr><td style="color:#9a9aa2;">Platform + GST</td><td style="text-align:right;">${inr(o.platformFee + o.gst)}</td></tr>
        ${o.discount ? `<tr><td style="color:#0E9F6E;">Coupon</td><td style="text-align:right;color:#0E9F6E;">−${inr(o.discount)}</td></tr>` : ""}
        <tr><td style="font-weight:700;padding-top:8px;">Total</td><td style="text-align:right;font-weight:700;padding-top:8px;">${inr(o.total)}</td></tr>
        <tr><td style="color:#0E9F6E;">You all saved vs solo orders</td><td style="text-align:right;color:#0E9F6E;font-weight:700;">${inr(o.saved)}</td></tr>
      </table>
      <div style="margin-top:18px;background:#FC80190f;border:1px dashed #FC801966;border-radius:12px;padding:14px 16px;">
        <div style="color:#9a9aa2;font-size:12px;">Pickup / handover code</div>
        <div style="color:#FC8019;font-size:30px;font-weight:800;letter-spacing:6px;">${o.pickupCode}</div>
        <div style="color:#8a8a92;font-size:12px;">${o.mode === "hub" ? `Show this at ${o.dropPointName}` : `Give this to the runner at your door`}</div>
      </div>
      <p style="margin-top:16px;color:#9a9aa2;">Cut-off was ${timeHM(o.cutoffISO)} · van dispatches at ${timeHM(new Date(Date.parse(o.cutoffISO) + 11 * 60_000).toISOString())} · arrival ${timeHM(o.arriveISO)}.</p>`,
  });
  return { subject, html };
}

export function dispatchEmail(o: StoredOrder) {
  const subject = `Van dispatched 🚐 — ${o.id} arriving ${timeHM(o.arriveISO)}`;
  const html = layout({
    title: "The batch van is on the road",
    preheader: `${o.route.distanceKm} km route to ${o.hubName} · live tracking available`,
    order: o,
    body: `
      <p>Your batch left the city cluster. ${o.rider.name} is driving the <b>${o.route.distanceKm} km</b> route to <b>${o.hubName}</b> — ETA <b>${timeHM(o.arriveISO)}</b>.</p>
      <table role="presentation" width="100%" style="margin-top:12px;font-size:13px;background:#101013;border:1px solid #2a2a2e;border-radius:12px;">
        <tr><td style="padding:14px 16px;">
          <div style="color:#9a9aa2;font-size:12px;text-transform:uppercase;letter-spacing:1.5px;margin-bottom:6px;">Route information</div>
          <div style="color:#e7e7ea;">${o.route.distanceKm} km · ~${o.route.durationMin} min drive · stops at ${o.restaurantIds.length} kitchen${o.restaurantIds.length > 1 ? "s" : ""}</div>
          <div style="color:#9a9aa2;margin-top:6px;">Driver: ${o.rider.name} · ⭐ ${o.rider.rating} · ${o.rider.vehicle}</div>
        </td></tr>
      </table>
      <p style="margin-top:14px;">${o.mode === "hub" ? `On arrival, collect with code <b style="color:#FC8019;letter-spacing:3px;">${o.pickupCode}</b> at ${o.dropPointName}.` : `A campus runner will hand it over at <b>${o.dropPointName}</b> — keep code <b style="color:#FC8019;letter-spacing:3px;">${o.pickupCode}</b> ready.`}</p>`,
  });
  return { subject, html };
}

export function readyEmail(o: StoredOrder) {
  const subject = `Ready at the hub 📍 — pickup code ${o.pickupCode}`;
  const html = layout({
    title: "Hot and waiting at your hub",
    preheader: `Van arrived at ${o.hubName} · food temp optimal · code ${o.pickupCode}`,
    order: o,
    body: `
      <p>The van reached <b>${o.hubName}</b>. Your order is packed in the heated case at <b>${o.dropPointName}</b> — food temp <b>65°C, optimal</b>.</p>
      <div style="margin:14px 0;background:#FC80190f;border:1px dashed #FC801966;border-radius:12px;padding:16px;text-align:center;">
        <div style="color:#9a9aa2;font-size:12px;">Show this code</div>
        <div style="color:#FC8019;font-size:36px;font-weight:800;letter-spacing:8px;">${o.pickupCode}</div>
      </div>
      <p style="color:#9a9aa2;">Pickup window: ${timeHM(o.arriveISO)} – ${timeHM(new Date(Date.parse(o.arriveISO) + 30 * 60_000).toISOString())}. After that the counter keeps it warm for one more hour.</p>`,
  });
  return { subject, html };
}

export function outForDeliveryEmail(o: StoredOrder) {
  const runner = o.runner ?? o.rider;
  const subject = `Out for delivery 🛵 — ${o.runner?.name ?? "Campus runner"} is bringing it`;
  const html = layout({
    title: "Your campus runner picked it up",
    preheader: `Arriving at ${o.dropPointName} in a few minutes`,
    order: o,
    body: `
      <p><b>${runner.name}</b> (⭐ ${runner.rating}) picked up the batch at the hub and is riding to <b>${o.dropPointName}</b>.</p>
      <p style="color:#9a9aa2;">Runner: ${runner.vehicle} · ${runner.phone}<br/>Keep code <b style="color:#FC8019;letter-spacing:3px;">${o.pickupCode}</b> ready at your door.</p>`,
  });
  return { subject, html };
}

export function receiptEmail(o: StoredOrder) {
  const payRows = o.payments
    .map(
      (p) => `<tr>
        <td style="padding:6px 0;color:#e7e7ea;">${p.name}</td>
        <td style="padding:6px 0;color:#9a9aa2;font-size:12px;">${p.vpa}</td>
        <td style="padding:6px 0;text-align:right;">${inr(p.amount)}</td>
        <td style="padding:6px 0;text-align:right;color:${p.status === "paid" ? "#0E9F6E" : "#c9850b"};font-weight:600;">${p.status === "paid" ? "PAID" : "PENDING"}</td>
      </tr>`
    )
    .join("");
  const subject = `Delivered ✅ — receipt for ${o.id}`;
  const html = layout({
    title: "Delivered — here is your receipt",
    preheader: `You saved ${inr(o.saved)} vs solo ordering this batch`,
    order: o,
    body: `
      <p>Order <b>${o.id}</b> was handed over at ${o.dropPointName}. Payment summary:</p>
      <table role="presentation" width="100%" style="font-size:13px;margin-top:8px;border-top:1px solid #2a2a2e;padding-top:8px;">
        <tr><td style="color:#9a9aa2;font-size:12px;">MEMBER</td><td></td><td style="color:#9a9aa2;font-size:12px;text-align:right;">SHARE</td><td></td></tr>
        ${payRows}
      </table>
      <table role="presentation" width="100%" style="font-size:13px;margin-top:12px;border-top:1px solid #2a2a2e;padding-top:10px;">
        <tr><td style="font-weight:700;">Total paid</td><td style="text-align:right;font-weight:700;">${inr(o.total)}</td></tr>
        <tr><td style="color:#0E9F6E;">Circle saved vs ${o.headcount} solo orders</td><td style="text-align:right;color:#0E9F6E;font-weight:700;">${inr(o.saved)}</td></tr>
      </table>
      <p style="margin-top:14px;color:#9a9aa2;">Streak intact — your circle has ordered together ${o.headcount >= 3 ? "again" : "today"}. See you at the next batch.</p>`,
  });
  return { subject, html };
}

export function testEmail(to: string) {
  const subject = "Swiggy Circles — email pipeline works ✅";
  const html = layout({
    title: "This is a real email",
    preheader: "Sent via Resend from the admin console",
    body: `<p>If you can read this in your inbox, the Resend integration is live.</p><p style="color:#9a9aa2;">Sent from the admin console → Outbox → "Send test email".</p>`,
  });
  return { subject, html, to };
}

// ─── Send + record ───────────────────────────────────────────────────────────

export async function sendMail(record: {
  to: string;
  toName: string;
  kind: MailKind;
  orderId?: string;
  subject: string;
  html: string;
}): Promise<MailRecord> {
  const result = await deliver(record.to, record.subject, record.html);
  return {
    id: `mail_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`,
    to: record.to,
    toName: record.toName,
    subject: record.subject,
    kind: record.kind,
    html: record.html,
    simulated: result.simulated,
    ok: result.ok,
    error: result.error,
    providerId: result.providerId,
    createdAt: new Date().toISOString(),
    orderId: record.orderId,
  };
}

export function mailSummary(m: MailRecord) {
  return m.simulated ? "simulated (no RESEND_API_KEY)" : m.ok ? `sent via Resend (${m.providerId ?? "ok"})` : `failed: ${m.error}`;
}

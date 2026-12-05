// ─────────────────────────────────────────────────────────────────────────────
// Transactional email (server-only)
// Provider: Resend REST API (https://resend.com). No SDK dependency: one fetch.
// Degrades to a *simulated* send with a fully rendered preview when no key is
// set, so the demo never blocks on credentials.
// ─────────────────────────────────────────────────────────────────────────────

export type EmailKind =
  | "receipt"
  | "invite"
  | "pickup"
  | "nudge"
  | "ops"
  | "welcome"
  | "paid";

export interface SendResult {
  ok: boolean;
  simulated: boolean;
  id?: string;
  error?: string;
  to: string;
  subject: string;
}

const API = "https://api.resend.com/emails";
const FROM = process.env.EMAIL_FROM || "Swiggy Circles <onboarding@resend.dev>";
const KEY = process.env.RESEND_API_KEY || "";

export function emailConfigured() {
  return Boolean(KEY);
}

export function emailProviderInfo() {
  return {
    provider: "resend" as const,
    configured: Boolean(KEY),
    from: FROM,
    replyTo: process.env.EMAIL_REPLY_TO || null,
    mode: KEY ? "live" : "simulated",
  };
}

const BRAND = {
  orange: "#FC8019",
  ink: "#16120F",
  soft: "#6B5D53",
  paper: "#FAF5EF",
  line: "#EADFD3",
  green: "#0E7C5A",
};

function shell(title: string, preheader: string, body: string) {
  return `<!doctype html><html><body style="margin:0;background:${BRAND.paper};font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:${BRAND.ink}">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0">${preheader}</div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${BRAND.paper};padding:28px 12px">
    <tr><td align="center">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#fff;border:1px solid ${BRAND.line};border-radius:20px;overflow:hidden">
        <tr><td style="padding:22px 26px;border-bottom:1px solid ${BRAND.line}">
          <span style="display:inline-block;width:26px;height:26px;border-radius:50%;background:${BRAND.orange};vertical-align:middle"></span>
          <span style="font-size:15px;font-weight:700;letter-spacing:-0.2px;margin-left:8px;vertical-align:middle">Swiggy <span style="color:${BRAND.orange}">Circles</span></span>
          <span style="float:right;font-size:11px;color:${BRAND.soft};padding-top:6px;letter-spacing:0.08em;text-transform:uppercase">Campus batch run</span>
        </td></tr>
        <tr><td style="padding:26px">
          <h1 style="margin:0 0 6px;font-size:24px;line-height:1.25;letter-spacing:-0.4px">${title}</h1>
          ${body}
        </td></tr>
        <tr><td style="padding:18px 26px;background:${BRAND.paper};border-top:1px solid ${BRAND.line};font-size:11px;line-height:1.6;color:${BRAND.soft}">
          You are getting this because you placed a campus run order. This is a student prototype for Swiggy Food for Thought 2.0 — not a Swiggy production system, and no real payment has been taken.
        </td></tr>
      </table>
      <div style="max-width:560px;margin:14px auto 0;font-size:11px;color:#A0907F;text-align:center">Swiggy Circles · prototype build · Chennai</div>
    </td></tr>
  </table></body></html>`;
}

function money(n: number) {
  return "₹" + Math.round(n).toLocaleString("en-IN");
}

const templates: Record<EmailKind, (p: any) => { subject: string; html: string }> = {
  receipt: (p) => ({
    subject: `Campus run locked · ${p.orderId} · handover OTP ${p.otp ?? p.code}`,
    html: shell(
      "Your campus run is locked",
      `Paid ${money(p.total)}. Arriving at ${p.dropPoint} by ${p.arriveAt}. Handover OTP ${p.otp ?? p.code}.`,
      `<p style="margin:0 0 18px;font-size:14px;line-height:1.6;color:${BRAND.soft}">
        ${p.itemCount} dishes, one kitchen run, one direct payment. Your window is
        <b>${p.window ?? p.arriveAt}</b>. Nothing is owed by anyone else.
      </p>
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border:1px solid ${BRAND.line};border-radius:14px">
        <tr><td style="padding:16px 18px">
          <div style="font-size:11px;letter-spacing:0.1em;text-transform:uppercase;color:${BRAND.soft}">Handover OTP</div>
          <div style="font-size:34px;font-weight:800;letter-spacing:8px;margin:4px 0 12px;color:${BRAND.orange}">${p.otp ?? p.code}</div>
          <div style="font-size:13px;line-height:1.9">
            <div><b>${p.orderId}</b> · ${p.mode === "hub" ? "Counter pickup" : "Doorstep"}</div>
            <div>Drop point: ${p.dropPoint}</div>
            <div>Arriving: <b>${p.arriveAt}</b> · ${p.slot ?? "Fastest run"}</div>
            <div>Route: ${p.route ?? "one kitchen pass"}</div>
            <div>Paid: <b>${money(p.total)}</b> ${p.lateFee ? `(includes ${money(p.lateFee)} late-window fee)` : ""}</div>
            <div>Saved vs ordering alone: <b style="color:${BRAND.green}">${money(p.saved)}</b></div>
          </div>
        </td></tr>
      </table>
      ${Array.isArray(p.items) && p.items.length ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:14px;font-size:12.5px">${p.items.map((i: any) => `<tr><td style="padding:6px 0;border-top:1px solid ${BRAND.line}">${i.qty} × ${i.name}</td><td align="right" style="padding:6px 0;border-top:1px solid ${BRAND.line};white-space:nowrap">${money(i.price * i.qty)}</td></tr>`).join("")}</table>` : ""}
      <p style="margin:18px 0 0;font-size:13px;color:${BRAND.soft}">Read the OTP to your rider at handover. It is the only way the drop can be closed.</p>`
    ),
  }),
  invite: (p) => ({
    subject: `${p.inviter} added you to "${p.circleName}" on Swiggy Circles`,
    html: shell(
      "You're in the circle",
      `${p.circleName} is ordering at ${p.cutoff}. Join with code ${p.joinCode}.`,
      `<p style="margin:0 0 16px;font-size:14px;line-height:1.6;color:${BRAND.soft}">
        ${p.inviter} is ordering for ${p.circleName}. Add your dishes before <b>${p.cutoff}</b> and the whole circle pays one delivery fee instead of ${p.headcount}.
      </p>
      <div style="border:1px dashed ${BRAND.orange};border-radius:14px;padding:18px;text-align:center">
        <div style="font-size:11px;letter-spacing:0.1em;text-transform:uppercase;color:${BRAND.soft}">Join code</div>
        <div style="font-size:28px;font-weight:800;letter-spacing:4px;color:${BRAND.ink};margin-top:6px">${p.joinCode}</div>
      </div>
      <p style="margin:18px 0 0;font-size:13px;color:${BRAND.soft}">Right now the circle is ${p.gap} dishes away from the lowest delivery fee.</p>`
    ),
  }),
  pickup: (p) => ({
    subject: `Handover complete at ${p.dropPoint}`,
    html: shell(
      "Your run is complete",
      `Delivered at ${p.dropPoint}. OTP verified by the rider.`,
      `<div style="font-size:15px;line-height:1.7">
        <div>Drop point: <b>${p.dropPoint}</b></div>
        <div>Handover: <b style="color:${BRAND.green}">OTP verified</b></div>
        <div>Order: <b>${p.orderId ?? p.code}</b></div>
      </div>
      <p style="margin:16px 0 0;font-size:13px;color:${BRAND.soft}">Rate the run from your tracker. Your receipt stays in the app.</p>`
    ),
  }),
  nudge: (p) => ({
    subject: `Your campus run ${p.orderId} is moving`,
    html: shell(
      "Your run is on the way",
      `${p.orderId} is in the kitchen queue.`, 
      `<p style="margin:0 0 14px;font-size:14px;line-height:1.6;color:${BRAND.soft}">
        Your order is paid and batched. Follow the rider on the live map; the handover OTP is in your tracker.
      </p>
      <p style="margin:14px 0 0;font-size:13px;color:${BRAND.soft}">Nothing is pending on your side.</p>`
    ),
  }),
  ops: (p) => ({
    subject: `[Circles ops] ${p.title}`,
    html: shell(
      p.title,
      p.title,
      `<p style="margin:0;font-size:14px;line-height:1.7;color:${BRAND.soft}">${p.detail}</p>
       <p style="margin:14px 0 0;font-size:13px"><b>${p.dropPoint}</b> · ${p.orders} orders · ${p.value}</p>`
    ),
  }),
  welcome: (p) => ({
    subject: `Welcome to Swiggy Circles, ${String(p.name || "student").split(" ")[0]}`,
    html: shell(
      "Your campus runs start now",
      `Pick a run, pay once, track the rider live.`,
      `<p style="margin:0 0 16px;font-size:14px;line-height:1.6;color:${BRAND.soft}">
        You are on ${p.campus ?? "campus"}. Choose a campus run, pay for your own food once, and follow the batch on the live map. Handover works with a 4-digit OTP.
      </p>
      <div style="border:1px dashed ${BRAND.orange};border-radius:14px;padding:18px;text-align:center">
        <div style="font-size:11px;letter-spacing:0.1em;text-transform:uppercase;color:${BRAND.soft}">Your student ID</div>
        <div style="font-size:28px;font-weight:800;letter-spacing:4px;margin-top:6px">${p.joinCode ?? "CIRCLES"}</div>
      </div>
      <p style="margin:16px 0 0;font-size:13px;color:${BRAND.soft}">Next run closes at <b>${p.cutoff ?? "the cut-off shown in the app"}</b>. Add dishes before then and the batch ships together.</p>`
    ),
  }),
  paid: (p) => ({
    subject: `Payment received · ${money(p.amount)} · ${p.orderId}`,
    html: shell(
      "Payment received",
      `${money(p.amount)} received for ${p.orderId}.`,
      `<p style="margin:0 0 16px;font-size:14px;line-height:1.6;color:${BRAND.soft}">
        Thanks, ${p.name ?? "there"}. Your order is paid in full — there is no share to settle later.
      </p>
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border:1px solid ${BRAND.line};border-radius:14px">
        <tr><td style="padding:16px 18px;font-size:13px;line-height:1.9">
          <div>Order: <b>${p.orderId}</b></div>
          <div>Amount paid: <b style="color:${BRAND.green}">${money(p.amount)}</b></div>
          <div>Handover OTP: <b style="letter-spacing:3px">${p.otp ?? p.code}</b></div>
          <div>Window: <b>${p.window ?? "next campus run"}</b></div>
          <div>Counter: ${p.dropPoint ?? "campus counter"}</div>
        </td></tr>
      </table>
      <p style="margin:16px 0 0;font-size:13px;color:${BRAND.soft}">This receipt is your proof of payment. Nothing else is due.</p>`
    ),
  }),
};

export function renderEmail(kind: EmailKind, payload: any) {
  return templates[kind](payload);
}

async function recordMail(to: string, subject: string, html: string, kind: string, result: SendResult, orderId?: string) {
  try {
    // Imported lazily so this module stays usable outside a request (scripts).
    const { writeDB } = await import("./db");
    writeDB((db) => {
      db.mail.unshift({
        id: `mail_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        to,
        subject,
        kind,
        html,
        simulated: result.simulated,
        ok: result.ok,
        error: result.error,
        createdAt: new Date().toISOString(),
        orderId,
      });
      db.mail = db.mail.slice(0, 120);
    });
  } catch {
    /* outbox is best-effort */
  }
}

/** Re-send a stored email verbatim (admin outbox). */
export async function sendRaw(to: string, subject: string, html: string, kind = "resend") {
  const result = await deliver(subject, html, to);
  await recordMail(to, subject, html, kind, result);
  return result;
}

export async function sendEmail(
  kind: EmailKind,
  to: string,
  payload: any
): Promise<SendResult> {
  const { subject, html } = renderEmail(kind, payload);
  const result = await deliver(subject, html, to);
  // Every email lands in the in-app mailbox too: with a key it is a real send,
  // without one it is a rendered preview the judge can open. Same template.
  await recordMail(to, subject, html, kind, result, payload?.orderId);
  return result;
}

async function deliver(subject: string, html: string, to: string): Promise<SendResult> {
  if (!KEY) {
    return { ok: true, simulated: true, to, subject };
  }
  try {
    const res = await fetch(API, {
      method: "POST",
      headers: {
        authorization: `Bearer ${KEY}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({
        from: FROM,
        to: [to],
        subject,
        html,
        ...(process.env.EMAIL_REPLY_TO ? { reply_to: process.env.EMAIL_REPLY_TO } : {}),
      }),
      signal: AbortSignal.timeout(10000),
    });
    const json: any = await res.json().catch(() => ({}));
    if (!res.ok) {
      return {
        ok: false,
        simulated: false,
        to,
        subject,
        error: json?.message || `Resend HTTP ${res.status}`,
      };
    }
    return { ok: true, simulated: false, id: json?.id, to, subject };
  } catch (err) {
    return {
      ok: false,
      simulated: false,
      to,
      subject,
      error: err instanceof Error ? err.message : "network error",
    };
  }
}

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
          You are getting this because you are in a campus circle. This is a student prototype for Swiggy Food for Thought 2.0 — not a Swiggy production system, and no payment has been taken.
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
    subject: `Circle order locked · ${p.orderId} · pickup code ${p.code}`,
    html: shell(
      "Your circle's run is locked 🔒",
      `Pickup code ${p.code}. Arriving at ${p.dropPoint} by ${p.arriveAt}.`,
      `<p style="margin:0 0 18px;font-size:14px;line-height:1.6;color:${BRAND.soft}">
        ${p.memberCount} people, ${p.itemCount} dishes, one kitchen run. Your window is
        <b>${p.window ?? p.arriveAt}</b>. Settle your share by <b>${p.payBy ?? "10 minutes"}</b> or it releases back to the circle.
      </p>
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border:1px solid ${BRAND.line};border-radius:14px">
        <tr><td style="padding:16px 18px">
          <div style="font-size:11px;letter-spacing:0.1em;text-transform:uppercase;color:${BRAND.soft}">Your pickup code</div>
          <div style="font-size:34px;font-weight:800;letter-spacing:6px;margin:4px 0 12px;color:${BRAND.orange}">${p.code}</div>
          <div style="font-size:13px;line-height:1.9">
            <div><b>${p.orderId}</b> · ${p.mode === "hub" ? "Hub pickup" : "Doorstep"}</div>
            <div>Drop point: ${p.dropPoint}</div>
            <div>Arriving: <b>${p.arriveAt}</b> · ${p.slot ?? "Fastest run"}</div>
            <div>Route: ${p.route ?? "one kitchen pass"}</div>
            <div>Your share: <b>${money(p.yourShare)}</b> of ${money(p.total)}</div>
            <div>Pay by: <b>${p.payBy ?? "10 minutes"}</b> · UPI split</div>
            <div>Circle paid vs ordering alone: <b style="color:${BRAND.green}">saved ${money(p.saved)}</b></div>
          </div>
        </td></tr>
      </table>
      ${Array.isArray(p.items) && p.items.length ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:14px;font-size:12.5px">${p.items.map((i: any) => `<tr><td style="padding:6px 0;border-top:1px solid ${BRAND.line}">${i.qty} × ${i.name}<div style="color:${BRAND.soft};font-size:11px">for ${i.member}</div></td><td align="right" style="padding:6px 0;border-top:1px solid ${BRAND.line};white-space:nowrap">${money(i.price * i.qty)}</td></tr>`).join("")}</table>` : ""}
      <p style="margin:18px 0 0;font-size:13px;color:${BRAND.soft}">Show the code at the counter. The locker is not required — the counter host checks it off.</p>`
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
    subject: `Food is at ${p.dropPoint} — code ${p.code}`,
    html: shell(
      "It's hot and it's here",
      `Collect at ${p.dropPoint}, ${p.temp}°C, code ${p.code}.`,
      `<div style="font-size:15px;line-height:1.7">
        <div>Drop point: <b>${p.dropPoint}</b> (${p.walkMins} min walk)</div>
        <div>Holding temperature: <b style="color:${BRAND.green}">${p.temp}°C</b></div>
        <div>Code: <b style="letter-spacing:4px">${p.code}</b></div>
      </div>
      <p style="margin:16px 0 0;font-size:13px;color:${BRAND.soft}">If nobody collects in 25 minutes we call you — the counter does not throw food away.</p>`
    ),
  }),
  nudge: (p) => ({
    subject: `${p.from} is waiting on ${money(p.amount)} for lunch`,
    html: shell(
      "Your share is pending",
      `${p.from} paid ${money(p.amount)} of the circle's ${p.orderId}.`,
      `<p style="margin:0 0 14px;font-size:14px;line-height:1.6;color:${BRAND.soft}">
        ${p.from} covered your part of the ${p.memberCount}-person order while the batch was locked. Settle it in one tap — no screenshots in the WhatsApp group.
      </p>
      <div style="font-size:30px;font-weight:800;color:${BRAND.ink}">${money(p.amount)}</div>
      <p style="margin:14px 0 0;font-size:13px;color:${BRAND.soft}">Circle streak: ${p.streak} days. Unpaid shares pause the streak for everyone.</p>`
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
      `Join code ${p.joinCode}. Daily run closes at ${p.cutoff}.`,
      `<p style="margin:0 0 16px;font-size:14px;line-height:1.6;color:${BRAND.soft}">
        You are on ${p.campus ?? "campus"}. Order with your floor, split the bill automatically, and pay one delivery fee instead of ${p.soloFee ?? 59}.
      </p>
      <div style="border:1px dashed ${BRAND.orange};border-radius:14px;padding:18px;text-align:center">
        <div style="font-size:11px;letter-spacing:0.1em;text-transform:uppercase;color:${BRAND.soft}">Your circle join code</div>
        <div style="font-size:28px;font-weight:800;letter-spacing:4px;margin-top:6px">${p.joinCode}</div>
      </div>
      <p style="margin:16px 0 0;font-size:13px;color:${BRAND.soft}">Next run closes at <b>${p.cutoff}</b>. Add dishes before then and the whole floor ships together.</p>`
    ),
  }),
  paid: (p) => ({
    subject: `Payment received · ${money(p.amount)} · ${p.orderId}`,
    html: shell(
      "Your share is settled",
      `${money(p.amount)} received for ${p.orderId}. ${p.remaining ?? 0} shares still open.`,
      `<p style="margin:0 0 16px;font-size:14px;line-height:1.6;color:${BRAND.soft}">
        Thanks, ${p.name ?? "there"}. Your share of the ${p.memberCount ?? ""}-person batch is confirmed.
      </p>
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border:1px solid ${BRAND.line};border-radius:14px">
        <tr><td style="padding:16px 18px;font-size:13px;line-height:1.9">
          <div>Order: <b>${p.orderId}</b></div>
          <div>Amount paid: <b style="color:${BRAND.green}">${money(p.amount)}</b></div>
          <div>Pickup code: <b style="letter-spacing:3px">${p.code}</b></div>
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

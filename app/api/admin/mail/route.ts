import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/admin";
import { dbReady, readDB } from "@/lib/db";
import { sendEmail, sendRaw, type EmailKind } from "@/lib/email";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET() {
  if (!(await isAdmin())) return NextResponse.json({ error: "admin auth required" }, { status: 401 });
  await dbReady();
  return NextResponse.json({ mail: readDB().mail.slice(0, 80) });
}

export async function POST(req: Request) {
  if (!(await isAdmin())) return NextResponse.json({ error: "admin auth required" }, { status: 401 });
  await dbReady();

  const body = await req.json().catch(() => ({}));

  // Resend a stored email verbatim.
  if (body?.id) {
    const row = readDB().mail.find((m) => m.id === body.id);
    if (!row) return NextResponse.json({ error: "Email not found" }, { status: 404 });
    const sent = await sendRaw(row.to, row.subject, row.html, row.kind);
    return NextResponse.json({ ok: sent.ok, simulated: sent.simulated, error: sent.error, id: sent.id });
  }

  // Compose a test email from any template.
  const to = String(body?.to ?? "").trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) {
    return NextResponse.json({ error: "A valid recipient email is required." }, { status: 400 });
  }
  const kind = String(body?.kind ?? "welcome") as EmailKind;
  const sent = await sendEmail(kind, to, {
    name: "Campus tester",
    joinCode: "C3Q9",
    cutoff: "7:30 pm",
    campus: "Block C",
    soloFee: 59,
    orderId: "CIR-TEST-0001",
    code: "4821",
    otp: "4821",
    amount: 189,
    total: 377,
    itemCount: 3,
    saved: 131,
    lateFee: 0,
    memberCount: 3,
    remaining: 0,
    window: "7:00 – 7:22 pm",
    dropPoint: "Gate 2 — Nandhini Stores counter",
  });
  return NextResponse.json({ ok: sent.ok, simulated: sent.simulated, error: sent.error, id: sent.id });
}

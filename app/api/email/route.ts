import { NextResponse } from "next/server";
import { callTool } from "@/lib/mcp";
import { sendEmail, emailConfigured, type EmailKind } from "@/lib/email";
import { dbReady } from "@/lib/db";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const KINDS: EmailKind[] = ["receipt", "invite", "pickup", "nudge", "ops", "welcome", "paid"];

function code() {
  return String(Math.floor(1000 + Math.random() * 9000));
}

export async function GET() {
  return NextResponse.json({
    provider: "resend",
    configured: emailConfigured(),
    from: process.env.EMAIL_FROM || "Swiggy Circles <onboarding@resend.dev>",
    kinds: KINDS,
    note: emailConfigured()
      ? "Emails will be sent for real through Resend."
      : "No RESEND_API_KEY — emails are simulated and only rendered in the response.",
  });
}

export async function POST(req: Request) {
  await dbReady();
  let body: any;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "invalid json" }, { status: 400 });
  }
  const kind = String(body?.kind ?? "receipt") as EmailKind;
  if (!KINDS.includes(kind)) {
    return NextResponse.json({ error: "unknown kind", kinds: KINDS }, { status: 400 });
  }
  const to = String(body?.to ?? "").trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) {
    return NextResponse.json({ error: "a valid email is required" }, { status: 400 });
  }

  const payload = body?.payload ?? {};
  const result = await sendEmail(kind, to, payload);
  return NextResponse.json(
    { ...result, kind, previewSubject: result.subject },
    { status: result.ok ? 200 : 502 }
  );
}

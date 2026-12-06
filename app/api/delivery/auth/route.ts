import { NextResponse } from "next/server";
import {
  clearPartnerCookie,
  createPartnerSession,
  getSessionPartner,
  logoutPartner,
  publicPartner,
  setPartnerCookie,
  verifyPartner,
} from "@/lib/delivery";
import { clientIp, LIMITS, rateLimit } from "@/lib/limits";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET() {
  const partner = await getSessionPartner();
  return NextResponse.json({ partner });
}

export async function POST(req: Request) {
  const gate = rateLimit(`partner-auth:${clientIp(req)}`, LIMITS.authAttempts, 5 * 60_000);
  if (!gate.ok) {
    return NextResponse.json(
      { error: `Too many attempts. Try again in ${gate.retryAfterSec}s.` },
      { status: 429 }
    );
  }

  const body = (await req.json().catch(() => null)) as { phone?: string; pin?: string; action?: string } | null;
  if (body?.action === "logout") {
    await logoutPartner();
    await clearPartnerCookie();
    return NextResponse.json({ ok: true });
  }

  const phone = String(body?.phone ?? "");
  const pin = String(body?.pin ?? "");
  if (!phone.trim() || !pin.trim()) {
    return NextResponse.json({ error: "Phone and PIN are required." }, { status: 400 });
  }

  const result = await verifyPartner(phone, pin);
  if ("error" in result) return NextResponse.json({ error: result.error }, { status: 401 });

  const { token, exp } = await createPartnerSession(result.partner.id);
  await setPartnerCookie(token, exp);
  return NextResponse.json({ partner: publicPartner(result.partner) });
}

export async function DELETE() {
  await logoutPartner();
  await clearPartnerCookie();
  return NextResponse.json({ ok: true });
}

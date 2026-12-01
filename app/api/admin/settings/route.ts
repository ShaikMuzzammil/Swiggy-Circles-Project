import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/admin";
import { dbReady, DEFAULT_SETTINGS, flushDB, readDB, writeDB, type AdminSettings } from "@/lib/db";
import { dbBackend } from "@/lib/db";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET() {
  if (!(await isAdmin())) return NextResponse.json({ error: "admin auth required" }, { status: 401 });
  await dbReady();
  return NextResponse.json({ settings: readDB().settings, backend: dbBackend() });
}

export async function PUT(req: Request) {
  if (!(await isAdmin())) return NextResponse.json({ error: "admin auth required" }, { status: 401 });
  await dbReady();
  const body = await req.json().catch(() => ({}));

  const next: Partial<AdminSettings> = {
    openRuns: Boolean(body?.openRuns),
    autoCancelUnpaid: Boolean(body?.autoCancelUnpaid),
    paymentWindowMin: Math.max(1, Math.min(60, Number(body?.paymentWindowMin) || DEFAULT_SETTINGS.paymentWindowMin)),
    maxPerItem: Math.max(1, Math.min(20, Number(body?.maxPerItem) || DEFAULT_SETTINGS.maxPerItem)),
    supportEmail: String(body?.supportEmail ?? DEFAULT_SETTINGS.supportEmail).slice(0, 120),
    announcement: String(body?.announcement ?? "").slice(0, 240),
    opsPhone: String(body?.opsPhone ?? DEFAULT_SETTINGS.opsPhone).slice(0, 40),
  };

  writeDB((d) => {
    d.settings = { ...d.settings, ...next };
  });
  await flushDB();
  return NextResponse.json({ settings: readDB().settings });
}

/** Force a snapshot write — useful after a bulk change on a Postgres deploy. */
export async function POST() {
  if (!(await isAdmin())) return NextResponse.json({ error: "admin auth required" }, { status: 401 });
  await dbReady();
  await flushDB();
  return NextResponse.json({ ok: true, backend: dbBackend() });
}

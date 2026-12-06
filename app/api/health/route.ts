import { NextResponse } from "next/server";
import { aiInfo } from "@/lib/ai";
import { configStatus } from "@/lib/config";
import { dbBackend, dbCounts, dbReady, dbStatus } from "@/lib/db";
import { emailProviderInfo } from "@/lib/email";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/**
 * One honest status page for the whole stack. The Setup strip in every app
 * reads this, so a missing key is visible in the product rather than buried in
 * a server log.
 */
export async function GET() {
  await dbReady();
  const config = configStatus();
  return NextResponse.json(
    {
      at: new Date().toISOString(),
      ok: config.ready,
      database: { ...dbStatus(), backend: dbBackend(), counts: dbCounts() },
      email: emailProviderInfo(),
      ai: aiInfo(),
      config,
    },
    { headers: { "cache-control": "no-store" } }
  );
}

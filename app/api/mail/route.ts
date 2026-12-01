import { NextResponse } from "next/server";
import { dbReady, readDB } from "@/lib/db";
import { emailConfigured } from "@/lib/email";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET() {
  await dbReady();
  const db = readDB();
  return NextResponse.json({
    configured: emailConfigured(),
    mail: db.mail.slice(0, 40),
    at: new Date().toISOString(),
  });
}

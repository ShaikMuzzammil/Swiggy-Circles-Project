import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/auth";
import { adminReset } from "@/lib/repo";

/** Reset demo data: fresh seeded orders, empty outbox. Great before a demo. */
export async function POST() {
  if (!(await isAdmin())) return NextResponse.json({ error: "Admin auth required" }, { status: 401 });
  await adminReset();
  return NextResponse.json({ ok: true });
}

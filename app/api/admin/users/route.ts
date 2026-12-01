import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/auth";
import { tick } from "@/lib/repo";

export async function GET() {
  if (!(await isAdmin())) return NextResponse.json({ error: "Admin auth required" }, { status: 401 });
  const db = await tick();
  const users = db.users.map(({ salt, hash, ...u }) => ({ ...u, hasPassword: Boolean(hash) }));
  return NextResponse.json({
    users: users.sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
  });
}

import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/auth";
import { tick, toPublicOrder } from "@/lib/repo";

export async function GET() {
  if (!(await isAdmin())) return NextResponse.json({ error: "Admin auth required" }, { status: 401 });
  const db = await tick();
  const orders = [...db.orders]
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map((o) => toPublicOrder(o, db));
  return NextResponse.json({ orders });
}

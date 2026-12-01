import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/auth";
import { computeStats, dbMode, tick } from "@/lib/repo";

export async function GET() {
  if (!(await isAdmin())) return NextResponse.json({ error: "Admin auth required" }, { status: 401 });
  const db = await tick();
  return NextResponse.json({
    stats: computeStats(db),
    runtime: {
      db: dbMode(),
      email: process.env.RESEND_API_KEY ? "resend" : "simulated",
      mcp: process.env.SWIGGY_MCP_URL ? "live" : "simulated",
    },
  });
}

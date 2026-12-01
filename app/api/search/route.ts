import { NextResponse, type NextRequest } from "next/server";
import { searchCatalogue } from "@/lib/data";

export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams.get("q") ?? "";
  return NextResponse.json({ hits: searchCatalogue(q, 24) });
}

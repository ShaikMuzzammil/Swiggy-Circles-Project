import { NextResponse, type NextRequest } from "next/server";
import { initials } from "@/lib/fmt";
import { mutate, readDB } from "@/lib/repo";

const TINTS = ["#7C5CFF", "#0E7C5A", "#E0526B", "#2C7BE5", "#B4770B", "#0E9F6E"];

export async function GET() {
  const db = await readDB();
  const circle = db.circles[0];
  return NextResponse.json({ circle, hubs: db.settings.hubs });
}

/** Join the circle with the invite code (demo: any code joins). */
export async function POST(req: NextRequest) {
  const body = (await req.json()) as { code?: string; name?: string; room?: string };
  if (!body.name?.trim()) return NextResponse.json({ error: "Name required" }, { status: 400 });
  const name = body.name.trim();
  const room = body.room?.trim() || "C-3xx";
  const db = await mutate((d) => {
    const c = d.circles[0];
    const id = `u_join_${name.toLowerCase().replace(/\s+/g, "_")}`;
    if (!c.members.some((m) => m.id === id)) {
      c.members.push({ id, name, initials: initials(name), room, tint: TINTS[c.members.length % TINTS.length] });
    }
  });
  return NextResponse.json({ circle: db.circles[0] });
}

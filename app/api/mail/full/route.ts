import { NextResponse, type NextRequest } from "next/server";
import { currentUserId } from "@/lib/auth";
import { readDB } from "@/lib/repo";

/** Full HTML for one mail record addressed to the signed-in user. */
export async function GET(req: NextRequest) {
  const id = req.nextUrl.searchParams.get("id");
  if (!id) return NextResponse.json({ error: "id required" }, { status: 400 });
  const db = await readDB();
  const uid = await currentUserId();
  const user = db.users.find((u) => u.id === uid);
  const mail = db.outbox.find((m) => m.id === id);
  if (!mail || !user || mail.to.toLowerCase() !== user.email.toLowerCase()) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  return NextResponse.json({ html: mail.html, subject: mail.subject });
}

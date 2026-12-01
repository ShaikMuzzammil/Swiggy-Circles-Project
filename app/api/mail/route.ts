import { NextResponse } from "next/server";
import { currentUserId } from "@/lib/auth";
import { readDB } from "@/lib/repo";

/** The signed-in user's in-app mailbox — every email addressed to them,
 *  identical HTML to what Resend delivers. */
export async function GET() {
  const db = await readDB();
  const uid = await currentUserId();
  const user = db.users.find((u) => u.id === uid);
  if (!user) return NextResponse.json({ mail: [] });
  const mail = db.outbox
    .filter((m) => m.to.toLowerCase() === user.email.toLowerCase())
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map(({ html, ...rest }) => ({ ...rest, preview: html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim().slice(0, 160) }));
  return NextResponse.json({ mail });
}

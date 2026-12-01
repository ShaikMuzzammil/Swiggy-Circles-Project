import { NextResponse, type NextRequest } from "next/server";
import { isAdmin } from "@/lib/auth";
import { sendMail, testEmail } from "@/lib/mail";
import { mutate, readDB } from "@/lib/repo";export async function GET(req: NextRequest) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Admin auth required" }, { status: 401 });
  const id = req.nextUrl.searchParams.get("id");
  const db = await readDB();
  if (id) {
    const rec = db.outbox.find((m) => m.id === id);
    if (!rec) return NextResponse.json({ error: "Not found" }, { status: 404 });
    return NextResponse.json({ html: rec.html, subject: rec.subject });
  }
  const mail = [...db.outbox]
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map(({ html, ...rest }) => ({ ...rest, preview: html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim().slice(0, 200) }));
  return NextResponse.json({
    mail,
    provider: process.env.RESEND_API_KEY
      ? { name: "Resend", live: true }
      : { name: "Simulated (set RESEND_API_KEY)", live: false },
  });
}

/** Send a real test email through the configured provider. */
export async function POST(req: NextRequest) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Admin auth required" }, { status: 401 });
  const body = (await req.json()) as { to?: string };
  const to = body.to?.trim();
  if (!to || !/^\S+@\S+\.\S+$/.test(to)) return NextResponse.json({ error: "Valid 'to' email required" }, { status: 400 });
  const t = testEmail(to);
  const rec = await sendMail({ to, toName: to.split("@")[0], kind: "test", subject: t.subject, html: t.html });
  await mutate((db) => {
    db.outbox.push(rec);
  });
  return NextResponse.json({
    ok: rec.ok,
    simulated: rec.simulated,
    error: rec.error,
    message: rec.simulated
      ? "Recorded as simulated — add RESEND_API_KEY (see DEPLOYMENT.md) to really send."
      : rec.ok
        ? "Sent! Check the inbox."
        : `Resend error: ${rec.error}`,
  });
}

import { NextResponse } from "next/server";
import {
  authenticate,
  clearSessionCookie,
  createSession,
  currentToken,
  ensureDemoUser,
  logoutToken,
  setSessionCookie,
  signup,
} from "@/lib/auth";
import { dbReady } from "@/lib/db";
import { sendEmail } from "@/lib/email";
import { payByISO } from "@/lib/slots";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(req: Request) {
  await dbReady();
  const body = await req.json().catch(() => null);
  if (!body) return NextResponse.json({ error: "invalid json" }, { status: 400 });

  ensureDemoUser();

  const action = String(body.action ?? "login");
  if (action === "logout") {
    logoutToken(await currentToken());
    await clearSessionCookie();
    return NextResponse.json({ ok: true });
  }

  if (action === "demo") {
    const result = authenticate("arjun@campus.edu", "circles123");
    if ("error" in result) return NextResponse.json({ error: result.error }, { status: 500 });
    const { token, exp } = createSession(result.user.id);
    await setSessionCookie(token, exp);
    return NextResponse.json({ user: result.user });
  }

  if (action === "signup") {
    const result = signup({
      name: String(body.name ?? ""),
      email: String(body.email ?? ""),
      phone: String(body.phone ?? ""),
      password: String(body.password ?? ""),
    });
    if ("error" in result) return NextResponse.json({ error: result.error }, { status: 400 });
    const { token, exp } = createSession(result.user.id);
    await setSessionCookie(token, exp);

    const cutoff = new Date(Date.now() + 60 * 60_000).toLocaleTimeString("en-IN", {
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    });
    const welcome = await sendEmail("welcome", result.user.email, {
      name: result.user.name,
      joinCode: result.user.id.slice(-4).toUpperCase(),
      cutoff,
      campus: result.user.room ? `Block ${result.user.room.split("-")[0]}` : "campus",
      soloFee: 59,
    });

    return NextResponse.json({ user: result.user, welcomeEmail: welcome });
  }

  const result = authenticate(String(body.email ?? ""), String(body.password ?? ""));
  if ("error" in result) return NextResponse.json({ error: result.error }, { status: 401 });
  const { token, exp } = createSession(result.user.id);
  await setSessionCookie(token, exp);
  return NextResponse.json({ user: result.user, payByISO: payByISO(new Date()) });
}

export async function GET() {
  const { getSessionUser } = await import("@/lib/auth");
  const user = await getSessionUser();
  return NextResponse.json({ user, backend: process.env.DATABASE_URL ? "postgres" : "json" });
}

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
import { audit, dbReady } from "@/lib/db";
import { sendEmail } from "@/lib/email";
import { LIMITS, clientIp, rateLimit } from "@/lib/limits";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

// One place for every account action: sign up, sign in, demo, sign out.
// Sessions are written durably before the cookie is set, so a reload — or a
// cold start on a serverless host — never bounces a signed-in student.
export async function POST(req: Request) {
  await dbReady();
  const body = await req.json().catch(() => null);
  if (!body) return NextResponse.json({ error: "invalid json" }, { status: 400 });

  ensureDemoUser();

  const action = String(body.action ?? "login");

  if (action === "logout") {
    await logoutToken(await currentToken());
    await clearSessionCookie();
    return NextResponse.json({ ok: true });
  }

  const gate = rateLimit(`auth:${clientIp(req)}`, LIMITS.authAttempts, 5 * 60_000);
  if (!gate.ok) {
    return NextResponse.json(
      { error: `Too many attempts. Try again in ${gate.retryAfterSec}s.` },
      { status: 429, headers: { "retry-after": String(gate.retryAfterSec) } }
    );
  }

  if (action === "demo") {
    const result = authenticate("arjun@campus.edu", "circles123");
    if ("error" in result) return NextResponse.json({ error: result.error }, { status: 500 });
    const { token, exp } = await createSession(result.user.id);
    await setSessionCookie(token, exp);
    audit(result.user.email, "sign-in", "demo account");
    return NextResponse.json({ user: result.user });
  }

  if (action === "signup") {
    const result = await signup({
      name: String(body.name ?? ""),
      email: String(body.email ?? ""),
      phone: String(body.phone ?? ""),
      password: String(body.password ?? ""),
    });
    if ("error" in result) return NextResponse.json({ error: result.error }, { status: 400 });
    const { token, exp } = await createSession(result.user.id);
    await setSessionCookie(token, exp);

    const cutoff = new Date(Date.now() + 60 * 60_000).toLocaleTimeString("en-IN", {
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
      timeZone: "Asia/Kolkata",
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
  const { token, exp } = await createSession(result.user.id);
  await setSessionCookie(token, exp);
  audit(result.user.email, "sign-in", "password");
  return NextResponse.json({ user: result.user });
}

export async function GET() {
  await dbReady();
  ensureDemoUser();
  const { getSessionUser } = await import("@/lib/auth");
  const user = await getSessionUser();
  return NextResponse.json(
    { user, backend: "sqlite" },
    { headers: { "cache-control": "no-store" } }
  );
}

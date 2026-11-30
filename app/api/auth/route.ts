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

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(req: Request) {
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
    return NextResponse.json({ user: result.user });
  }

  const result = authenticate(String(body.email ?? ""), String(body.password ?? ""));
  if ("error" in result) return NextResponse.json({ error: result.error }, { status: 401 });
  const { token, exp } = createSession(result.user.id);
  await setSessionCookie(token, exp);
  return NextResponse.json({ user: result.user });
}

export async function GET() {
  const { getSessionUser } = await import("@/lib/auth");
  const user = await getSessionUser();
  return NextResponse.json({ user });
}

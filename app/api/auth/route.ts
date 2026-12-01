import { NextResponse, type NextRequest } from "next/server";
import { createSession, currentUserId, destroySession, hashPassword, newId, verifyPassword } from "@/lib/auth";
import { mutate, readDB, tick } from "@/lib/repo";

export async function GET() {
  const db = await tick();
  const uid = await currentUserId();
  const user = db.users.find((u) => u.id === uid) ?? null;
  return NextResponse.json({
    user: user ? { id: user.id, name: user.name, email: user.email, room: user.room, phone: user.phone, streakDays: user.streakDays, totalSaved: user.totalSaved, ordersCount: user.ordersCount, createdAt: user.createdAt } : null,
    demoHint: "arjun@campus.edu / demo1234",
  });
}

export async function POST(req: NextRequest) {
  const body = (await req.json()) as {
    mode: "login" | "signup";
    name?: string;
    email?: string;
    password?: string;
    room?: string;
    phone?: string;
  };
  const email = (body.email ?? "").trim().toLowerCase();
  const password = body.password ?? "";
  if (!email || !password) return NextResponse.json({ error: "Email and password are required" }, { status: 400 });

  const db = await readDB();
  const existing = db.users.find((u) => u.email.toLowerCase() === email);

  if (body.mode === "signup") {
    if (existing) return NextResponse.json({ error: "That email is already registered — log in instead" }, { status: 409 });
    if (password.length < 6) return NextResponse.json({ error: "Password needs at least 6 characters" }, { status: 400 });
    const { salt, hash } = hashPassword(password);
    const user = {
      id: newId("u"),
      name: body.name?.trim() || email.split("@")[0],
      email,
      phone: body.phone ?? "",
      room: body.room ?? "",
      salt,
      hash,
      createdAt: new Date().toISOString(),
      streakDays: 1,
      totalSaved: 0,
      ordersCount: 0,
    };
    await mutate((d) => {
      d.users.push(user);
    });
    await createSession(user.id);
    return NextResponse.json({ user: { id: user.id, name: user.name, email: user.email } });
  }

  if (!existing || !verifyPassword(password, existing.salt, existing.hash)) {
    return NextResponse.json({ error: "Wrong email or password" }, { status: 401 });
  }
  await createSession(existing.id);
  return NextResponse.json({ user: { id: existing.id, name: existing.name, email: existing.email } });
}

export async function DELETE() {
  await destroySession();
  return NextResponse.json({ ok: true });
}

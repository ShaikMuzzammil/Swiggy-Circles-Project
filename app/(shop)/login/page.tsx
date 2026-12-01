"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Logo } from "@/components/chrome";
import { Button } from "@/components/ui";
import { api, useToast } from "@/lib/client";

export default function LoginPage() {
  const router = useRouter();
  const { push } = useToast();
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [form, setForm] = useState({ name: "", email: "", password: "", room: "", phone: "" });
  const [busy, setBusy] = useState(false);

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await api("/api/auth", { method: "POST", body: JSON.stringify({ mode, ...form }) });
      push(mode === "signup" ? "Account created — you're in 🎉" : "Welcome back 👋", "ok");
      router.push("/account");
      router.refresh();
    } catch (err) {
      push(err instanceof Error ? err.message : "Something went wrong", "err");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-md space-y-5 py-6">
      <div className="text-center">
        <div className="mb-4 flex justify-center">
          <Logo />
        </div>
        <h1 className="font-display text-3xl font-semibold text-white">{mode === "login" ? "Welcome back" : "Create your account"}</h1>
        <p className="mt-2 text-sm text-zinc-500">
          {mode === "login" ? "Your orders, saved fees and mailbox live here." : "Your account keeps order history, saved fees and your email updates."}
        </p>
      </div>

      <form onSubmit={submit} className="card space-y-3 p-5">
        {mode === "signup" && (
          <input value={form.name} onChange={set("name")} placeholder="Full name" required className="w-full rounded-xl border border-line bg-surface2 px-4 py-3 text-sm text-zinc-100 placeholder-zinc-600 outline-none focus:border-swiggy/50" />
        )}
        <input type="email" value={form.email} onChange={set("email")} placeholder="Email (order updates land here)" required className="w-full rounded-xl border border-line bg-surface2 px-4 py-3 text-sm text-zinc-100 placeholder-zinc-600 outline-none focus:border-swiggy/50" />
        <input type="password" value={form.password} onChange={set("password")} placeholder="Password (min 6 chars)" required minLength={6} className="w-full rounded-xl border border-line bg-surface2 px-4 py-3 text-sm text-zinc-100 placeholder-zinc-600 outline-none focus:border-swiggy/50" />
        {mode === "signup" && (
          <div className="grid grid-cols-2 gap-3">
            <input value={form.room} onChange={set("room")} placeholder="Room (C-312)" className="w-full rounded-xl border border-line bg-surface2 px-4 py-3 text-sm text-zinc-100 placeholder-zinc-600 outline-none focus:border-swiggy/50" />
            <input value={form.phone} onChange={set("phone")} placeholder="Phone" className="w-full rounded-xl border border-line bg-surface2 px-4 py-3 text-sm text-zinc-100 placeholder-zinc-600 outline-none focus:border-swiggy/50" />
          </div>
        )}
        <Button type="submit" className="w-full" size="lg" disabled={busy}>
          {busy ? "…" : mode === "login" ? "Log in →" : "Create account →"}
        </Button>
        <button
          type="button"
          onClick={() => setMode(mode === "login" ? "signup" : "login")}
          className="w-full text-center text-xs text-zinc-500 hover:text-zinc-300"
        >
          {mode === "login" ? "New here? Create an account" : "Already have an account? Log in"}
        </button>
      </form>

      <div className="card border-dashed p-4 text-center text-xs text-zinc-500">
        Demo account · <span className="font-bold text-zinc-300">arjun@campus.edu</span> / <span className="font-bold text-zinc-300">demo1234</span> — or just sign up, accounts are stored in the database.
      </div>
    </div>
  );
}

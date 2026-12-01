"use client";

// Admin gate: password from ADMIN_PASSWORD (env), cookie session.

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Logo } from "@/components/chrome";
import { Button } from "@/components/ui";
import { api, useToast } from "@/lib/client";

export default function AdminLoginPage() {
  const router = useRouter();
  const { push } = useToast();
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await api("/api/admin/login", { method: "POST", body: JSON.stringify({ password }) });
      router.push("/admin");
      router.refresh();
    } catch (err) {
      push(err instanceof Error ? err.message : "Login failed", "err");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="grid min-h-screen place-items-center bg-bg px-4">
      <form onSubmit={submit} className="card w-full max-w-sm p-6">
        <div className="mb-6 flex justify-center">
          <Logo />
        </div>
        <h1 className="text-center font-display text-2xl font-semibold text-white">Operations console</h1>
        <p className="mt-2 text-center text-xs text-zinc-500">
          Password lives in <code className="rounded bg-surface2 px-1.5 py-0.5 text-[11px]">ADMIN_PASSWORD</code> (env). Default for the demo:{" "}
          <code className="rounded bg-surface2 px-1.5 py-0.5 text-[11px]">circles-admin</code>
        </p>
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Admin password"
          autoFocus
          className="mt-5 w-full rounded-xl border border-line bg-surface2 px-4 py-3 text-sm text-zinc-100 placeholder-zinc-600 outline-none focus:border-swiggy/50"
        />
        <Button type="submit" size="lg" className="mt-4 w-full" disabled={busy}>
          {busy ? "…" : "Enter console →"}
        </Button>
      </form>
    </div>
  );
}

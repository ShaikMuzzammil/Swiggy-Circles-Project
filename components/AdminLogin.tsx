"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

interface Status {
  defaultPassword?: boolean;
  backend?: string;
  database?: { backend: string; configured: boolean; error?: string | null };
  email?: { configured: boolean; mode: string; from: string };
}

export default function AdminLogin() {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<Status | null>(null);

  useEffect(() => {
    fetch("/api/admin/login")
      .then((r) => r.json())
      .then(setStatus)
      .catch(() => {});
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error ?? "Could not sign in.");
      window.location.reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not sign in.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-[520px] px-4 py-16 sm:px-6">
      <div className="panel-hot relative overflow-hidden p-7">
        <div className="grid-bg pointer-events-none absolute inset-0 opacity-30" />
        <div className="relative">
          <span className="pill pill-brand">Restricted</span>
          <h1 className="mt-3 text-[28px] font-bold tracking-[-0.04em]">Admin console</h1>
          <p className="mt-2 text-[12.5px] leading-relaxed text-[var(--color-soft)]">
            Orders, payments, email outbox and platform settings. The password lives in{" "}
            <span className="mono">ADMIN_PASSWORD</span> on the server — never in this page.
          </p>

          <form onSubmit={submit} className="mt-5 space-y-2">
            <label htmlFor="admin-password" className="text-[10.5px] font-semibold uppercase tracking-[0.12em] text-[var(--color-faint)]">
              Admin password
            </label>
            <input
              id="admin-password"
              type="password"
              autoComplete="current-password"
              className="field"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
            />
            {error && <p className="text-[11.5px] text-[var(--color-rose)]">{error}</p>}
            <button className="btn btn-primary w-full !py-3" disabled={busy || !password}>
              {busy ? "Checking…" : "Unlock console"}
            </button>
          </form>

          {status?.defaultPassword && (
            <p className="mt-3 rounded-xl border border-[var(--color-brand2)]/30 bg-[var(--color-brand2)]/10 p-3 text-[11px] leading-relaxed text-[var(--color-brand2)]">
              No <span className="mono">ADMIN_PASSWORD</span> is set, so this build uses the development password{" "}
              <span className="mono font-bold">circles2026</span>. Set your own before deploying.
            </p>
          )}

          <div className="mt-4 grid grid-cols-2 gap-2 text-[10.5px]">
            <div className="rounded-xl border border-white/8 bg-white/3 p-2.5">
              <p className="text-[var(--color-faint)]">Database</p>
              <p className="mt-0.5 font-semibold text-white">
                {status?.database?.configured ? "Postgres" : "Local JSON"}
              </p>
              <p className="text-[9px] text-[var(--color-faint)]">
                {status?.database?.configured ? "DATABASE_URL connected" : "add DATABASE_URL"}
              </p>
            </div>
            <div className="rounded-xl border border-white/8 bg-white/3 p-2.5">
              <p className="text-[var(--color-faint)]">Email</p>
              <p className="mt-0.5 font-semibold text-white">{status?.email?.configured ? "Resend live" : "Simulated"}</p>
              <p className="text-[9px] text-[var(--color-faint)]">
                {status?.email?.configured ? status.email.from : "add RESEND_API_KEY"}
              </p>
            </div>
          </div>

          <Link href="/" className="mt-5 inline-block text-[11px] text-[var(--color-soft)] hover:text-white">
            ← Back to the app
          </Link>
        </div>
      </div>
    </div>
  );
}

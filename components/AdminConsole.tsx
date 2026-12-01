"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { inr } from "@/lib/format";

interface Payment {
  memberId: string;
  name: string;
  amount: number;
  status: string;
  vpa: string;
}

interface AdminOrder {
  id: string;
  code: string;
  user: string;
  email: string;
  stage: string;
  stageIndex: number;
  slot: string;
  slotLabel: string;
  dispatchISO: string;
  paySecondsLeft: number;
  total: number;
  collected: number;
  pendingAmount: number;
  expiredAmount: number;
  headcount: number;
  itemCount: number;
  dropPoint: string;
  mode: string;
  emailOk: boolean;
  emailSimulated: boolean;
  emailError?: string;
  cancelledAt?: string;
  createdAt: string;
  rider: { name: string; rating: number; vehicle: string; phone: string };
  lines: { name: string; qty: number; price: number; memberName: string }[];
  payments: Payment[];
}

interface Mail {
  id: string;
  to: string;
  subject: string;
  kind: string;
  html: string;
  ok: boolean;
  simulated: boolean;
  error?: string;
  createdAt: string;
  orderId?: string;
}

interface Overview {
  at: string;
  database: {
    backend: string;
    configured: boolean;
    error?: string | null;
    savedAt?: string | null;
    health?: { ok: boolean; latencyMs: number; error?: string } | null;
  };
  email: { configured: boolean; mode: string; from: string; replyTo?: string | null };
  settings: {
    openRuns: boolean;
    autoCancelUnpaid: boolean;
    paymentWindowMin: number;
    maxPerItem: number;
    supportEmail: string;
    announcement: string;
    opsPhone: string;
  };
  totals: {
    orders: number;
    active: number;
    ready: number;
    cancelled: number;
    gmv: number;
    collected: number;
    pending: number;
    expired: number;
    users: number;
    mail: number;
    realMail: number;
    sessions: number;
  };
  orders: AdminOrder[];
  mail: Mail[];
  users: { id: string; name: string; email: string; phone: string; room: string; createdAt: string; streakDays: number; totalSaved: number; orders: number }[];
  counters: { id: string; name: string; walkMins: number; capacity: number; host: string }[];
}

const STAGES = ["PLACED", "BATCHING", "COOKING", "RIDER_ASSIGNED", "PICKED_UP", "EN_ROUTE", "AT_HUB", "READY"];
const TABS = ["Overview", "Orders", "Outbox", "Customers", "Settings"] as const;

function Badge({ tone, children }: { tone: "mint" | "brand" | "rose" | "grey"; children: React.ReactNode }) {
  const map = {
    mint: "border-[var(--color-mint)]/40 text-[var(--color-mint)] bg-[var(--color-mint)]/10",
    brand: "border-[var(--color-brand)]/40 text-[var(--color-brand2)] bg-[var(--color-brand)]/10",
    rose: "border-[var(--color-rose)]/40 text-[var(--color-rose)] bg-[var(--color-rose)]/10",
    grey: "border-white/15 text-[var(--color-soft)] bg-white/5",
  } as const;
  return <span className={`mono rounded-full border px-2 py-0.5 text-[9px] uppercase tracking-[0.08em] ${map[tone]}`}>{children}</span>;
}

export default function AdminConsole() {
  const [data, setData] = useState<Overview | null>(null);
  const [tab, setTab] = useState<(typeof TABS)[number]>("Overview");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");
  const [toast, setToast] = useState("");
  const [openOrder, setOpenOrder] = useState<string | null>(null);
  const [preview, setPreview] = useState<Mail | null>(null);
  const [filter, setFilter] = useState("all");
  const [testTo, setTestTo] = useState("");
  const [testKind, setTestKind] = useState("welcome");
  const [form, setForm] = useState({ name: "", email: "", phone: "", password: "" });
  const [settings, setSettings] = useState<Overview["settings"] | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/overview", { cache: "no-store" });
      if (res.status === 401) {
        window.location.reload();
        return;
      }
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error ?? "Could not load the console.");
      setData(json);
      setSettings((s) => s ?? json.settings);
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load the console.");
    }
  }, []);

  useEffect(() => {
    load();
    const t = setInterval(load, 8000);
    return () => clearInterval(t);
  }, [load]);

  async function act(path: string, body: unknown, method = "PATCH", label = "Done") {
    setBusy(path + label);
    setToast("");
    try {
      const res = await fetch(path, {
        method,
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error ?? "Action failed");
      setToast(json.simulated ? `${label} · rendered in the outbox` : json.ok === false ? `${label} · failed` : `${label} ✓`);
      await load();
    } catch (err) {
      setToast(err instanceof Error ? err.message : "Action failed");
    } finally {
      setBusy("");
    }
  }

  const visibleOrders = useMemo(() => {
    if (!data) return [];
    if (filter === "active") return data.orders.filter((o) => o.stage !== "READY" && !o.cancelledAt);
    if (filter === "unpaid") return data.orders.filter((o) => o.pendingAmount > 0);
    if (filter === "ready") return data.orders.filter((o) => o.stage === "READY");
    if (filter === "cancelled") return data.orders.filter((o) => o.cancelledAt);
    return data.orders;
  }, [data, filter]);

  if (!data) {
    return (
      <div className="mx-auto max-w-[1240px] px-4 py-16 text-[13px] text-[var(--color-soft)]">
        {error || "Loading the admin console…"}
      </div>
    );
  }

  const dbLive = data.database.configured && (data.database.health?.ok ?? false);

  return (
    <div className="mx-auto w-full max-w-[1400px] px-4 pb-24 pt-6 sm:px-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="pill pill-brand">Admin</span>
            <Badge tone={data.database.configured ? (dbLive ? "mint" : "rose") : "grey"}>
              {data.database.configured ? `postgres · ${data.database.health?.latencyMs ?? "?"}ms` : "local json"}
            </Badge>
            <Badge tone={data.email.configured ? "mint" : "grey"}>{data.email.configured ? "email live" : "email simulated"}</Badge>
            <Badge tone={data.settings.openRuns ? "mint" : "rose"}>{data.settings.openRuns ? "runs open" : "runs paused"}</Badge>
          </div>
          <h1 className="mt-2 text-[30px] font-bold tracking-[-0.045em]">Platform control room</h1>
          <p className="mt-1 text-[12px] text-[var(--color-soft)]">
            {data.totals.orders} orders · {inr(data.totals.gmv)} GMV · {data.totals.users} customers · {data.totals.mail} emails ·{" "}
            {data.totals.sessions} live sessions
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/" className="btn btn-ghost btn-sm">← App</Link>
          <a href="/api/stats" className="btn btn-ghost btn-sm" target="_blank" rel="noreferrer">Stats JSON</a>
          <button
            className="btn btn-ghost btn-sm"
            onClick={async () => {
              await fetch("/api/admin/login", { method: "DELETE" });
              window.location.reload();
            }}
          >
            Sign out
          </button>
        </div>
      </div>

      <div className="mt-5 flex flex-wrap gap-1.5 border-b border-white/8 pb-2">
        {TABS.map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`rounded-lg px-3 py-1.5 text-[12px] font-semibold transition ${
              tab === t ? "bg-white text-black" : "text-[var(--color-soft)] hover:bg-white/8 hover:text-white"
            }`}
          >
            {t}
          </button>
        ))}
        {toast && <span className="ml-auto self-center text-[11px] text-[var(--color-mint)]">{toast}</span>}
      </div>

      {error && <p className="mt-3 text-[11.5px] text-[var(--color-rose)]">{error}</p>}

      {tab === "Overview" && (
        <div className="mt-5 space-y-4">
          <div className="grid grid-cols-2 gap-2 md:grid-cols-4 xl:grid-cols-4">
            {[
              { k: "GMV", v: inr(data.totals.gmv), n: `${data.totals.orders} orders` },
              { k: "Collected", v: inr(data.totals.collected), n: `${inr(data.totals.pending)} pending` },
              { k: "Active runs", v: data.totals.active, n: `${data.totals.ready} ready` },
              { k: "Customers", v: data.totals.users, n: `${data.totals.sessions} sessions` },
              { k: "Emails", v: data.totals.mail, n: `${data.totals.realMail} real sends` },
              { k: "Expired shares", v: inr(data.totals.expired), n: "10-min window" },
              { k: "Avg basket", v: inr(Math.round(data.totals.gmv / Math.max(1, data.totals.orders))), n: "per run" },
              { k: "Cancelled", v: data.totals.cancelled, n: "by ops" },
            ].map((s) => (
              <div key={s.k} className="panel p-4">
                <p className="text-[9.5px] uppercase tracking-[0.14em] text-[var(--color-faint)]">{s.k}</p>
                <p className="tabular mt-1 text-[21px] font-bold tracking-[-0.03em]">{s.v}</p>
                <p className="mt-0.5 text-[10px] text-[var(--color-soft)]">{s.n}</p>
              </div>
            ))}
          </div>

          <div className="grid gap-4 lg:grid-cols-[1.4fr_0.6fr]">
            <div className="panel overflow-hidden">
              <div className="flex items-center justify-between border-b border-white/8 px-4 py-3">
                <p className="text-[12.5px] font-semibold">Latest orders</p>
                <button onClick={() => setTab("Orders")} className="text-[10.5px] text-[var(--color-brand2)]">manage →</button>
              </div>
              <table className="w-full text-left text-[11px]">
                <thead className="text-[9px] uppercase tracking-[0.1em] text-[var(--color-faint)]">
                  <tr>
                    <th className="px-4 py-2">Order</th>
                    <th className="py-2">Student</th>
                    <th className="py-2">Window</th>
                    <th className="py-2">Stage</th>
                    <th className="px-4 py-2 text-right">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {data.orders.slice(0, 8).map((o) => (
                    <tr key={o.id} className="border-t border-white/6">
                      <td className="mono px-4 py-2 text-[10px] text-[var(--color-soft)]">{o.id}</td>
                      <td className="py-2">{o.user}</td>
                      <td className="py-2 text-[10px] text-[var(--color-soft)]">{o.slot}</td>
                      <td className="py-2"><Badge tone={o.cancelledAt ? "rose" : o.stage === "READY" ? "mint" : "brand"}>{o.cancelledAt ? "cancelled" : o.stage.toLowerCase()}</Badge></td>
                      <td className="tabular px-4 py-2 text-right">{inr(o.total)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="space-y-4">
              <div className="panel p-4">
                <p className="text-[12.5px] font-semibold">Infrastructure</p>
                <div className="mt-2 space-y-2 text-[11px]">
                  <div className="flex items-center justify-between">
                    <span className="text-[var(--color-soft)]">Database</span>
                    <Badge tone={data.database.configured ? (dbLive ? "mint" : "rose") : "grey"}>
                      {data.database.configured ? "postgres" : "json file"}
                    </Badge>
                  </div>
                  {data.database.health && (
                    <p className="text-[10px] text-[var(--color-faint)]">
                      probe {data.database.health.latencyMs}ms {data.database.health.ok ? "· healthy" : `· ${data.database.health.error}`}
                    </p>
                  )}
                  <div className="flex items-center justify-between">
                    <span className="text-[var(--color-soft)]">Email</span>
                    <Badge tone={data.email.configured ? "mint" : "grey"}>{data.email.mode}</Badge>
                  </div>
                  <p className="break-all text-[10px] text-[var(--color-faint)]">{data.email.from}</p>
                  {!data.database.configured && (
                    <p className="rounded-lg border border-white/10 bg-white/4 p-2 text-[10px] text-[var(--color-soft)]">
                      Add <span className="mono">DATABASE_URL</span> to persist users and orders in Postgres (Neon/Supabase).
                    </p>
                  )}
                  {!data.email.configured && (
                    <p className="rounded-lg border border-white/10 bg-white/4 p-2 text-[10px] text-[var(--color-soft)]">
                      Add <span className="mono">RESEND_API_KEY</span> and <span className="mono">EMAIL_FROM</span> to send real receipts.
                    </p>
                  )}
                </div>
              </div>

              <div className="panel p-4">
                <p className="text-[12.5px] font-semibold">Campus counters</p>
                <div className="mt-2 space-y-1.5 text-[11px]">
                  {data.counters.map((c) => (
                    <div key={c.id} className="flex items-center justify-between gap-2">
                      <span className="text-[var(--color-soft)]">{c.name.split("—")[0]}</span>
                      <span className="mono text-[10px] text-[var(--color-faint)]">{c.walkMins} min · {c.capacity} cap</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {tab === "Orders" && (
        <div className="mt-5 space-y-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {["all", "active", "unpaid", "ready", "cancelled"].map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`rounded-full border px-2.5 py-1 text-[10.5px] ${filter === f ? "border-[var(--color-brand)]/50 bg-[var(--color-brand)]/10 text-[var(--color-brand2)]" : "border-white/10 text-[var(--color-soft)]"}`}
              >
                {f}
              </button>
            ))}
            <span className="ml-auto text-[10.5px] text-[var(--color-faint)]">{visibleOrders.length} rows · live</span>
          </div>

          <div className="panel overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[900px] text-left text-[11px]">
                <thead className="text-[9px] uppercase tracking-[0.1em] text-[var(--color-faint)]">
                  <tr className="border-b border-white/8">
                    <th className="px-3 py-2">Order</th>
                    <th className="py-2">Student</th>
                    <th className="py-2">Window</th>
                    <th className="py-2">Stage</th>
                    <th className="py-2">Money</th>
                    <th className="py-2">Email</th>
                    <th className="px-3 py-2 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {visibleOrders.map((o) => (
                    <tr key={o.id} className="border-b border-white/5 align-top">
                      <td className="px-3 py-2">
                        <button onClick={() => setOpenOrder(openOrder === o.id ? null : o.id)} className="mono text-[10px] text-[var(--color-brand2)]">
                          {o.id}
                        </button>
                        <p className="mono mt-0.5 text-[9px] text-[var(--color-faint)]">code {o.code} · {o.dropPoint.split("—")[0]}</p>
                      </td>
                      <td className="py-2">
                        <p>{o.user}</p>
                        <p className="text-[9.5px] text-[var(--color-faint)]">{o.email}</p>
                      </td>
                      <td className="py-2 text-[10px]">
                        <p>{o.slot}</p>
                        <p className="text-[9px] text-[var(--color-faint)]">{o.slotLabel}</p>
                      </td>
                      <td className="py-2">
                        <Badge tone={o.cancelledAt ? "rose" : o.stage === "READY" ? "mint" : "brand"}>
                          {o.cancelledAt ? "cancelled" : o.stage.toLowerCase()}
                        </Badge>
                        <p className="mt-1 text-[9px] text-[var(--color-faint)]">{o.stageIndex + 1}/8</p>
                      </td>
                      <td className="py-2 tabular text-[10.5px]">
                        <p>{inr(o.total)}</p>
                        <p className="text-[var(--color-mint)]">{inr(o.collected)} paid</p>
                        {o.pendingAmount > 0 && <p className="text-[var(--color-brand2)]">{inr(o.pendingAmount)} pending</p>}
                        {o.expiredAmount > 0 && <p className="text-[var(--color-rose)]">{inr(o.expiredAmount)} expired</p>}
                      </td>
                      <td className="py-2">
                        <Badge tone={o.emailOk ? (o.emailSimulated ? "grey" : "mint") : "rose"}>
                          {o.emailOk ? (o.emailSimulated ? "simulated" : "sent") : "failed"}
                        </Badge>
                        {o.emailError && <p className="mt-1 max-w-[120px] text-[9px] text-[var(--color-rose)]">{o.emailError}</p>}
                      </td>
                      <td className="px-3 py-2">
                        <div className="flex flex-wrap justify-end gap-1">
                          <button className="btn btn-ghost !px-2 !py-1 !text-[9.5px]" disabled={busy !== "" || Boolean(o.cancelledAt) || o.stageIndex >= 7} onClick={() => act("/api/admin/orders", { id: o.id, action: "advance" }, "PATCH", "Advanced")}>
                            Advance
                          </button>
                          <button className="btn btn-ghost !px-2 !py-1 !text-[9.5px]" disabled={busy !== ""} onClick={() => act("/api/admin/orders", { id: o.id, action: "settle" }, "PATCH", "Settled")}>
                            Settle
                          </button>
                          <button className="btn btn-ghost !px-2 !py-1 !text-[9.5px]" disabled={busy !== ""} onClick={() => act("/api/admin/orders", { id: o.id, action: "resend" }, "PATCH", "Receipt queued")}>
                            Resend
                          </button>
                          <button className="btn btn-ghost !px-2 !py-1 !text-[9.5px]" disabled={busy !== ""} onClick={() => act("/api/admin/orders", { id: o.id, action: "pickupMail" }, "PATCH", "Pickup mail queued")}>
                            Pickup mail
                          </button>
                          <button className="btn btn-ghost !px-2 !py-1 !text-[9.5px] !text-[var(--color-rose)]" disabled={busy !== "" || Boolean(o.cancelledAt)} onClick={() => act("/api/admin/orders", { id: o.id, action: "cancel" }, "PATCH", "Cancelled")}>
                            Cancel
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {openOrder && (() => {
            const o = data.orders.find((x) => x.id === openOrder);
            if (!o) return null;
            return (
              <div className="panel p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="mono text-[11px] text-[var(--color-brand2)]">{o.id}</p>
                  <button onClick={() => setOpenOrder(null)} className="text-[10.5px] text-[var(--color-soft)]">close</button>
                </div>
                <div className="mt-3 grid gap-4 md:grid-cols-3">
                  <div>
                    <p className="text-[9.5px] uppercase tracking-[0.12em] text-[var(--color-faint)]">Items</p>
                    {o.lines.map((l, i) => (
                      <p key={i} className="mt-1 text-[10.5px]">{l.qty} × {l.name} <span className="text-[var(--color-faint)]">· {l.memberName}</span></p>
                    ))}
                  </div>
                  <div>
                    <p className="text-[9.5px] uppercase tracking-[0.12em] text-[var(--color-faint)]">Payments</p>
                    {o.payments.map((p) => (
                      <p key={p.memberId} className="mt-1 text-[10.5px]">
                        {p.name} · {inr(p.amount)}{" "}
                        <span className={p.status === "paid" ? "text-[var(--color-mint)]" : p.status === "expired" ? "text-[var(--color-rose)]" : "text-[var(--color-brand2)]"}>
                          {p.status}
                        </span>
                      </p>
                    ))}
                  </div>
                  <div>
                    <p className="text-[9.5px] uppercase tracking-[0.12em] text-[var(--color-faint)]">Rider & route</p>
                    <p className="mt-1 text-[10.5px]">{o.rider?.name} · {o.rider?.vehicle} · {o.rider?.phone}</p>
                    <p className="mt-1 text-[10px] text-[var(--color-soft)]">{o.dropPoint} · {o.mode === "hub" ? "counter pickup" : "doorstep"}</p>
                    <p className="mt-1 text-[10px] text-[var(--color-faint)]">dispatch {new Date(o.dispatchISO).toLocaleString("en-IN")}</p>
                  </div>
                </div>
              </div>
            );
          })()}
        </div>
      )}

      {tab === "Outbox" && (
        <div className="mt-5 space-y-3">
          <div className="panel flex flex-wrap items-end gap-2 p-4">
            <div className="min-w-[220px] flex-1">
              <label htmlFor="test-to" className="text-[10px] uppercase tracking-[0.12em] text-[var(--color-faint)]">Send a test email</label>
              <input id="test-to" className="field mt-1" placeholder="you@college.edu" value={testTo} onChange={(e) => setTestTo(e.target.value)} />
            </div>
            <select className="field !w-auto" value={testKind} onChange={(e) => setTestKind(e.target.value)}>
              {["welcome", "receipt", "paid", "pickup", "invite", "nudge", "ops"].map((k) => (
                <option key={k} value={k}>{k}</option>
              ))}
            </select>
            <button
              className="btn btn-primary btn-sm"
              disabled={!testTo.includes("@") || busy !== ""}
              onClick={() => act("/api/admin/mail", { to: testTo, kind: testKind }, "POST", "Test email")}
            >
              Send
            </button>
            <span className="text-[10px] text-[var(--color-faint)]">
              {data.email.configured ? "Delivered through Resend." : "No key: renders in the outbox only."}
            </span>
          </div>

          <div className="panel overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-left text-[11px]">
                <thead className="text-[9px] uppercase tracking-[0.1em] text-[var(--color-faint)]">
                  <tr className="border-b border-white/8">
                    <th className="px-3 py-2">Subject</th>
                    <th className="py-2">To</th>
                    <th className="py-2">Kind</th>
                    <th className="py-2">Status</th>
                    <th className="py-2">When</th>
                    <th className="px-3 py-2 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {data.mail.map((m) => (
                    <tr key={m.id} className="border-b border-white/5">
                      <td className="px-3 py-2">{m.subject}</td>
                      <td className="py-2 text-[10px] text-[var(--color-soft)]">{m.to}</td>
                      <td className="py-2"><Badge tone="grey">{m.kind}</Badge></td>
                      <td className="py-2">
                        <Badge tone={m.ok ? (m.simulated ? "grey" : "mint") : "rose"}>
                          {m.ok ? (m.simulated ? "simulated" : "sent") : "failed"}
                        </Badge>
                        {m.error && <p className="mt-1 max-w-[160px] text-[9px] text-[var(--color-rose)]">{m.error}</p>}
                      </td>
                      <td className="py-2 text-[9.5px] text-[var(--color-faint)]">{new Date(m.createdAt).toLocaleString("en-IN")}</td>
                      <td className="px-3 py-2">
                        <div className="flex justify-end gap-1">
                          <button className="btn btn-ghost !px-2 !py-1 !text-[9.5px]" onClick={() => setPreview(m)}>Preview</button>
                          <button className="btn btn-ghost !px-2 !py-1 !text-[9.5px]" disabled={busy !== ""} onClick={() => act("/api/admin/mail", { id: m.id }, "POST", "Resent")}>
                            Resend
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {data.mail.length === 0 && (
                    <tr><td colSpan={6} className="px-3 py-6 text-center text-[11px] text-[var(--color-faint)]">No emails yet.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {tab === "Customers" && (
        <div className="mt-5 grid gap-4 lg:grid-cols-[0.62fr_1.38fr]">
          <div className="panel p-4">
            <p className="text-[12.5px] font-semibold">Create a customer</p>
            <p className="mt-1 text-[10.5px] text-[var(--color-soft)]">Writes a salted scrypt hash into the database.</p>
            <div className="mt-3 space-y-2">
              {[
                { k: "name", label: "Name", type: "text" },
                { k: "email", label: "Email", type: "email" },
                { k: "phone", label: "Phone", type: "text" },
                { k: "password", label: "Temp password", type: "text" },
              ].map((f) => (
                <div key={f.k}>
                  <label htmlFor={`new-${f.k}`} className="text-[9.5px] uppercase tracking-[0.1em] text-[var(--color-faint)]">{f.label}</label>
                  <input
                    id={`new-${f.k}`}
                    className="field mt-0.5 !py-2 !text-[11.5px]"
                    type={f.type}
                    value={(form as any)[f.k]}
                    onChange={(e) => setForm((s) => ({ ...s, [f.k]: e.target.value }))}
                  />
                </div>
              ))}
              <button
                className="btn btn-primary btn-sm w-full"
                disabled={busy !== "" || !form.email || form.password.length < 6}
                onClick={async () => {
                  await act("/api/admin/users", form, "POST", "Customer created");
                  setForm({ name: "", email: "", phone: "", password: "" });
                }}
              >
                Create account
              </button>
            </div>
          </div>

          <div className="panel overflow-hidden">
            <div className="flex items-center justify-between border-b border-white/8 px-4 py-3">
              <p className="text-[12.5px] font-semibold">Customers</p>
              <span className="text-[10px] text-[var(--color-faint)]">{data.users.length} accounts</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[620px] text-left text-[11px]">
                <thead className="text-[9px] uppercase tracking-[0.1em] text-[var(--color-faint)]">
                  <tr className="border-b border-white/8">
                    <th className="px-3 py-2">Student</th>
                    <th className="py-2">Email</th>
                    <th className="py-2">Orders</th>
                    <th className="py-2">Saved</th>
                    <th className="py-2">Streak</th>
                    <th className="px-3 py-2 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {data.users.map((u) => (
                    <tr key={u.id} className="border-b border-white/5">
                      <td className="px-3 py-2">
                        <p>{u.name}</p>
                        <p className="text-[9px] text-[var(--color-faint)]">{u.room} · joined {new Date(u.createdAt).toLocaleDateString("en-IN")}</p>
                      </td>
                      <td className="py-2 text-[10px] text-[var(--color-soft)]">{u.email}</td>
                      <td className="py-2 tabular">{u.orders}</td>
                      <td className="py-2 tabular">{inr(u.totalSaved)}</td>
                      <td className="py-2">{u.streakDays}d</td>
                      <td className="px-3 py-2">
                        <div className="flex justify-end gap-1">
                          <button
                            className="btn btn-ghost !px-2 !py-1 !text-[9.5px]"
                            onClick={async () => {
                              const pw = window.prompt(`New password for ${u.email}`, "");
                              if (pw && pw.length >= 6) await act("/api/admin/users", { id: u.id, password: pw }, "PATCH", "Password reset");
                            }}
                          >
                            Reset
                          </button>
                          <button
                            className="btn btn-ghost !px-2 !py-1 !text-[9.5px] !text-[var(--color-rose)]"
                            onClick={() => act(`/api/admin/users?id=${encodeURIComponent(u.id)}`, {}, "DELETE", "Customer removed")}
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {tab === "Settings" && settings && (
        <div className="mt-5 grid gap-4 lg:grid-cols-[1.1fr_0.9fr]">
          <div className="panel p-5">
            <p className="text-[12.5px] font-semibold">Operations</p>
            <div className="mt-3 space-y-3">
              {[
                { k: "openRuns", label: "Accept new campus runs", hint: "Off pauses checkout for everyone immediately." },
                { k: "autoCancelUnpaid", label: "Expire unpaid shares after the window", hint: "Marks pending shares expired after 10 minutes." },
              ].map((s) => (
                <label key={s.k} className="flex items-start justify-between gap-3 rounded-xl border border-white/8 bg-white/3 p-3">
                  <span>
                    <span className="block text-[11.5px] font-semibold">{s.label}</span>
                    <span className="block text-[10px] text-[var(--color-faint)]">{s.hint}</span>
                  </span>
                  <input
                    type="checkbox"
                    className="mt-1 h-4 w-4 accent-[var(--color-brand)]"
                    checked={Boolean((settings as any)[s.k])}
                    onChange={(e) => setSettings((v) => (v ? { ...v, [s.k]: e.target.checked } : v))}
                  />
                </label>
              ))}

              <div className="grid gap-2 sm:grid-cols-2">
                <div>
                  <label htmlFor="pay-window" className="text-[9.5px] uppercase tracking-[0.1em] text-[var(--color-faint)]">Payment window (min)</label>
                  <input id="pay-window" type="number" min={1} max={60} className="field mt-0.5 !py-2 !text-[11.5px]" value={settings.paymentWindowMin} onChange={(e) => setSettings({ ...settings, paymentWindowMin: Number(e.target.value) })} />
                </div>
                <div>
                  <label htmlFor="max-item" className="text-[9.5px] uppercase tracking-[0.1em] text-[var(--color-faint)]">Max qty per dish</label>
                  <input id="max-item" type="number" min={1} max={20} className="field mt-0.5 !py-2 !text-[11.5px]" value={settings.maxPerItem} onChange={(e) => setSettings({ ...settings, maxPerItem: Number(e.target.value) })} />
                </div>
                <div>
                  <label htmlFor="support" className="text-[9.5px] uppercase tracking-[0.1em] text-[var(--color-faint)]">Support email</label>
                  <input id="support" className="field mt-0.5 !py-2 !text-[11.5px]" value={settings.supportEmail} onChange={(e) => setSettings({ ...settings, supportEmail: e.target.value })} />
                </div>
                <div>
                  <label htmlFor="ops-phone" className="text-[9.5px] uppercase tracking-[0.1em] text-[var(--color-faint)]">Ops phone</label>
                  <input id="ops-phone" className="field mt-0.5 !py-2 !text-[11.5px]" value={settings.opsPhone} onChange={(e) => setSettings({ ...settings, opsPhone: e.target.value })} />
                </div>
              </div>
              <div>
                <label htmlFor="announce" className="text-[9.5px] uppercase tracking-[0.1em] text-[var(--color-faint)]">Banner announcement</label>
                <input id="announce" className="field mt-0.5 !py-2 !text-[11.5px]" placeholder="Runs paused for rain until 8 pm" value={settings.announcement} onChange={(e) => setSettings({ ...settings, announcement: e.target.value })} />
              </div>

              <div className="flex gap-2">
                <button className="btn btn-primary btn-sm" disabled={busy !== ""} onClick={() => act("/api/admin/settings", settings, "PUT", "Settings saved")}>
                  Save settings
                </button>
                <button className="btn btn-ghost btn-sm" disabled={busy !== ""} onClick={() => act("/api/admin/settings", {}, "POST", "Snapshot written")}>
                  Write snapshot now
                </button>
              </div>
            </div>
          </div>

          <div className="panel p-5">
            <p className="text-[12.5px] font-semibold">Connections</p>
            <div className="mt-3 space-y-2 text-[11px]">
              {[
                { k: "DATABASE_URL", v: data.database.configured ? "connected" : "not set", on: data.database.configured },
                { k: "RESEND_API_KEY", v: data.email.configured ? "live" : "not set", on: data.email.configured },
                { k: "EMAIL_FROM", v: data.email.from, on: Boolean(data.email.replyTo) },
                { k: "ADMIN_PASSWORD", v: "set in server env", on: true },
              ].map((c) => (
                <div key={c.k} className="flex items-center justify-between gap-2 border-b border-white/6 pb-1.5">
                  <span className="mono text-[10px] text-[var(--color-soft)]">{c.k}</span>
                  <Badge tone={c.on ? "mint" : "grey"}>{c.v}</Badge>
                </div>
              ))}
            </div>
            <p className="mt-4 text-[10.5px] leading-relaxed text-[var(--color-soft)]">
              Paste these into your host&apos;s environment panel. Nothing here is bundled into the browser. Full setup is in{" "}
              <span className="mono">docs/DEPLOY.md</span>.
            </p>
            <button
              className="btn btn-ghost btn-sm mt-3"
              onClick={() => {
                const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
                const url = URL.createObjectURL(blob);
                const a = document.createElement("a");
                a.href = url;
                a.download = `circles-admin-${Date.now()}.json`;
                a.click();
                URL.revokeObjectURL(url);
              }}
            >
              Export everything (JSON)
            </button>
          </div>
        </div>
      )}

      {preview && (
        <div className="fixed inset-0 z-[80] grid place-items-center bg-black/70 p-4" onClick={() => setPreview(null)}>
          <div className="max-h-[86vh] w-full max-w-[720px] overflow-hidden rounded-2xl border border-white/10 bg-[#0b0c11]" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between border-b border-white/8 px-4 py-2.5">
              <div className="min-w-0">
                <p className="truncate text-[11.5px] font-semibold">{preview.subject}</p>
                <p className="truncate text-[9.5px] text-[var(--color-faint)]">{preview.to} · {preview.kind}</p>
              </div>
              <button onClick={() => setPreview(null)} className="text-[11px] text-[var(--color-soft)]">close</button>
            </div>
            <iframe title="Email preview" srcDoc={preview.html} className="h-[70vh] w-full bg-white" />
          </div>
        </div>
      )}
    </div>
  );
}

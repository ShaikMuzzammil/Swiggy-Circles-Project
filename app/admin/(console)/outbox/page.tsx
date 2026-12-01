"use client";

// Mail outbox: every email the system produced — real Resend sends (with
// provider ids) and simulated records, plus a "send test email" button that
// verifies the Resend pipeline end-to-end.

import { useState } from "react";
import { AdminTable } from "@/components/admin-ui";
import { Badge, Button, Card, LiveBadge, Sheet, Skeleton } from "@/components/ui";
import { api, useLive, useToast } from "@/lib/client";
import { ago } from "@/lib/fmt";

interface MailSummary {
  id: string;
  to: string;
  toName: string;
  subject: string;
  kind: string;
  simulated: boolean;
  ok: boolean;
  error?: string;
  providerId?: string;
  createdAt: string;
  orderId?: string;
  preview: string;
}

const KIND_ICON: Record<string, string> = {
  confirmation: "🧾",
  dispatch: "🚐",
  ready: "📍",
  out_for_delivery: "🛵",
  receipt: "✅",
  test: "🧪",
};

export default function OutboxPage() {
  const { data, loading } = useLive<{ mail: MailSummary[]; provider: { name: string; live: boolean } }>("/api/admin/outbox", 5000);
  const { push } = useToast();
  const [view, setView] = useState<MailSummary | null>(null);
  const [html, setHtml] = useState<string | null>(null);
  const [testTo, setTestTo] = useState("");
  const [busy, setBusy] = useState(false);

  const preview = async (m: MailSummary) => {
    setView(m);
    setHtml(null);
    try {
      const res = await fetch(`/api/admin/outbox?id=${m.id}`, { cache: "no-store" });
      const j = (await res.json()) as { html?: string; error?: string };
      setHtml(j.html ?? `<p style="padding:20px">${j.error ?? "not found"}</p>`);
    } catch {
      setHtml("<p style='padding:20px;color:#999'>failed to load</p>");
    }
  };

  const sendTest = async () => {
    setBusy(true);
    try {
      const res = await api<{ message: string }>("/api/admin/outbox", { method: "POST", body: JSON.stringify({ to: testTo }) });
      push(res.message, "ok");
    } catch (e) {
      push(e instanceof Error ? e.message : "failed", "err");
    } finally {
      setBusy(false);
    }
  };

  const mail = data?.mail ?? [];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <LiveBadge label="OUTBOX" />
          <h1 className="font-display text-2xl font-semibold text-white">Mail outbox</h1>
        </div>
        <Badge tone={data?.provider.live ? "mint" : "amber"}>{data?.provider.name}</Badge>
      </div>

      {/* Test sender */}
      <Card className="flex flex-wrap items-center gap-3 p-4">
        <div className="min-w-0 flex-1">
          <div className="text-sm font-bold text-zinc-100">Verify the pipeline end-to-end</div>
          <div className="mt-0.5 text-xs text-zinc-500">Sends a real email via Resend when RESEND_API_KEY is set — otherwise it records a simulated send.</div>
        </div>
        <input
          type="email"
          value={testTo}
          onChange={(e) => setTestTo(e.target.value)}
          placeholder="you@gmail.com"
          className="w-52 rounded-xl border border-line bg-surface2 px-3 py-2 text-sm text-zinc-100 placeholder-zinc-600 outline-none focus:border-swiggy/50"
        />
        <Button disabled={busy || !testTo} onClick={sendTest}>
          {busy ? "Sending…" : "Send test email →"}
        </Button>
      </Card>

      {loading ? (
        <div className="space-y-2">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-14 rounded-xl" />)}</div>
      ) : (
        <AdminTable head={["When", "To", "Kind", "Subject", "Provider", "Order", ""]}>
          {mail.map((m) => (
            <tr key={m.id} className="hover:bg-white/[0.02]">
              <td className="px-4 py-3 text-xs text-zinc-500">{ago(m.createdAt)}</td>
              <td className="px-4 py-3">
                <div className="text-xs font-semibold text-zinc-200">{m.toName}</div>
                <div className="text-[10px] text-zinc-600">{m.to}</div>
              </td>
              <td className="px-4 py-3 text-lg">{KIND_ICON[m.kind] ?? "✉️"}</td>
              <td className="max-w-[320px] px-4 py-3">
                <div className="truncate text-xs text-zinc-300">{m.subject}</div>
              </td>
              <td className="px-4 py-3">
                {m.simulated ? <Badge tone="amber">simulated</Badge> : m.ok ? <Badge tone="mint">Resend · {m.providerId?.slice(0, 10) ?? "sent"}</Badge> : <Badge tone="red">failed</Badge>}
              </td>
              <td className="px-4 py-3 font-mono text-[10px] text-swiggy">{m.orderId ?? "—"}</td>
              <td className="px-4 py-3 text-right">
                <Button size="sm" variant="dark" onClick={() => preview(m)}>
                  Preview
                </Button>
              </td>
            </tr>
          ))}
          {mail.length === 0 && (
            <tr>
              <td colSpan={7} className="px-4 py-10 text-center text-sm text-zinc-500">
                Outbox is empty — place an order, or send a test email above.
              </td>
            </tr>
          )}
        </AdminTable>
      )}

      <Sheet open={!!view} onClose={() => setView(null)} title={view?.subject} wide>
        {html === null ? (
          <Skeleton className="h-64" />
        ) : (
          <div className="overflow-hidden rounded-xl border border-line">
            <iframe title="email" srcDoc={html} className="email-preview h-[440px] w-full" sandbox="" />
          </div>
        )}
      </Sheet>
    </div>
  );
}

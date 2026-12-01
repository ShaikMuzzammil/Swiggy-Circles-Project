"use client";

// In-app mailbox: every email addressed to the signed-in user, with the real
// HTML rendered in a sandboxed iframe — identical to the Resend payload.

import { useState } from "react";
import { Badge, Card, Empty, LiveBadge, Sheet, Skeleton } from "@/components/ui";
import { api, useLive, useSession } from "@/lib/client";
import { ago } from "@/lib/fmt";

interface MailSummary {
  id: string;
  subject: string;
  kind: string;
  to: string;
  simulated: boolean;
  ok: boolean;
  createdAt: string;
  orderId?: string;
  preview: string;
}

const KIND_META: Record<string, { icon: string; label: string }> = {
  confirmation: { icon: "🧾", label: "Confirmation" },
  dispatch: { icon: "🚐", label: "Dispatch" },
  ready: { icon: "📍", label: "Ready for pickup" },
  out_for_delivery: { icon: "🛵", label: "Out for delivery" },
  receipt: { icon: "✅", label: "Receipt" },
  test: { icon: "🧪", label: "Test" },
};

export default function MailboxPage() {
  const { user, loading: userLoading } = useSession();
  const { data, loading } = useLive<{ mail: MailSummary[] }>("/api/mail", 6000);
  const [open, setOpen] = useState<MailSummary | null>(null);
  const [html, setHtml] = useState<string | null>(null);

  const view = async (m: MailSummary) => {
    setOpen(m);
    setHtml(null);
    try {
      const all = await fetch(`/api/mail/full?id=${m.id}`, { cache: "no-store" }).then((r) => r.json());
      setHtml((all as { html: string }).html);
    } catch {
      setHtml("<p style='padding:20px;color:#999'>Could not load this email.</p>");
    }
  };

  if (!userLoading && !user) {
    return <Empty icon="📧" title="Log in to see your mailbox" hint="Order updates are addressed to the email on your account." />;
  }

  const mail = data?.mail ?? [];

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="font-display text-2xl font-semibold text-white">Your mailbox</h1>
        <LiveBadge label="REALTIME" />
      </div>
      <p className="-mt-2 text-xs text-zinc-500">
        Every message addressed to {user?.email}. With a Resend key these are real emails; without one they are recorded verbatim — same templates, same HTML.
      </p>

      {loading ? (
        <div className="space-y-2">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-20" />
          ))}
        </div>
      ) : mail.length === 0 ? (
        <Empty icon="📬" title="No mail yet" hint="Place an order — the confirmation email lands here instantly." />
      ) : (
        <div className="space-y-2">
          {mail.map((m) => {
            const km = KIND_META[m.kind] ?? { icon: "✉️", label: m.kind };
            return (
              <button key={m.id} onClick={() => view(m)} className="card card-hover block w-full p-4 text-left">
                <div className="flex items-center gap-3">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-swiggy/10 text-lg">{km.icon}</span>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-bold text-zinc-100">{m.subject}</div>
                    <div className="truncate text-xs text-zinc-500">{m.preview}</div>
                  </div>
                  <div className="shrink-0 text-right">
                    <div className="text-[10px] text-zinc-500">{ago(m.createdAt)}</div>
                    <Badge tone={m.simulated ? "amber" : m.ok ? "mint" : "red"} className="mt-1">
                      {m.simulated ? "sim" : m.ok ? "sent" : "fail"}
                    </Badge>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}

      <Sheet open={!!open} onClose={() => setOpen(null)} title={open?.subject} wide>
        {html === null ? (
          <Skeleton className="h-64" />
        ) : (
          <div className="overflow-hidden rounded-xl border border-line">
            <iframe title="email" srcDoc={html ?? ""} className="email-preview h-[420px] w-full" sandbox="" />
          </div>
        )}
        {open?.orderId && (
          <a href={`/orders/${open.orderId}`} className="mt-3 block text-center text-xs font-bold text-swiggy">
            Track this order →
          </a>
        )}
      </Sheet>
    </div>
  );
}

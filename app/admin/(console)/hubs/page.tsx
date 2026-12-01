"use client";

// Hub & pricing editor — the control room for "college nearby centres,
// database-based price". Every field here writes to the settings store
// (Supabase sc_settings / demo JSON) and instantly reprices the storefront.

import { useEffect, useState } from "react";
import { Badge, Button, Card, LiveBadge, Sheet } from "@/components/ui";
import { api, useLive, useToast } from "@/lib/client";
import { timeHM } from "@/lib/fmt";
import type { Hub } from "@/lib/types";

export default function HubsPage() {
  const { data, loading } = useLive<{ hubs: Hub[] }>("/api/admin/hubs", 30000);
  const { push } = useToast();
  const [editing, setEditing] = useState<Hub | null>(null);
  const [draft, setDraft] = useState<Hub | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (editing) setDraft(JSON.parse(JSON.stringify(editing)) as Hub);
  }, [editing]);

  const save = async () => {
    if (!draft || !data) return;
    setBusy(true);
    try {
      const hubs = data.hubs.map((h) => (h.id === draft.id ? draft : h));
      await api("/api/admin/hubs", { method: "POST", body: JSON.stringify({ hubs }) });
      push(`${draft.name} saved — storefront repriced instantly`, "ok");
      setEditing(null);
    } catch (e) {
      push(e instanceof Error ? e.message : "Save failed", "err");
    } finally {
      setBusy(false);
    }
  };

  if (loading || !data) {
    return <div className="grid gap-3 md:grid-cols-2">{Array.from({ length: 4 }).map((_, i) => <div key={i} className="skeleton h-48 rounded-2xl" />)}</div>;
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <LiveBadge label="DB-DRIVEN" />
        <h1 className="font-display text-2xl font-semibold text-white">Hubs & pricing</h1>
        <span className="text-xs text-zinc-500">edits persist to the database and reprice the app live</span>
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        {data.hubs.map((h) => (
          <Card key={h.id} className="p-5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-sm font-bold text-zinc-100">{h.name}</h2>
                  <Badge tone={h.kind === "village" ? "mint" : h.kind === "remote-campus" ? "sky" : "orange"}>{h.kind.replace("-", " ")}</Badge>
                </div>
                <div className="mt-0.5 text-xs text-zinc-500">
                  {h.campus} · {h.distanceKm} km · {h.students.toLocaleString("en-IN")} students
                </div>
              </div>
              <Button size="sm" variant="dark" onClick={() => setEditing(h)}>
                Edit pricing
              </Button>
            </div>

            <div className="mt-4 grid grid-cols-3 gap-2 text-center">
              <div className="rounded-xl border border-line bg-surface2 p-2.5">
                <div className="stat-num text-base font-extrabold text-white">₹{h.baseFee}</div>
                <div className="text-[9px] uppercase tracking-wide text-zinc-500">base fee</div>
              </div>
              <div className="rounded-xl border border-line bg-surface2 p-2.5">
                <div className="stat-num text-base font-extrabold text-swiggy">₹{h.ladder[h.ladder.length - 1]?.fee ?? "—"}</div>
                <div className="text-[9px] uppercase tracking-wide text-zinc-500">best unlocked</div>
              </div>
              <div className="rounded-xl border border-line bg-surface2 p-2.5">
                <div className="stat-num text-base font-extrabold text-zinc-400 line-through">₹{h.soloFeeToday}</div>
                <div className="text-[9px] uppercase tracking-wide text-zinc-500">solo today</div>
              </div>
            </div>

            <div className="mt-4 space-y-1.5">
              {h.ladder.map((r) => (
                <div key={r.at} className="flex items-center gap-2 text-xs">
                  <span className="stat-num w-16 rounded-md bg-white/5 py-0.5 text-center font-bold text-swiggy">₹{r.fee}</span>
                  <span className="text-zinc-500">{r.label}</span>
                </div>
              ))}
            </div>

            <div className="mt-4 flex flex-wrap gap-1.5">
              <Badge>📍 pickup +₹{h.hubPickupFee}</Badge>
              <Badge>🛵 doorstep +₹{h.doorstepFee}</Badge>
              {h.windows.map((w) => (
                <Badge key={w.id} tone="orange">
                  {w.label} · {timeHM(new Date(`2026-01-01T${w.cutoff}:00`))}
                </Badge>
              ))}
            </div>
          </Card>
        ))}
      </div>

      {/* Editor sheet */}
      <Sheet open={!!editing} onClose={() => setEditing(null)} title={draft ? `Edit — ${draft.name}` : ""} wide>
        {draft && (
          <div className="space-y-4">
            <div className="grid grid-cols-3 gap-2">
              <NumField label="Base fee (₹)" value={draft.baseFee} onChange={(v) => setDraft({ ...draft, baseFee: v })} />
              <NumField label="Hub pickup tier (₹)" value={draft.hubPickupFee} onChange={(v) => setDraft({ ...draft, hubPickupFee: v })} />
              <NumField label="Doorstep tier (₹)" value={draft.doorstepFee} onChange={(v) => setDraft({ ...draft, doorstepFee: v })} />
            </div>

            <div>
              <div className="mb-2 text-[11px] font-bold uppercase tracking-wider text-zinc-500">Fee ladder — group unlock</div>
              <div className="space-y-2">
                {draft.ladder.map((r, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <input
                      type="number"
                      value={r.at}
                      min={1}
                      onChange={(e) => {
                        const ladder = [...draft.ladder];
                        ladder[i] = { ...r, at: Number(e.target.value) };
                        setDraft({ ...draft, ladder });
                      }}
                      className="w-20 rounded-lg border border-line bg-surface2 px-2 py-1.5 text-center text-xs font-bold text-zinc-100 outline-none"
                      placeholder="orders"
                    />
                    <span className="text-[10px] uppercase text-zinc-600">orders →</span>
                    <input
                      type="number"
                      value={r.fee}
                      min={0}
                      onChange={(e) => {
                        const ladder = [...draft.ladder];
                        ladder[i] = { ...r, fee: Number(e.target.value) };
                        setDraft({ ...draft, ladder });
                      }}
                      className="w-20 rounded-lg border border-line bg-surface2 px-2 py-1.5 text-center text-xs font-bold text-swiggy outline-none"
                      placeholder="fee ₹"
                    />
                    <input
                      value={r.label}
                      onChange={(e) => {
                        const ladder = [...draft.ladder];
                        ladder[i] = { ...r, label: e.target.value };
                        setDraft({ ...draft, ladder });
                      }}
                      className="min-w-0 flex-1 rounded-lg border border-line bg-surface2 px-2 py-1.5 text-xs text-zinc-300 outline-none"
                      placeholder="label shown to users"
                    />
                    <button
                      onClick={() => setDraft({ ...draft, ladder: draft.ladder.filter((_, j) => j !== i) })}
                      className="px-1 text-zinc-600 hover:text-red-400"
                    >
                      ✕
                    </button>
                  </div>
                ))}
                <Button size="sm" variant="dark" onClick={() => setDraft({ ...draft, ladder: [...draft.ladder, { at: 40, fee: 4, label: "40 orders in the batch" }] })}>
                  + rung
                </Button>
              </div>
            </div>

            <div>
              <div className="mb-2 text-[11px] font-bold uppercase tracking-wider text-zinc-500">Batch windows (cut-off times)</div>
              <div className="space-y-2">
                {draft.windows.map((w, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <input
                      value={w.label}
                      onChange={(e) => {
                        const windows = [...draft.windows];
                        windows[i] = { ...w, label: e.target.value };
                        setDraft({ ...draft, windows });
                      }}
                      className="min-w-0 flex-1 rounded-lg border border-line bg-surface2 px-2 py-1.5 text-xs text-zinc-300 outline-none"
                    />
                    {(["cutoff", "dispatch", "arrive"] as const).map((k) => (
                      <input
                        key={k}
                        value={w[k]}
                        onChange={(e) => {
                          const windows = [...draft.windows];
                          windows[i] = { ...w, [k]: e.target.value };
                          setDraft({ ...draft, windows });
                        }}
                        className="w-20 rounded-lg border border-line bg-surface2 px-2 py-1.5 text-center text-xs text-zinc-300 outline-none"
                        placeholder={k}
                      />
                    ))}
                    <button onClick={() => setDraft({ ...draft, windows: draft.windows.filter((_, j) => j !== i) })} className="px-1 text-zinc-600 hover:text-red-400">
                      ✕
                    </button>
                  </div>
                ))}
                <Button
                  size="sm"
                  variant="dark"
                  onClick={() => setDraft({ ...draft, windows: [...draft.windows, { id: `w${Date.now()}`, label: "New batch", cutoff: "18:15", dispatch: "18:26", arrive: "19:00" }] })}
                >
                  + window
                </Button>
              </div>
            </div>

            <div className="flex gap-3 pt-2">
              <Button variant="ghost" onClick={() => setEditing(null)}>Cancel</Button>
              <Button className="flex-1" disabled={busy} onClick={save}>
                {busy ? "Saving to database…" : "Save — reprice the storefront →"}
              </Button>
            </div>
          </div>
        )}
      </Sheet>
    </div>
  );
}

function NumField({ label, value, onChange }: { label: string; value: number; onChange: (v: number) => void }) {
  return (
    <div>
      <div className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-zinc-500">{label}</div>
      <input
        type="number"
        value={value}
        min={0}
        onChange={(e) => onChange(Math.max(0, Number(e.target.value)))}
        className="w-full rounded-xl border border-line bg-surface2 px-3 py-2.5 text-center text-sm font-bold text-zinc-100 outline-none focus:border-swiggy/50"
      />
    </div>
  );
}

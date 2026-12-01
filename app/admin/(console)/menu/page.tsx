"use client";

// Menu control: live price overrides + sold-out toggles per dish. Overrides
// persist to the settings store and the storefront reads them instantly.

import { useMemo, useState } from "react";
import { Badge, Button, DietDot, Sheet } from "@/components/ui";
import { api, useLive, useToast } from "@/lib/client";
import { inr } from "@/lib/fmt";
import type { MenuItem } from "@/lib/types";

export default function MenuPage() {
  const { data, loading } = useLive<{ overrides: { itemId: string; price?: number; soldOut?: boolean }[]; items: (MenuItem & { restaurantId: string; restaurantName: string })[] }>(
    "/api/admin/menu",
    30000
  );
  const { push } = useToast();
  const [query, setQuery] = useState("");
  const [edit, setEdit] = useState<{ item: MenuItem & { restaurantName: string }; current?: { price?: number; soldOut?: boolean } } | null>(null);
  const [price, setPrice] = useState("");
  const [soldOut, setSoldOut] = useState(false);
  const [busy, setBusy] = useState(false);

  const overrideMap = useMemo(() => new Map((data?.overrides ?? []).map((o) => [o.itemId, o])), [data]);

  const items = (data?.items ?? []).filter((i) => !query || `${i.name} ${i.restaurantName}`.toLowerCase().includes(query.toLowerCase()));

  const open = (item: MenuItem & { restaurantName: string }) => {
    const current = overrideMap.get(item.id);
    setEdit({ item, current });
    setPrice(String(current?.price ?? item.price));
    setSoldOut(current?.soldOut ?? item.soldOut ?? false);
  };

  const save = async () => {
    if (!edit) return;
    setBusy(true);
    try {
      await api("/api/admin/menu", {
        method: "POST",
        body: JSON.stringify({ itemId: edit.item.id, price: Number(price), soldOut }),
      });
      push(`${edit.item.name} updated — live on the storefront`, "ok");
      setEdit(null);
    } catch (e) {
      push(e instanceof Error ? e.message : "Save failed", "err");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-2xl font-semibold text-white">Menu control</h1>
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search 72 dishes…"
          className="rounded-xl border border-line bg-surface px-4 py-2 text-sm text-zinc-100 placeholder-zinc-600 outline-none focus:border-swiggy/50"
        />
      </div>
      <p className="-mt-2 text-xs text-zinc-500">
        Price overrides and sold-out flags persist to the database; the storefront menu and cart re-quote instantly. {overrideMap.size} overrides active.
      </p>

      {loading ? (
        <div className="space-y-2">{Array.from({ length: 6 }).map((_, i) => <div key={i} className="skeleton h-14 rounded-xl" />)}</div>
      ) : (
        <div className="grid gap-2 md:grid-cols-2">
          {items.map((i) => {
            const o = overrideMap.get(i.id);
            const priceNow = o?.price ?? i.price;
            const sold = o?.soldOut ?? i.soldOut ?? false;
            return (
              <button key={i.id} onClick={() => open(i)} className="card card-hover flex items-center gap-3 p-3 text-left">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={i.image} alt={i.name} className={`h-11 w-11 rounded-lg object-cover ${sold ? "opacity-40 grayscale" : ""}`} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 truncate text-sm font-semibold text-zinc-100">
                    <DietDot diet={i.diet} /> {i.name}
                  </div>
                  <div className="truncate text-[11px] text-zinc-500">{i.restaurantName}</div>
                </div>
                <div className="text-right">
                  <div className={`stat-num text-sm font-bold ${o ? "text-swiggy" : "text-zinc-200"}`}>{inr(priceNow)}</div>
                  {sold ? <Badge tone="red">sold out</Badge> : o ? <Badge tone="orange">overridden</Badge> : null}
                </div>
              </button>
            );
          })}
        </div>
      )}

      <Sheet open={!!edit} onClose={() => setEdit(null)} title={edit?.item.name}>
        {edit && (
          <div className="space-y-4">
            <div className="flex items-center gap-3 rounded-xl border border-line bg-surface2 p-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={edit.item.image} alt="" className="h-14 w-14 rounded-lg object-cover" />
              <div>
                <div className="text-xs text-zinc-500">{edit.item.restaurantName}</div>
                <div className="text-xs text-zinc-500">menu price: {inr(edit.item.price)}</div>
              </div>
            </div>
            <div>
              <div className="mb-1.5 text-[11px] font-bold uppercase tracking-wider text-zinc-500">Selling price (₹)</div>
              <input
                type="number"
                value={price}
                min={1}
                onChange={(e) => setPrice(e.target.value)}
                className="w-full rounded-xl border border-line bg-surface2 px-4 py-3 text-center text-lg font-bold text-zinc-100 outline-none focus:border-swiggy/50"
              />
            </div>
            <button
              onClick={() => setSoldOut((s) => !s)}
              className={`flex w-full items-center justify-between rounded-xl border p-4 ${soldOut ? "border-red-500/50 bg-red-500/10" : "border-line bg-surface2"}`}
            >
              <span className="text-sm font-semibold text-zinc-100">Mark sold out</span>
              <span className={`h-6 w-11 rounded-full p-0.5 transition ${soldOut ? "bg-red-500" : "bg-zinc-700"}`}>
                <span className={`block h-5 w-5 rounded-full bg-white transition ${soldOut ? "translate-x-5" : ""}`} />
              </span>
            </button>
            <Button className="w-full" disabled={busy} onClick={save}>
              {busy ? "Saving…" : "Save override →"}
            </Button>
          </div>
        )}
      </Sheet>
    </div>
  );
}

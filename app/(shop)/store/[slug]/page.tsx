"use client";

// Kitchen page: hero, offer, menu with search + filters, group-cart adds.

import { useParams } from "next/navigation";
import { useMemo, useState } from "react";
import Link from "next/link";
import { DishRow, DishSheetView } from "@/components/catalog";
import { Badge, Button, Empty } from "@/components/ui";
import { useCart, useLive } from "@/lib/client";
import type { MenuItem, Restaurant } from "@/lib/types";

export default function KitchenPage() {
  const { slug } = useParams<{ slug: string }>();
  const { data: catalog } = useLive<{ restaurants: Restaurant[] }>("/api/catalog", 60000);
  const { count } = useCart();
  const [query, setQuery] = useState("");
  const [veg, setVeg] = useState(false);
  const [bestOnly, setBestOnly] = useState(false);
  const [budget, setBudget] = useState(false);
  const [sheet, setSheet] = useState<MenuItem | null>(null);

  const r = catalog?.restaurants.find((x) => x.id === slug);

  const menu = useMemo(() => {
    if (!r) return [];
    return r.menu.filter(
      (m) =>
        (!veg || m.diet === "veg") &&
        (!bestOnly || m.bestseller) &&
        (!budget || m.price <= 150) &&
        (!query || `${m.name} ${m.desc}`.toLowerCase().includes(query.toLowerCase()))
    );
  }, [r, veg, bestOnly, budget, query]);

  if (catalog && !r) {
    return <Empty icon="🍜" title="Kitchen not found" hint="It may have been removed from the campus roster." />;
  }

  return (
    <div className="space-y-5">
      {/* Hero */}
      <div className="card relative overflow-hidden">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {r && <img src={r.image} alt={r.name} className="h-44 w-full object-cover sm:h-56" />}
        <div className="absolute inset-0 bg-gradient-to-t from-surface via-surface/70 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 p-5 sm:p-7">
          <div className="flex flex-wrap items-center gap-2">
            {r?.badge && <Badge tone="orange">{r.badge}</Badge>}
            {r?.vegOnly && <Badge tone="mint">Pure veg</Badge>}
            {r?.lateNight && <Badge>🌙 Open late</Badge>}
          </div>
          <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight text-white sm:text-4xl">{r?.name ?? "…"}</h1>
          <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-zinc-400">
            <span>{r?.cuisines.join(" · ")}</span>
            <span>{r?.area} · {r?.distanceKm} km from your hub</span>
            <span className="font-semibold text-emerald-300">★ {r?.rating} ({(r?.ratingCount ?? 0).toLocaleString("en-IN")})</span>
          </div>
          {r?.offer && (
            <div className="mt-3 inline-block rounded-lg border border-swiggy/40 bg-swiggy/10 px-3 py-1.5 text-xs font-bold text-swiggy">
              🎟 {r.offer}
            </div>
          )}
        </div>
      </div>

      {/* Batch comparison strip */}
      <div className="grid grid-cols-3 gap-2">
        <div className="card p-3 text-center">
          <div className="text-lg font-bold text-swiggy">🚐 {r?.batchEtaMins ?? "–"} min</div>
          <div className="text-[10px] uppercase tracking-wide text-zinc-500">in circle batch</div>
        </div>
        <div className="card p-3 text-center">
          <div className="text-lg font-bold text-zinc-400 line-through">🛵 {r?.etaMins ?? "–"} min</div>
          <div className="text-[10px] uppercase tracking-wide text-zinc-500">solo order</div>
        </div>
        <div className="card p-3 text-center">
          <div className="text-lg font-bold text-white">₹{r?.costForTwo ?? "–"}</div>
          <div className="text-[10px] uppercase tracking-wide text-zinc-500">for two</div>
        </div>
      </div>

      {/* Menu controls */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-[180px]">
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={`Search in ${r?.name ?? "menu"}…`}
            className="w-full rounded-xl border border-line bg-surface px-4 py-2.5 text-sm text-zinc-100 placeholder-zinc-600 outline-none focus:border-swiggy/50"
          />
        </div>
        {(
          [
            ["Veg", veg, setVeg],
            ["Bestseller", bestOnly, setBestOnly],
            ["Under ₹150", budget, setBudget],
          ] as const
        ).map(([label, on, set]) => (
          <button
            key={label}
            onClick={() => set(!on)}
            className={`rounded-lg border px-2.5 py-1.5 text-[11px] font-bold transition ${
              on ? "border-swiggy/60 bg-swiggy/15 text-swiggy" : "border-line text-zinc-400 hover:text-zinc-200"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Menu */}
      <div className="card px-4 py-1 sm:px-5">
        <div className="border-b border-line py-3 text-[11px] font-bold uppercase tracking-wider text-zinc-500">
          {menu.length} items · every add is for a circle member
        </div>
        {menu.map((m) => (
          <DishRow key={m.id} restaurantId={r!.id} item={m} onOpen={setSheet} />
        ))}
        {menu.length === 0 && <div className="py-10 text-center text-sm text-zinc-500">Nothing matches those filters.</div>}
      </div>

      {/* Sticky cart bar */}
      {count > 0 && (
        <div className="fixed inset-x-0 bottom-[72px] z-40 px-4 lg:bottom-6">
          <Link href="/cart" className="mx-auto flex max-w-md items-center justify-between rounded-2xl bg-swiggy px-5 py-3.5 text-white shadow-[0_12px_32px_-8px_rgba(252,128,25,0.9)] transition hover:bg-swiggy-deep">
            <span className="text-sm font-bold">{count} item{count > 1 ? "s" : ""} in the circle cart</span>
            <span className="text-sm font-extrabold">View cart →</span>
          </Link>
        </div>
      )}

      <DishSheetView restaurantId={r?.id ?? ""} item={sheet} onClose={() => setSheet(null)} />

      <div className="pt-2">
        <Link href="/store">
          <Button variant="ghost">← All kitchens</Button>
        </Link>
      </div>
    </div>
  );
}

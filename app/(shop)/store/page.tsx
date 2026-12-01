"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { BatchBannerCard } from "@/components/chrome";
import { KitchenCard, CollectionCard } from "@/components/catalog";
import { Badge, Card, SectionTitle, Skeleton } from "@/components/ui";
import { useCart, useLive } from "@/lib/client";
import { CATEGORIES, COLLECTIONS } from "@/lib/data";
import type { Hub, Restaurant } from "@/lib/types";

export default function StorePage() {
  const { hubId } = useCart();
  const { data: catalog, loading } = useLive<{ hubs: Hub[]; restaurants: Restaurant[] }>("/api/catalog", 60000);
  const [vegOnly, setVegOnly] = useState(false);
  const [sort, setSort] = useState<"rating" | "eta" | "cost">("rating");

  const kitchens = useMemo(() => {
    let list = catalog?.restaurants ?? [];
    if (vegOnly) list = list.filter((r) => r.vegOnly);
    return [...list].sort((a, b) =>
      sort === "rating" ? b.rating - a.rating : sort === "eta" ? a.batchEtaMins - b.batchEtaMins : (a.costForTwo ?? 0) - (b.costForTwo ?? 0)
    );
  }, [catalog, vegOnly, sort]);

  const hub = catalog?.hubs.find((h) => h.id === hubId);

  return (
    <div className="space-y-7">
      <BatchBannerCard />

      {/* Categories rail */}
      <section>
        <SectionTitle>What&apos;s your circle craving?</SectionTitle>
        <div className="rail no-scrollbar -mx-1 px-1">
          {CATEGORIES.map((c) => (
            <Link key={c.id} href={`/search?q=${encodeURIComponent(c.label)}`} className="card card-hover flex w-[84px] flex-col items-center gap-1.5 p-3">
              <span className="text-2xl">{c.icon}</span>
              <span className="text-center text-[10px] font-semibold leading-tight text-zinc-300">{c.label}</span>
            </Link>
          ))}
        </div>
      </section>

      {/* Kitchens */}
      <section>
        <SectionTitle
          action={
            <div className="flex items-center gap-2">
              <button
                onClick={() => setVegOnly((v) => !v)}
                className={`rounded-lg border px-2.5 py-1 text-[11px] font-bold transition ${
                  vegOnly ? "border-emerald-500/60 bg-emerald-500/15 text-emerald-300" : "border-line text-zinc-400"
                }`}
              >
                Pure veg
              </button>
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value as typeof sort)}
                className="rounded-lg border border-line bg-surface px-2 py-1 text-[11px] font-semibold text-zinc-300 outline-none"
              >
                <option value="rating">Sort: rating</option>
                <option value="eta">Sort: batch speed</option>
                <option value="cost">Sort: cheapest</option>
              </select>
            </div>
          }
        >
          {loading ? "Kitchens" : `${kitchens.length} kitchens`} · batch delivery to {hub?.name ?? "your hub"}
        </SectionTitle>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {loading
            ? Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-64" />)
            : kitchens.map((r) => <KitchenCard key={r.id} r={r} />)}
        </div>
      </section>

      {/* Collections */}
      <section>
        <SectionTitle action={<Link href="/collections/bestsellers" className="text-xs font-semibold text-swiggy">View all →</Link>}>
          Curated for campus
        </SectionTitle>
        <div className="rail no-scrollbar -mx-1 px-1">
          {COLLECTIONS.map((c) => (
            <CollectionCard key={c.slug} c={c} />
          ))}
        </div>
      </section>

      <Card className="flex flex-wrap items-center justify-between gap-3 p-4">
        <div className="flex items-center gap-2">
          <Badge tone="orange">🚐 one batch</Badge>
          <span className="text-xs text-zinc-400">Every kitchen above cooks into the same van run — the more of you order, the lower the fee falls.</span>
        </div>
        <Link href="/circle" className="text-xs font-bold text-swiggy">Invite your circle →</Link>
      </Card>
    </div>
  );
}

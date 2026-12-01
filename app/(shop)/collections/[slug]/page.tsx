"use client";

import { useParams } from "next/navigation";
import Link from "next/link";
import { useState } from "react";
import { DishRow, DishSheetView } from "@/components/catalog";
import { Badge } from "@/components/ui";
import { COLLECTIONS, findCollection, itemsForCollection } from "@/lib/data";
import type { MenuItem } from "@/lib/types";

export default function CollectionPage() {
  const { slug } = useParams<{ slug: string }>();
  const c = findCollection(slug) ?? COLLECTIONS[0];
  const [sheet, setSheet] = useState<MenuItem | null>(null);

  const items = itemsForCollection(c.kind);

  return (
    <div className="space-y-5">
      <div className="card relative overflow-hidden">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={c.image} alt={c.title} className="h-40 w-full object-cover sm:h-52" />
        <div className="absolute inset-0 bg-gradient-to-t from-surface via-surface/60 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 p-5 sm:p-7">
          <Badge tone="orange">Collection</Badge>
          <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight text-white">{c.title}</h1>
          <p className="mt-1 text-sm text-zinc-400">{c.subtitle}</p>
        </div>
      </div>

      <div className="card px-4 py-1 sm:px-5">
        <div className="border-b border-line py-3 text-[11px] font-bold uppercase tracking-wider text-zinc-500">
          {items.length} dishes across the campus roster
        </div>
        {items.map((m) => (
          <DishRow key={m.restaurantId + m.id} restaurantId={m.restaurantId} item={m} onOpen={setSheet} />
        ))}
      </div>

      <div>
        <Link href="/store" className="text-xs font-bold text-swiggy">← All kitchens</Link>
      </div>
      <DishSheetView restaurantId={sheet ? items.find((i) => i.id === sheet.id)?.restaurantId ?? "" : ""} item={sheet} onClose={() => setSheet(null)} />
    </div>
  );
}

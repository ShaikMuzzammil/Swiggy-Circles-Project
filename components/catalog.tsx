"use client";

// ─── Catalogue components ────────────────────────────────────────────────────
// Kitchen cards, dish rows, the dish detail sheet and the signature group-cart
// interaction: "who is this for?" — every item is added for a circle member,
// which is what makes the cart shared.

import Link from "next/link";
import { useState } from "react";
import { useCart, useToast } from "@/lib/client";
import { inr } from "@/lib/fmt";
import type { Collection, MenuItem, Restaurant } from "@/lib/types";
import { Badge, DietDot, Sheet, Avatar } from "./ui";

export function KitchenCard({ r }: { r: Restaurant }) {
  return (
    <Link href={`/store/${r.id}`} className="card card-hover block overflow-hidden">
      <div className="relative h-36 overflow-hidden sm:h-40">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={r.image} alt={r.name} className="h-full w-full object-cover transition duration-300 hover:scale-105" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#141417] via-transparent to-transparent" />
        {r.offer && (
          <div className="absolute left-3 top-3 rounded-lg border border-swiggy/40 bg-bg/80 px-2.5 py-1 text-[11px] font-bold text-swiggy backdrop-blur">
            🎟 {r.offer}
          </div>
        )}
      </div>
      <div className="p-4">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="truncate font-bold text-zinc-100">{r.name}</div>
            <div className="mt-0.5 truncate text-xs text-zinc-500">
              {r.cuisines.join(" · ")} · {r.area}
            </div>
          </div>
          <div className="shrink-0 rounded-lg border border-line bg-surface2 px-2 py-1 text-right">
            <div className="text-xs font-bold text-emerald-300">★ {r.rating}</div>
            <div className="text-[9px] text-zinc-500">{(r.ratingCount / 1000).toFixed(1)}k</div>
          </div>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          {r.badge && <Badge tone="orange">{r.badge}</Badge>}
          {r.vegOnly && <Badge tone="mint">Pure veg</Badge>}
          <Badge>🚐 batch {r.batchEtaMins} min</Badge>
          <Badge>🛵 solo {r.etaMins} min</Badge>
        </div>
      </div>
    </Link>
  );
}

export function CollectionCard({ c }: { c: Collection }) {
  return (
    <Link href={`/collections/${c.slug}`} className="card card-hover relative block h-32 w-52 overflow-hidden">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={c.image} alt={c.title} className="absolute inset-0 h-full w-full object-cover" />
      <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-transparent" />
      <div className="absolute inset-x-0 bottom-0 p-3">
        <div className="text-sm font-bold text-white">{c.title}</div>
        <div className="mt-0.5 line-clamp-1 text-[11px] text-zinc-300">{c.subtitle}</div>
      </div>
    </Link>
  );
}

// ─── The shared-cart add flow ────────────────────────────────────────────────

export function AddButton({ restaurantId, item }: { restaurantId: string; itemId: string; item: MenuItem }) {
  const [pickerOpen, setPickerOpen] = useState(false);
  return (
    <>
      <button
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          if (item.soldOut) return;
          setPickerOpen(true);
        }}
        disabled={item.soldOut}
        className="rounded-xl border border-swiggy/50 bg-swiggy/10 px-5 py-2 text-sm font-extrabold uppercase tracking-wide text-swiggy transition hover:bg-swiggy hover:text-white disabled:opacity-40"
      >
        {item.soldOut ? "Sold out" : "Add +"}
      </button>
      <MemberPicker restaurantId={restaurantId} item={item} open={pickerOpen} onClose={() => setPickerOpen(false)} />
    </>
  );
}

export function MemberPicker({
  restaurantId,
  item,
  open,
  onClose,
}: {
  restaurantId: string;
  item: MenuItem;
  open: boolean;
  onClose: () => void;
}) {
  const { circle, addLine, lines } = useCart();
  const { push } = useToast();
  const yours = lines.find((l) => l.restaurantId === restaurantId && l.itemId === item.id && l.memberId === circle.members[0].id);

  const add = (memberId: string, name: string) => {
    addLine(restaurantId, item.id, memberId, 1);
    push(`Added ${item.name} for ${name}`, "ok");
    onClose();
  };

  return (
    <Sheet open={open} onClose={onClose} title="Who is this for?">
      <div className="mb-4 flex items-center gap-3 rounded-xl border border-line bg-surface2 p-3">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={item.image} alt={item.name} className="h-14 w-14 rounded-lg object-cover" />
        <div className="min-w-0">
          <div className="flex items-center gap-2 truncate text-sm font-bold text-white">
            <DietDot diet={item.diet} /> {item.name}
          </div>
          <div className="mt-0.5 text-xs text-zinc-500">
            {inr(item.price)} · serves {item.serves} · {item.prepMins} min prep
          </div>
        </div>
      </div>
      <div className="space-y-2">
        {circle.members.map((m) => (
          <button
            key={m.id}
            onClick={() => add(m.id, m.name)}
            className="flex w-full items-center gap-3 rounded-xl border border-line bg-surface2 p-3 text-left transition hover:border-swiggy/50"
          >
            <Avatar name={m.name} tint={m.tint} />
            <div className="min-w-0 flex-1">
              <div className="truncate text-sm font-semibold text-zinc-100">
                {m.name} {m.isYou && <span className="text-xs font-normal text-zinc-500">(you)</span>}
              </div>
              <div className="text-xs text-zinc-500">Room {m.room}</div>
            </div>
            <span className="text-swiggy">＋</span>
          </button>
        ))}
      </div>
      {yours && (
        <button
          onClick={() => addLine(restaurantId, item.id, circle.members[0].id, (yours?.qty ?? 0) + 1)}
          className="mt-3 w-full rounded-xl border border-line bg-surface2 p-2.5 text-xs font-semibold text-zinc-400 hover:text-white"
        >
          + one more for {circle.members[0].name}
        </button>
      )}
    </Sheet>
  );
}

// ─── Dish row (kitchen menu) ─────────────────────────────────────────────────

export function DishRow({ restaurantId, item, onOpen }: { restaurantId: string; item: MenuItem; onOpen: (i: MenuItem) => void }) {
  return (
    <div className={`flex gap-3 border-b border-line/60 py-4 pr-1 last:border-0 ${item.soldOut ? "opacity-50" : ""}`}>
      <div className="min-w-0 flex-1 cursor-pointer" onClick={() => !item.soldOut && onOpen(item)}>
        <div className="flex items-center gap-2 text-[15px] font-semibold text-zinc-100">
          <DietDot diet={item.diet} />
          <span className="truncate">{item.name}</span>
          {item.bestseller && <span className="shrink-0 text-[10px] font-bold text-amber-400">★ Bestseller</span>}
        </div>
        <div className="mt-1 flex items-center gap-2 text-sm">
          <span className="stat-num font-bold text-zinc-200">{inr(item.price)}</span>
          {item.mrp && <span className="text-xs text-zinc-500 line-through">{inr(item.mrp)}</span>}
          {item.rating && <span className="text-xs font-semibold text-emerald-300">★ {item.rating}</span>}
        </div>
        <div className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-zinc-500">{item.desc}</div>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {item.calories && <Badge>{item.calories} kcal</Badge>}
          {item.spicy ? <Badge tone="red">{"🌶".repeat(item.spicy)} spicy</Badge> : null}
          {(item.serves ?? 1) > 1 && <Badge tone="sky">serves {item.serves}</Badge>}
        </div>
      </div>
      <div className="flex w-24 shrink-0 flex-col items-end gap-2 sm:w-28">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={item.image}
          alt={item.name}
          onClick={() => !item.soldOut && onOpen(item)}
          className="h-24 w-24 cursor-pointer rounded-xl object-cover sm:h-26 sm:w-26"
        />
        <AddButton restaurantId={restaurantId} itemId={item.id} item={item} />
      </div>
    </div>
  );
}

// ─── Dish detail sheet ───────────────────────────────────────────────────────

export function DishSheetView({ restaurantId, item, onClose }: { restaurantId: string; item: MenuItem | null; onClose: () => void }) {
  const { circle, addLine, lines } = useCart();
  const { push } = useToast();
  if (!item) return null;

  const pairings = PAIRING_HINTS[item.id] ?? [];

  return (
    <Sheet open={!!item} onClose={onClose} title={item.name}>
      <div className="relative mb-4 overflow-hidden rounded-xl">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={item.image} alt={item.name} className="h-44 w-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent" />
        <div className="absolute bottom-3 left-3 flex gap-1.5">
          <Badge tone="orange">{item.prepMins} min prep</Badge>
          {item.bestseller && <Badge tone="amber">★ Bestseller</Badge>}
        </div>
      </div>

      <div className="flex items-center gap-2 text-lg font-bold text-white">
        <DietDot diet={item.diet} /> {inr(item.price)}
        {item.mrp && <span className="text-sm font-normal text-zinc-500 line-through">{inr(item.mrp)}</span>}
      </div>
      <p className="mt-2 text-sm leading-relaxed text-zinc-400">{item.desc}</p>

      <div className="mt-4 grid grid-cols-3 gap-2">
        {item.calories && (
          <div className="rounded-xl border border-line bg-surface2 p-2.5 text-center">
            <div className="stat-num text-sm font-bold text-white">{item.calories}</div>
            <div className="text-[10px] uppercase tracking-wide text-zinc-500">kcal</div>
          </div>
        )}
        <div className="rounded-xl border border-line bg-surface2 p-2.5 text-center">
          <div className="text-sm font-bold text-white">Serves {item.serves}</div>
          <div className="text-[10px] uppercase tracking-wide text-zinc-500">per pack</div>
        </div>
        <div className="rounded-xl border border-line bg-surface2 p-2.5 text-center">
          <div className="text-sm font-bold text-white">{item.spicy ? `${"🌶".repeat(item.spicy)}` : "Mild"}</div>
          <div className="text-[10px] uppercase tracking-wide text-zinc-500">spice</div>
        </div>
      </div>

      {pairings.length > 0 && (
        <div className="mt-4">
          <div className="mb-2 text-[11px] font-bold uppercase tracking-wider text-zinc-500">Circles pairs this with</div>
          <div className="flex flex-wrap gap-1.5">
            {pairings.map((p) => (
              <Badge key={p} tone="sky">
                {p}
              </Badge>
            ))}
          </div>
        </div>
      )}

      <div className="mt-5 border-t border-line pt-4">
        <div className="mb-2 text-[11px] font-bold uppercase tracking-wider text-zinc-500">Add for</div>
        <div className="flex flex-wrap gap-2">
          {circle.members.map((m) => {
            const existing = lines.find((l) => l.restaurantId === restaurantId && l.itemId === item.id && l.memberId === m.id);
            return (
              <button
                key={m.id}
                onClick={() => {
                  addLine(restaurantId, item.id, m.id, (existing?.qty ?? 0) + 1);
                  push(existing ? `One more for ${m.name}` : `Added for ${m.name}`, "ok");
                }}
                className="flex items-center gap-2 rounded-xl border border-line bg-surface2 px-3 py-2 text-xs font-semibold text-zinc-200 transition hover:border-swiggy/60 hover:text-white"
              >
                <Avatar name={m.name} tint={m.tint} size={22} />
                {m.name.split(" ")[0]}
                {existing && <span className="stat-num rounded-full bg-swiggy px-1.5 text-[10px] font-bold text-white">{existing.qty}</span>}
              </button>
            );
          })}
        </div>
      </div>
    </Sheet>
  );
}

const PAIRING_HINTS: Record<string, string[]> = {
  r1m1: ["Raita + Salan", "Double ka Meetha"],
  r1m2: ["Raita + Salan", "Neer Mor"],
  r3m1: ["Peri Peri Fries", "Cold Coffee Shake"],
  r2m1: ["Filter Coffee", "Ghee Podi Dosa"],
  r6m2: ["Garlic Breadsticks", "Cheesy Dip"],
  r9m1: ["Garlic Naan", "Jeera Rice"],
  r9m2: ["Garlic Naan", "Sweet Lassi"],
  r8m1: ["Schezwan Chutney", "Momo + Coke combo"],
  r5m1: ["Pepper Chicken", "Neer Mor"],
  r12m2: ["Thick Cold Coffee"],
};

"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useCircle } from "@/lib/store";
import { RESTAURANTS } from "@/lib/data";
import { inr } from "@/lib/format";
import { Avatar, DietDot } from "@/components/ui";
import { QtyStepper } from "@/components/DishCard";
import type { MenuItem } from "@/lib/types";

export function DishSheet({
  open,
  onClose,
  restaurantId,
  item,
}: {
  open: boolean;
  onClose: () => void;
  restaurantId: string;
  item: MenuItem | null;
}) {
  const { add, activeMember, setActiveMember, circle, favourites, toggleFav, qtyOf } = useCircle();
  const [qty, setQty] = useState(1);

  useEffect(() => {
    if (!open) return;
    setQty(1);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  const restaurant = RESTAURANTS.find((r) => r.id === restaurantId);
  const already = item ? qtyOf(restaurantId, item.id) : 0;
  const max = item?.maxQty ?? 6;

  const pairs = useMemo(() => {
    if (!restaurant || !item) return [];
    return restaurant.menu.filter((m) => m.id !== item.id && m.price <= 300).slice(0, 3);
  }, [restaurant, item]);

  if (!open || !item || !restaurant) return null;

  const favKey = `${restaurantId}:${item.id}`;
  const isFav = favourites.includes(favKey);

  return (
    <div className="fixed inset-0 z-[95] flex items-end justify-center bg-black/72 backdrop-blur-sm sm:items-center sm:px-4" onClick={onClose}>
      <div
        className="sheet-in relative flex max-h-[92vh] w-full max-w-[540px] flex-col overflow-hidden rounded-t-3xl border border-white/10 bg-[#101117] shadow-[0_-20px_80px_rgba(0,0,0,0.8)] sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="relative h-[210px] shrink-0 overflow-hidden bg-white/5">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={item.image} alt={item.name} className="h-full w-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#101117] via-[#101117]/20 to-transparent" />
          <button
            onClick={onClose}
            aria-label="Close"
            className="absolute right-3 top-3 grid h-8 w-8 place-items-center rounded-full border border-white/20 bg-black/50 text-[13px] text-white backdrop-blur hover:bg-black/70"
          >
            ✕
          </button>
          <button
            onClick={() => toggleFav(restaurantId, item.id)}
            aria-label="Save dish"
            className={`absolute left-3 top-3 grid h-8 w-8 place-items-center rounded-full border backdrop-blur ${
              isFav ? "border-[var(--color-rose)]/60 bg-[var(--color-rose)]/25 text-[var(--color-rose)]" : "border-white/20 bg-black/50 text-white/80"
            }`}
          >
            {isFav ? "♥" : "♡"}
          </button>
          {item.bestseller && (
            <span className="absolute bottom-3 left-4 rounded-full bg-[var(--color-brand)] px-2.5 py-1 text-[9.5px] font-bold uppercase tracking-[0.1em] text-black">
              ★ Bestseller
            </span>
          )}
        </div>

        <div className="no-scrollbar min-h-0 flex-1 overflow-y-auto px-5 pb-4">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <DietDot diet={item.diet} />
                <span className="text-[10px] uppercase tracking-[0.14em] text-[var(--color-faint)]">{restaurant.name}</span>
              </div>
              <h2 className="mt-1 text-[20px] font-bold leading-tight tracking-[-0.03em]">{item.name}</h2>
            </div>
            {item.rating && (
              <span className="mt-1 flex shrink-0 items-center gap-1 rounded-lg bg-[var(--color-mint)]/12 px-2 py-1 text-[11px] font-bold text-[var(--color-mint)]">
                ★ {item.rating}
              </span>
            )}
          </div>

          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[var(--color-soft)]">
            <span className="tabular text-[16px] font-bold text-white">{inr(item.price)}</span>
            {item.mrp && item.mrp > item.price && (
              <span className="tabular text-[11.5px] line-through">{inr(item.mrp)}</span>
            )}
            {item.calories && <span>{item.calories} kcal</span>}
            <span>{item.prepMins} min prep</span>
            {item.serves > 1 && <span>serves {item.serves}</span>}
            {item.spicy === 2 && <span className="text-[var(--color-rose)]">🌶️ spicy</span>}
          </div>

          <p className="mt-3 text-[12.5px] leading-relaxed text-[var(--color-soft)]">{item.desc}</p>

          <div className="mt-3 flex flex-wrap gap-1.5">
            {(item.tags ?? []).map((t) => (
              <span key={t} className="pill !py-0.5 !text-[9.5px] capitalize">
                {t}
              </span>
            ))}
            <span className="pill !py-0.5 !text-[9.5px]">circle batch item</span>
          </div>

          <div className="mt-4 rounded-2xl border border-white/8 bg-white/3 p-3">
            <div className="flex items-center justify-between">
              <p className="text-[11px] font-semibold">Who is this for?</p>
              <Link href="/circle" className="text-[10px] text-[var(--color-brand2)] hover:underline">
                Manage circle
              </Link>
            </div>
            <div className="no-scrollbar mt-2 flex gap-1.5 overflow-x-auto pb-1">
              {circle.members.map((m) => (
                <button
                  key={m.id}
                  onClick={() => setActiveMember(m.id)}
                  className={`flex shrink-0 items-center gap-1.5 rounded-full border px-2 py-1 text-[11px] transition ${
                    activeMember === m.id
                      ? "border-[var(--color-brand)]/60 bg-[var(--color-brand)]/14 text-white"
                      : "border-white/10 bg-white/3 text-[var(--color-soft)] hover:border-white/25"
                  }`}
                >
                  <Avatar initials={m.initials} tint={m.tint} size={18} />
                  {m.name.split(" ")[0]}
                </button>
              ))}
            </div>
            {already > 0 && (
              <p className="mt-1 text-[10px] text-[var(--color-mint)]">
                Already {already} in the cart for {circle.members.find((m) => m.id === activeMember)?.name.split(" ")[0]}
              </p>
            )}
          </div>

          {item.id === "r1m1" || item.tags?.includes("combo") ? (
            <p className="mt-3 rounded-xl border border-[var(--color-mint)]/20 bg-[var(--color-mint)]/6 px-3 py-2 text-[10.5px] leading-relaxed text-[var(--color-mint)]">
              This dish is a circle favourite — when 4+ people order it, the batch fee drops to ₹9.
            </p>
          ) : null}

          {pairs.length > 0 && (
            <div className="mt-4">
              <p className="text-[10px] uppercase tracking-[0.16em] text-[var(--color-faint)]">Goes well with</p>
              <div className="mt-2 space-y-1.5">
                {pairs.slice(0, 2).map((p) => (
                  <div key={p.id} className="flex items-center gap-2 text-[11.5px]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={p.image} alt="" className="h-8 w-8 rounded-md object-cover" />
                    <span className="min-w-0 flex-1 truncate">{p.name}</span>
                    <span className="tabular text-[11px] text-[var(--color-soft)]">{inr(p.price)}</span>
                    <button
                      onClick={() => {
                        add(activeMember, restaurantId, p.id);
                        onClose();
                      }}
                      className="rounded-md border border-white/15 px-2 py-0.5 text-[10px] font-semibold text-[var(--color-brand2)]"
                    >
                      ADD
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="shrink-0 border-t border-white/8 bg-[#0d0e14] px-5 py-3">
          <div className="flex items-center justify-between gap-3">
            <div className="flex flex-col">
              <QtyStepper qty={qty} max={max} onChange={setQty} size="md" />
              <span className="mt-1 text-[9.5px] text-[var(--color-faint)]">
                max {max} per person · {already} in cart
              </span>
            </div>
            <button
              onClick={() => {
                add(activeMember, restaurantId, item.id, qty);
                onClose();
              }}
              disabled={item.soldOut}
              className="btn btn-primary flex-1 !justify-between !px-4"
            >
              <span>{item.soldOut ? "Sold out" : "Add to circle"}</span>
              <span className="tabular">{inr(item.price * qty)}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

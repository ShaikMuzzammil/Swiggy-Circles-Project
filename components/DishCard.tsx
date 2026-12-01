"use client";

import { useCircle } from "@/lib/store";
import { inr } from "@/lib/format";
import { DietDot } from "@/components/ui";
import type { MenuItem } from "@/lib/types";

export function QtyStepper({
  qty,
  max,
  onChange,
  size = "md",
}: {
  qty: number;
  max: number;
  onChange: (n: number) => void;
  size?: "sm" | "md";
}) {
  const h = size === "sm" ? "h-7" : "h-8";
  return (
    <div className={`flex items-center overflow-hidden rounded-lg border border-[var(--color-brand)]/55 bg-[var(--color-brand)]/12 ${h}`}>
      <button
        aria-label="Decrease quantity"
        onClick={() => onChange(qty - 1)}
        className="grid h-full w-7 place-items-center text-[13px] text-[var(--color-brand2)] transition hover:bg-[var(--color-brand)]/20"
      >
        −
      </button>
      <span className="tabular w-5 text-center text-[11.5px] font-bold text-white">{qty}</span>
      <button
        aria-label="Increase quantity"
        onClick={() => onChange(Math.min(max, qty + 1))}
        disabled={qty >= max}
        className="grid h-full w-7 place-items-center text-[13px] text-[var(--color-brand2)] transition hover:bg-[var(--color-brand)]/20 disabled:opacity-30"
      >
        +
      </button>
    </div>
  );
}

export function DishCard({
  item,
  restaurantId,
  restaurantName,
  layout = "row",
  onOpen,
}: {
  item: MenuItem;
  restaurantId: string;
  restaurantName: string;
  layout?: "row" | "grid";
  onOpen?: () => void;
}) {
  const { add, setQty, activeMember, qtyOf } = useCircle();
  const qty = qtyOf(restaurantId, item.id);
  const key = `${restaurantId}::${item.id}::${activeMember}`;
  const max = item.maxQty ?? 6;
  const discount = item.mrp && item.mrp > item.price ? Math.round(((item.mrp - item.price) / item.mrp) * 100) : 0;

  const control =
    qty === 0 ? (
      <button
        onClick={(e) => {
          e.stopPropagation();
          add(activeMember, restaurantId, item.id);
        }}
        disabled={item.soldOut}
        className="rounded-lg border border-white/15 bg-[#14151c] px-4 py-1.5 text-[11.5px] font-bold tracking-[0.02em] text-[var(--color-brand2)] shadow-[0_6px_18px_-8px_rgba(0,0,0,0.9)] transition hover:border-[var(--color-brand)]/60 hover:bg-[#1b1c25] disabled:opacity-40"
      >
        {item.soldOut ? "SOLD OUT" : "ADD"}
      </button>
    ) : (
      <QtyStepper qty={qty} max={max} onChange={(n) => setQty(key, n)} />
    );

  if (layout === "grid") {
    return (
      <button
        onClick={onOpen}
        className="group relative flex h-full flex-col overflow-hidden rounded-2xl border border-white/8 bg-[#101117] text-left transition hover:-translate-y-0.5 hover:border-white/20"
      >
        <div className="relative aspect-[4/3] w-full overflow-hidden bg-white/4">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={item.image}
            alt={item.name}
            loading="lazy"
            className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.04]"
          />
          <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#101117] to-transparent" />
          {item.bestseller && (
            <span className="absolute left-2 top-2 rounded-md bg-[#0b0c11]/85 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-[0.1em] text-[var(--color-brand2)] backdrop-blur">
              ★ Bestseller
            </span>
          )}
          {discount > 0 && (
            <span className="absolute right-2 top-2 rounded-md bg-[var(--color-mint)] px-1.5 py-0.5 text-[9.5px] font-bold text-[#04120c]">
              {discount}% off
            </span>
          )}
          <div className="absolute bottom-2 right-2">{control}</div>
        </div>
        <div className="flex flex-1 flex-col p-3">
          <div className="flex items-start gap-1.5">
            <DietDot diet={item.diet} />
            <h3 className="line-clamp-1 text-[12.5px] font-semibold leading-snug">{item.name}</h3>
          </div>
          <p className="mt-1 line-clamp-2 text-[10.5px] leading-snug text-[var(--color-faint)]">{item.desc}</p>
          <div className="mt-auto flex items-center gap-2 pt-2">
            <span className="tabular text-[12.5px] font-bold">{inr(item.price)}</span>
            {item.mrp && item.mrp > item.price && (
              <span className="tabular text-[10.5px] text-[var(--color-faint)] line-through">{inr(item.mrp)}</span>
            )}
            {item.rating && <span className="ml-auto text-[10px] font-semibold text-[var(--color-brand2)]">★ {item.rating}</span>}
          </div>
        </div>
      </button>
    );
  }

  return (
    <div className="group flex gap-3.5 border-b border-white/6 px-1 py-4 last:border-0">
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-1.5">
          <DietDot diet={item.diet} />
          {item.bestseller && (
            <span className="rounded bg-[var(--color-brand)]/14 px-1.5 py-0.5 text-[8.5px] font-bold uppercase tracking-[0.08em] text-[var(--color-brand2)]">
              ★ Bestseller
            </span>
          )}
          {item.tags?.includes("high protein") && (
            <span className="rounded bg-[var(--color-mint)]/10 px-1.5 py-0.5 text-[8.5px] font-bold uppercase tracking-[0.08em] text-[var(--color-mint)]">
              High protein
            </span>
          )}
        </div>
        <button onClick={onOpen} className="mt-1 text-left">
          <h3 className="text-[13.5px] font-semibold leading-snug hover:text-[var(--color-brand2)]">{item.name}</h3>
        </button>
        <div className="mt-1 flex items-center gap-2 text-[11px]">
          <span className="tabular font-bold">{inr(item.price)}</span>
          {item.mrp && item.mrp > item.price && (
            <span className="tabular text-[10.5px] text-[var(--color-faint)] line-through">{inr(item.mrp)}</span>
          )}
          {item.rating && (
            <span className="flex items-center gap-0.5 text-[10.5px] font-semibold text-[var(--color-mint)]">
              <span className="text-[8px]">★</span>
              {item.rating}
            </span>
          )}
          {item.calories && <span className="text-[10px] text-[var(--color-faint)]">{item.calories} kcal</span>}
        </div>
        <p className="mt-1.5 line-clamp-2 text-[11px] leading-relaxed text-[var(--color-soft)]">{item.desc}</p>
        <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[9.5px] text-[var(--color-faint)]">
          {item.spicy === 2 && <span className="text-[var(--color-rose)]">🌶️ spicy</span>}
          {item.spicy === 1 && <span>🌶️ mild</span>}
          <span>· {item.prepMins} min</span>
          {item.serves > 1 && <span>· serves {item.serves}</span>}
          {qty >= max && <span className="text-[var(--color-brand2)]">· max {max} per person</span>}
        </div>
      </div>

      <div className="relative w-[126px] shrink-0">
        <button onClick={onOpen} className="block h-[112px] w-full overflow-hidden rounded-xl bg-white/4">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={item.image}
            alt={`${item.name} from ${restaurantName}`}
            loading="lazy"
            className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.05]"
          />
        </button>
        <div className="absolute inset-x-0 -bottom-2 flex justify-center">{control}</div>
      </div>
    </div>
  );
}

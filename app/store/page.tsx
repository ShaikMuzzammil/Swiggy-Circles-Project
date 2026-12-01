"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { useCircle } from "@/lib/store";
import { CATEGORIES, COLLECTIONS, RESTAURANTS, itemsForCollection, restaurantForCategory } from "@/lib/data";
import { CollectionCard, RestaurantCard } from "@/components/RestaurantCard";
import { DishCard } from "@/components/DishCard";
import { DishSheet } from "@/components/DishSheet";
import { inr } from "@/lib/format";
import type { MenuItem } from "@/lib/types";

const SORTS = [
  { id: "recommended", label: "Recommended" },
  { id: "rating", label: "Rating" },
  { id: "eta", label: "Fastest batch" },
  { id: "price", label: "Cost for two" },
] as const;

export default function StorePage() {
  const router = useRouter();
  const { circle, quote, lines, activeMember } = useCircle();
  const [q, setQ] = useState("");
  const [vegOnly, setVegOnly] = useState(false);
  const [category, setCategory] = useState<string | null>(null);
  const [sort, setSort] = useState<(typeof SORTS)[number]["id"]>("recommended");
  const [sheet, setSheet] = useState<{ restaurantId: string; item: MenuItem } | null>(null);

  const bestsellers = useMemo(() => itemsForCollection("bestseller").slice(0, 8), []);

  const restaurants = useMemo(() => {
    let list = category ? restaurantForCategory(category) : [...RESTAURANTS];
    if (vegOnly) list = list.filter((r) => r.vegOnly || r.menu.some((m) => m.diet === "veg"));
    if (q.trim()) {
      const needle = q.toLowerCase();
      list = list.filter(
        (r) =>
          r.name.toLowerCase().includes(needle) ||
          r.cuisines.join(" ").toLowerCase().includes(needle) ||
          r.menu.some((m) => m.name.toLowerCase().includes(needle))
      );
    }
    switch (sort) {
      case "rating":
        return list.sort((a, b) => b.rating - a.rating);
      case "eta":
        return list.sort((a, b) => a.batchEtaMins - b.batchEtaMins);
      case "price":
        return list.sort((a, b) => (a.costForTwo ?? 0) - (b.costForTwo ?? 0));
      default:
        return list.sort((a, b) => b.ratingCount / 1000 - a.ratingCount / 1000);
    }
  }, [category, vegOnly, q, sort]);

  const myMember = circle.members.find((m) => m.id === activeMember);

  return (
    <div className="mx-auto w-full max-w-[1240px] px-4 pb-24 pt-5 sm:px-6">
      {/* delivery header */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[var(--color-brand2)]">Delivering to</p>
          <div className="mt-0.5 flex items-center gap-1.5">
            <p className="text-[14px] font-semibold">{circle.dropPoint.split("—")[0]}</p>
            <span className="pill !py-0 !text-[9.5px]">{circle.members.length} in circle</span>
            <Link href="/circle" className="text-[10.5px] text-[var(--color-soft)] underline-offset-2 hover:underline">
              change
            </Link>
          </div>
          <p className="mt-0.5 text-[10.5px] text-[var(--color-faint)]">
            Campus batch arrives {new Date(circle.window.arriveISO).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" })} · cut-off{" "}
            {new Date(circle.window.cutoffISO).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" })}
          </p>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            router.push(`/search?q=${encodeURIComponent(q)}`);
          }}
          className="ml-auto flex w-full max-w-[430px] items-center gap-2 rounded-full border border-white/10 bg-white/4 px-4 py-2 focus-within:border-[var(--color-brand)]/50"
        >
          <span className="text-[13px] text-[var(--color-faint)]">⌕</span>
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search dishes, kitchens, cuisines…"
            className="w-full bg-transparent text-[12.5px] outline-none placeholder:text-[var(--color-faint)]"
          />
          {q ? (
            <button type="button" onClick={() => setQ("")} className="text-[11px] text-[var(--color-faint)]">
              ✕
            </button>
          ) : (
            <kbd className="mono hidden rounded border border-white/12 px-1.5 py-0.5 text-[9px] text-[var(--color-faint)] sm:block">⌘K</kbd>
          )}
        </form>
      </div>

      {/* hero */}
      <section className="relative mt-5 overflow-hidden rounded-3xl border border-white/8">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/food/hero-spread.jpg" alt="" className="absolute inset-0 h-full w-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#07070a] via-[#07070a]/85 to-[#07070a]/20" />
        <div className="relative grid gap-6 px-6 py-8 sm:px-9 sm:py-10 lg:grid-cols-[1.1fr_0.9fr] lg:items-center">
          <div>
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="pill pill-brand">Tonight on campus</span>
              <span className="pill pill-mint">
                <span className="live-dot" /> {circle.members.length - 1} floor-mates already in
              </span>
            </div>
            <h1 className="display mt-4 max-w-[560px] text-[clamp(2rem,4.2vw,3.35rem)]">
              Dinner for the floor,
              <br />
              <span className="gradient-text">not one phone at a time.</span>
            </h1>
            <p className="mt-3 max-w-[470px] text-[12.5px] leading-relaxed text-[var(--color-soft)]">
              Order from any kitchen, add it to one shared cart, and let the circle fee ladder do the rest. One rider,
              one drop point, one split bill.
            </p>
            <div className="mt-5 flex flex-wrap gap-2">
              <button onClick={() => document.getElementById("kitchens")?.scrollIntoView({ behavior: "smooth" })} className="btn btn-primary">
                Browse kitchens →
              </button>
              <Link href="/circle" className="btn btn-ghost">
                Invite floor-mates
              </Link>
            </div>
            <div className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-[10.5px] text-white/65">
              <span>₹{quote.deliveryFee} batch fee for {Math.max(1, quote.headcount || circle.members.length)} people</span>
              <span>·</span>
              <span>{inr(quote.soloComparison.saved)} saved vs solo</span>
              <span>·</span>
              <span>MCP-backed menu cache</span>
            </div>
          </div>

          <div className="hidden justify-self-end lg:block">
            <div className="panel w-[268px] p-4">
              <div className="flex items-center justify-between">
                <p className="text-[11px] font-semibold">Your circle cart</p>
                <span className="mono text-[9.5px] text-[var(--color-faint)]">{lines.length} lines</span>
              </div>
              <div className="mt-2.5 flex items-center gap-2">
                <div className="flex">
                  {circle.members.slice(0, 4).map((m, i) => (
                    <span
                      key={m.id}
                      className="grid h-6 w-6 place-items-center rounded-full border-2 border-[#101117] text-[9px] font-bold text-white"
                      style={{ background: m.tint, marginLeft: i ? -8 : 0 }}
                    >
                      {m.initials}
                    </span>
                  ))}
                </div>
                <p className="text-[10.5px] text-[var(--color-soft)]">{circle.name}</p>
              </div>
              <div className="mt-3 space-y-1.5 border-t border-white/8 pt-2.5 text-[11px]">
                <div className="flex justify-between">
                  <span className="text-[var(--color-soft)]">Basket</span>
                  <span className="tabular font-semibold">{inr(quote.itemTotal)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[var(--color-soft)]">Batch delivery</span>
                  <span className="tabular font-semibold text-[var(--color-mint)]">{inr(quote.deliveryFee)}</span>
                </div>
                <div className="flex justify-between border-t border-white/6 pt-1.5">
                  <span className="font-semibold">Total</span>
                  <span className="tabular font-bold">{inr(quote.total)}</span>
                </div>
              </div>
              <Link href="/checkout" className="btn btn-primary mt-3 w-full !py-2 !text-[12px]">
                {quote.uniqueItems ? "Review & split" : "Build the cart"}
              </Link>
              <p className="mt-1.5 text-center text-[9.5px] text-[var(--color-faint)]">
                Adding as {myMember?.name.split(" ")[0]} · switch anytime
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* categories */}
      <section className="mt-6">
        <div className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
          <button
            onClick={() => setCategory(null)}
            className={`flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-2 text-[11.5px] font-medium transition ${
              category === null ? "border-[var(--color-brand)]/60 bg-[var(--color-brand)]/14 text-white" : "border-white/10 bg-white/3 text-[var(--color-soft)] hover:border-white/25"
            }`}
          >
            🍽️ All
          </button>
          {CATEGORIES.map((c) => (
            <button
              key={c.id}
              onClick={() => setCategory(category === c.id ? null : c.id)}
              className={`flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-2 text-[11.5px] font-medium transition ${
                category === c.id ? "border-[var(--color-brand)]/60 bg-[var(--color-brand)]/14 text-white" : "border-white/10 bg-white/3 text-[var(--color-soft)] hover:border-white/25"
              }`}
            >
              <span>{c.icon}</span>
              {c.label}
            </button>
          ))}
        </div>
      </section>

      {/* collections */}
      <section className="mt-7">
        <div className="mb-3 flex items-end justify-between">
          <div>
            <h2 className="text-[19px] font-bold tracking-[-0.03em]">Built for a hostel floor</h2>
            <p className="text-[11px] text-[var(--color-faint)]">Curated rails from the 214-student campus survey</p>
          </div>
          <Link href="/search" className="text-[11px] text-[var(--color-soft)] hover:text-white">
            Explore all →
          </Link>
        </div>
        <div className="no-scrollbar -mx-1 flex gap-3 overflow-x-auto px-1 pb-2">
          {COLLECTIONS.map((c) => (
            <CollectionCard key={c.slug} href={`/collections/${c.slug}`} title={c.title} subtitle={c.subtitle} image={c.image} />
          ))}
        </div>
      </section>

      {/* bestsellers */}
      <section className="mt-7">
        <div className="mb-3 flex items-end justify-between">
          <div>
            <h2 className="text-[19px] font-bold tracking-[-0.03em]">Bestsellers your circle keeps reordering</h2>
            <p className="text-[11px] text-[var(--color-faint)]">Tap a dish for portions, prep time and who it is for</p>
          </div>
          <Link href="/collections/bestsellers" className="text-[11px] text-[var(--color-soft)] hover:text-white">
            View all {itemsForCollection("bestseller").length} →
          </Link>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {bestsellers.map((d) => (
            <DishCard
              key={`${d.restaurantId}-${d.id}`}
              item={d}
              restaurantId={d.restaurantId}
              restaurantName={d.restaurantName}
              layout="grid"
              onOpen={() => setSheet({ restaurantId: d.restaurantId, item: d })}
            />
          ))}
        </div>
      </section>

      {/* kitchens */}
      <section id="kitchens" className="mt-9 scroll-mt-24">
        <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-[19px] font-bold tracking-[-0.03em]">
              {category ? CATEGORIES.find((c) => c.id === category)?.label : "All kitchens"} near campus
            </h2>
            <p className="text-[11px] text-[var(--color-faint)]">
              {restaurants.length} kitchens · menus cached through Swiggy MCP · batch ETAs shown
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              onClick={() => setVegOnly((v) => !v)}
              className={`flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10.5px] transition ${
                vegOnly ? "border-[var(--color-mint)]/50 bg-[var(--color-mint)]/12 text-[var(--color-mint)]" : "border-white/10 text-[var(--color-soft)]"
              }`}
            >
              <span className={`h-3 w-3 rounded-[3px] border ${vegOnly ? "border-[var(--color-mint)]" : "border-white/30"} grid place-items-center`}>
                {vegOnly && <span className="h-1 w-1 rounded-full bg-[var(--color-mint)]" />}
              </span>
              Pure veg
            </button>
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value as (typeof SORTS)[number]["id"])}
              className="rounded-full border border-white/10 bg-white/4 px-2.5 py-1 text-[10.5px] text-[var(--color-soft)] outline-none"
            >
              {SORTS.map((s) => (
                <option key={s.id} value={s.id} className="bg-[#14151c]">
                  Sort: {s.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {restaurants.map((r, i) => (
            <RestaurantCard key={r.id} restaurant={r} delay={i * 35} />
          ))}
        </div>
        {restaurants.length === 0 && (
          <div className="panel p-10 text-center">
            <p className="text-[13px] font-semibold">No kitchen matches that.</p>
            <p className="mt-1 text-[11.5px] text-[var(--color-soft)]">Try clearing the category or searching for biryani.</p>
            <button
              onClick={() => {
                setQ("");
                setCategory(null);
                setVegOnly(false);
              }}
              className="btn btn-ghost btn-sm mt-4"
            >
              Reset filters
            </button>
          </div>
        )}
      </section>

      {/* trust strip */}
      <section className="mt-8 grid gap-3 sm:grid-cols-3">
        {[
          { t: "One rider, one drop", d: "Every order in the circle lands at the same counter, at the same time.", i: "🛵" },
          { t: "Fee falls as the circle grows", d: "₹24 base → ₹9 once four people and eight dishes are in.", i: "📉" },
          { t: "Nobody fronts the bill", d: "Each member authorises their own UPI share before dispatch.", i: "🔐" },
        ].map((x) => (
          <div key={x.t} className="panel p-4">
            <span className="text-[18px]">{x.i}</span>
            <p className="mt-2 text-[12.5px] font-semibold">{x.t}</p>
            <p className="mt-1 text-[10.5px] leading-relaxed text-[var(--color-soft)]">{x.d}</p>
          </div>
        ))}
      </section>

      <DishSheet open={!!sheet} onClose={() => setSheet(null)} restaurantId={sheet?.restaurantId ?? "r1"} item={sheet?.item ?? null} />
    </div>
  );
}

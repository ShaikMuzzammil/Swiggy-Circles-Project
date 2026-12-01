"use client";

// Universal search: dishes, kitchens, and quick page links. Debounced,
// trending chips, recent searches in localStorage, ⌘K hint.

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import { Badge, DietDot, Empty, Skeleton } from "@/components/ui";
import { api } from "@/lib/client";
import type { SearchHit } from "@/lib/data";

const TRENDING = ["Biryani", "Momos", "Under ₹150", "Late night", "Protein bowl", "Chai", "Pizza"];

interface RecentStore {
  recent: string[];
}

function SearchInner() {
  const params = useSearchParams();
  const router = useRouter();
  const [q, setQ] = useState(params.get("q") ?? "");
  const [hits, setHits] = useState<SearchHit[] | null>(null);
  const [tab, setTab] = useState<"all" | "dish" | "restaurant">("all");
  const [recent, setRecent] = useState<string[]>([]);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    try {
      setRecent(JSON.parse(localStorage.getItem("circles.recent") ?? "[]") as string[]);
    } catch {}
  }, []);

  useEffect(() => {
    if (timer.current) clearTimeout(timer.current);
    if (!q.trim()) {
      setHits(null);
      return;
    }
    timer.current = setTimeout(async () => {
      const { hits: h } = await api<{ hits: SearchHit[] }>(`/api/search?q=${encodeURIComponent(q.trim())}`);
      setHits(h);
      const next = [q.trim(), ...recent.filter((r) => r !== q.trim())].slice(0, 6);
      setRecent(next);
      try {
        localStorage.setItem("circles.recent", JSON.stringify(next));
      } catch {}
    }, 220);
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  const shown = (hits ?? []).filter((h) => tab === "all" || h.type === tab);
  const dishes = shown.filter((h) => h.type === "dish");
  const kitchens = shown.filter((h) => h.type === "restaurant");

  return (
    <div className="space-y-5">
      <div className="relative">
        <svg className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-500" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4">
          <circle cx="11" cy="11" r="7" />
          <path d="M20 20l-3.5-3.5" strokeLinecap="round" />
        </svg>
        <input
          autoFocus
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search 72 dishes, 12 kitchens, collections…"
          className="w-full rounded-2xl border border-line bg-surface py-3.5 pl-11 pr-4 text-[15px] text-zinc-100 placeholder-zinc-600 outline-none focus:border-swiggy/50"
        />
        {q && (
          <button onClick={() => setQ("")} className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full bg-white/10 px-2.5 py-1 text-xs text-zinc-400">
            clear
          </button>
        )}
      </div>

      {!q && (
        <>
          {recent.length > 0 && (
            <div>
              <div className="mb-2 text-[11px] font-bold uppercase tracking-wider text-zinc-500">Recent</div>
              <div className="flex flex-wrap gap-2">
                {recent.map((r) => (
                  <button key={r} onClick={() => setQ(r)} className="rounded-full border border-line bg-surface px-3.5 py-1.5 text-xs font-semibold text-zinc-300 hover:border-zinc-500">
                    {r}
                  </button>
                ))}
              </div>
            </div>
          )}
          <div>
            <div className="mb-2 text-[11px] font-bold uppercase tracking-wider text-zinc-500">Trending on campus</div>
            <div className="flex flex-wrap gap-2">
              {TRENDING.map((t) => (
                <button key={t} onClick={() => setQ(t)} className="rounded-full border border-swiggy/30 bg-swiggy/10 px-3.5 py-1.5 text-xs font-semibold text-swiggy hover:bg-swiggy/20">
                  {t}
                </button>
              ))}
            </div>
          </div>
        </>
      )}

      {q && (
        <>
          <div className="flex gap-2">
            {(["all", "dish", "restaurant"] as const).map((t) => (
              <button
                key={t}
                onClick={() => setTab(t)}
                className={`rounded-lg border px-3 py-1.5 text-xs font-bold capitalize transition ${tab === t ? "border-swiggy/60 bg-swiggy/15 text-swiggy" : "border-line text-zinc-400"}`}
              >
                {t === "dish" ? "dishes" : t === "restaurant" ? "kitchens" : "all"}
              </button>
            ))}
          </div>

          {hits === null ? (
            <div className="space-y-2">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-20" />
              ))}
            </div>
          ) : shown.length === 0 ? (
            <Empty icon="🔍" title={`No matches for “${q}”`} hint="Try a dish name (biryani, momos), a cuisine (Chinese) or a kitchen name." />
          ) : (
            <div className="space-y-4">
              {kitchens.length > 0 && (
                <div>
                  <div className="mb-2 text-[11px] font-bold uppercase tracking-wider text-zinc-500">Kitchens</div>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {kitchens.map((h) => (
                      <Link key={h.id} href={h.href} className="card card-hover flex items-center gap-3 p-3">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={h.image} alt={h.title} className="h-14 w-14 rounded-lg object-cover" />
                        <div className="min-w-0">
                          <div className="truncate text-sm font-bold text-zinc-100">{h.title}</div>
                          <div className="truncate text-xs text-zinc-500">{h.subtitle}</div>
                        </div>
                      </Link>
                    ))}
                  </div>
                </div>
              )}
              {dishes.length > 0 && (
                <div>
                  <div className="mb-2 text-[11px] font-bold uppercase tracking-wider text-zinc-500">Dishes</div>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {dishes.map((h) => (
                      <Link key={h.id + h.title} href={h.href} className="card card-hover flex items-center gap-3 p-3">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={h.image} alt={h.title} className="h-14 w-14 rounded-lg object-cover" />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2 text-sm font-bold text-zinc-100">
                            {h.diet && <DietDot diet={h.diet} />}
                            <span className="truncate">{h.title}</span>
                            {h.bestseller && <Badge tone="amber">★</Badge>}
                          </div>
                          <div className="truncate text-xs text-zinc-500">{h.subtitle}</div>
                        </div>
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}

export default function SearchPage() {
  return (
    <Suspense>
      <SearchInner />
    </Suspense>
  );
}

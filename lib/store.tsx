"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { CIRCLES_SEED, DROP_POINTS, RESTAURANTS, freshCircle } from "./data";
import { buildQuote } from "./pricing";
import type { CartLine, Circle, FulfilmentMode, Member, PublicOrder, Quote } from "./types";

interface Ctx {
  circle: Circle;
  lines: CartLine[];
  mode: FulfilmentMode;
  tip: number;
  coupon: string | null;
  hydrated: boolean;
  quote: Quote;
  /** Who the next tap on “Add” belongs to. Shared across every store screen. */
  activeMember: string;
  setActiveMember: (id: string) => void;
  favourites: string[];
  toggleFav: (restaurantId: string, itemId: string) => void;
  qtyOf: (restaurantId: string, itemId: string, memberId?: string) => number;
  add: (memberId: string, restaurantId: string, itemId: string, qty?: number) => void;
  setQty: (key: string, qty: number) => void;
  clear: () => void;
  removeMemberItems: (memberId: string) => void;
  join: (name: string) => void;
  leave: (memberId: string) => void;
  setMode: (m: FulfilmentMode) => void;
  setTip: (n: number) => void;
  setCoupon: (c: string | null) => void;
  setDropPoint: (d: string) => void;
  setStreak: (n: number) => void;
  place: (email: string, note?: string, slotId?: string) => Promise<PublicOrder>;
  reset: () => void;
}

const CircleCtx = createContext<Ctx | null>(null);
const KEY = "swiggy-circles-v2";

const SEED_LINES: CartLine[] = [
  { key: "r1::r1m1::u_priya", restaurantId: "r1", itemId: "r1m1", memberId: "u_priya", qty: 1 },
  { key: "r1::r1m4::u_faiz", restaurantId: "r1", itemId: "r1m4", memberId: "u_faiz", qty: 1 },
  { key: "r1::r1m6::u_faiz", restaurantId: "r1", itemId: "r1m6", memberId: "u_faiz", qty: 2 },
  { key: "r3::r3m2::u_meera", restaurantId: "r3", itemId: "r3m2", memberId: "u_meera", qty: 1 },
];

export function CircleProvider({ children }: { children: React.ReactNode }) {
  const [circle, setCircle] = useState<Circle>(() => freshCircle());
  const [lines, setLines] = useState<CartLine[]>(SEED_LINES);
  const [mode, setMode] = useState<FulfilmentMode>("hub");
  const [tip, setTip] = useState(0);
  const [coupon, setCoupon] = useState<string | null>(null);
  const [activeMember, setActiveMember] = useState("u_you");
  const [favourites, setFavourites] = useState<string[]>([]);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        const s = JSON.parse(raw);
        if (s.circle?.id) {
          setCircle({ ...s.circle, window: circle.window });
          setLines(Array.isArray(s.lines) ? s.lines : SEED_LINES);
          setMode(s.mode ?? "hub");
          setTip(s.tip ?? 0);
          setCoupon(s.coupon ?? null);
          setActiveMember(s.activeMember ?? "u_you");
          setFavourites(Array.isArray(s.favourites) ? s.favourites : []);
        }
      }
    } catch {
      /* ignore corrupt storage */
    }
    setHydrated(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(KEY, JSON.stringify({ circle, lines, mode, tip, coupon, activeMember, favourites }));
    } catch {
      /* storage full / private mode */
    }
  }, [circle, lines, mode, tip, coupon, activeMember, favourites, hydrated]);

  const limitFor = useCallback((restaurantId: string, itemId: string) => {
    const r = RESTAURANTS.find((x) => x.id === restaurantId);
    return r?.menu.find((m) => m.id === itemId)?.maxQty ?? 6;
  }, []);

  const add = useCallback(
    (memberId: string, restaurantId: string, itemId: string, qty = 1) => {
      const key = `${restaurantId}::${itemId}::${memberId}`;
      const cap = limitFor(restaurantId, itemId);
      setLines((prev) => {
        const found = prev.find((l) => l.key === key);
        if (found) return prev.map((l) => (l.key === key ? { ...l, qty: Math.min(cap, l.qty + qty) } : l));
        return [...prev, { key, restaurantId, itemId, memberId, qty: Math.min(cap, qty) }];
      });
    },
    [limitFor]
  );

  const qtyOf = useCallback(
    (restaurantId: string, itemId: string, memberId = activeMember) =>
      lines.find((l) => l.restaurantId === restaurantId && l.itemId === itemId && l.memberId === memberId)?.qty ?? 0,
    [lines, activeMember]
  );

  const toggleFav = useCallback((restaurantId: string, itemId: string) => {
    const key = `${restaurantId}:${itemId}`;
    setFavourites((prev) => (prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]));
  }, []);

  const setQty = useCallback((key: string, qty: number) => {
    setLines((prev) => {
      const line = prev.find((l) => l.key === key);
      const cap = line ? limitFor(line.restaurantId, line.itemId) : 99;
      const next = Math.min(cap, qty);
      return next <= 0
        ? prev.filter((l) => l.key !== key)
        : prev.map((l) => (l.key === key ? { ...l, qty: next } : l));
    });
  }, [limitFor]);

  const clear = useCallback(() => setLines([]), []);

  const removeMemberItems = useCallback((memberId: string) => {
    setLines((prev) => prev.filter((l) => l.memberId !== memberId));
  }, []);

  const join = useCallback((name: string) => {
    const clean = name.trim().slice(0, 28);
    if (!clean) return;
    const initials = clean
      .split(/\s+/)
      .map((p) => p[0])
      .join("")
      .slice(0, 2)
      .toUpperCase();
    const tints = ["#8C7CFF", "#46E0A1", "#FF6B8B", "#5AA9FF", "#FFB03A", "#C084FC"];
    setCircle((c) => ({
      ...c,
      members: [
        ...c.members,
        {
          id: `u_${clean.toLowerCase().replace(/[^a-z]/g, "")}_${Math.random().toString(36).slice(2, 6)}`,
          name: clean,
          initials,
          room: "C-3" + (10 + Math.floor(Math.random() * 20)),
          tint: tints[c.members.length % tints.length],
        },
      ],
    }));
  }, []);

  const leave = useCallback((memberId: string) => {
    setCircle((c) => ({ ...c, members: c.members.filter((m) => m.id !== memberId || m.isYou) }));
    setLines((prev) => prev.filter((l) => l.memberId !== memberId));
  }, []);

  const setDropPoint = useCallback((d: string) => setCircle((c) => ({ ...c, dropPoint: d })), []);
  const setStreak = useCallback((n: number) => setCircle((c) => ({ ...c, streakDays: Math.max(0, n) })), []);

  const quote = useMemo(() => buildQuote(lines, circle, mode, tip, coupon), [lines, circle, mode, tip, coupon]);

  const place = useCallback(
    async (email: string, note?: string, slotId?: string) => {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          email,
          note,
          slotId,
          mode,
          coupon,
          tipPerMember: tip,
          dropPointId: DROP_POINTS.find((d) => d.name === circle.dropPoint)?.id ?? "gate2",
          lines: lines.map((l) => {
            const r = RESTAURANTS.find((x) => x.id === l.restaurantId)!;
            return {
              restaurantId: l.restaurantId,
              restaurantName: r.name,
              itemId: l.itemId,
              qty: l.qty,
              memberId: l.memberId,
              memberName: circle.members.find((m) => m.id === l.memberId)?.name ?? "Member",
            };
          }),
          payments: quote.perMember.map((p) => ({ memberId: p.memberId, name: p.name, amount: p.total })),
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error ?? "Could not place the order.");
      return json.order as PublicOrder;
    },
    [circle, lines, mode, quote, tip, coupon]
  );

  const reset = useCallback(() => {
    setCircle(freshCircle());
    setLines(SEED_LINES);
    setMode("hub");
    setTip(0);
    setCoupon(null);
    setActiveMember("u_you");
    setFavourites([]);
    try {
      localStorage.removeItem(KEY);
    } catch {
      /* noop */
    }
  }, []);

  const value: Ctx = {
    circle,
    lines,
    mode,
    tip,
    coupon,
    hydrated,
    quote,
    activeMember,
    setActiveMember,
    favourites,
    toggleFav,
    qtyOf,
    add,
    setQty,
    clear,
    removeMemberItems,
    join,
    leave,
    setMode,
    setTip,
    setCoupon,
    setDropPoint,
    setStreak,
    place,
    reset,
  };

  return <CircleCtx.Provider value={value}>{children}</CircleCtx.Provider>;
}

export function useCircle() {
  const ctx = useContext(CircleCtx);
  if (!ctx) throw new Error("useCircle must be used inside <CircleProvider>");
  return ctx;
}

export function lineDetails(lines: CartLine[], members: Member[]) {
  return lines
    .map((l) => {
      const r = RESTAURANTS.find((x) => x.id === l.restaurantId);
      const item = r?.menu.find((m) => m.id === l.itemId);
      const member = members.find((m) => m.id === l.memberId);
      if (!r || !item) return null;
      return { ...l, item, restaurant: r, member };
    })
    .filter(Boolean) as {
    key: string;
    restaurantId: string;
    itemId: string;
    memberId: string;
    qty: number;
    item: (typeof RESTAURANTS)[number]["menu"][number];
    restaurant: (typeof RESTAURANTS)[number];
    member: Member | undefined;
  }[];
}

export { CIRCLES_SEED, DROP_POINTS };

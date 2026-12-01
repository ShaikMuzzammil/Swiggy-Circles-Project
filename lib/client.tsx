"use client";

// ─── Client foundation ───────────────────────────────────────────────────────
// api() helper, live-polling hook, session, the shared circle cart (persisted
// to localStorage) and the toast system. Everything the screens compose.

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import type { BatchState, CartLine, Circle, Hub, PublicOrder, Quote, StoredUser } from "./types";
import { freshCircle, HUBS } from "./data";

// ─── Fetch helper ────────────────────────────────────────────────────────────

export async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, {
    ...init,
    headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) },
    cache: "no-store",
  });
  const data = (await res.json()) as T & { error?: string };
  if (!res.ok) throw new Error(data?.error || `Request failed (${res.status})`);
  return data;
}

// ─── Live polling hook — the "realtime" fabric ───────────────────────────────

export function useLive<T>(path: string | null, intervalMs = 2000) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const alive = useRef(true);

  useEffect(() => {
    alive.current = true;
    if (!path) return;
    let timer: ReturnType<typeof setTimeout>;

    const pull = async () => {
      try {
        const d = await api<T>(path);
        if (alive.current) {
          setData(d);
          setError(null);
        }
      } catch (e) {
        if (alive.current) setError(e instanceof Error ? e.message : "connection lost");
      } finally {
        if (alive.current) timer = setTimeout(pull, intervalMs);
      }
    };
    pull();
    return () => {
      alive.current = false;
      clearTimeout(timer);
    };
  }, [path, intervalMs]);

  return { data, error, loading: data === null && error === null };
}

// ─── Session ─────────────────────────────────────────────────────────────────

export function useSession() {
  const { data, loading } = useLive<{ user: StoredUser | null }>("/api/auth", 15000);
  return { user: data?.user ?? null, loading };
}

// ─── Toasts ──────────────────────────────────────────────────────────────────

interface Toast {
  id: number;
  text: string;
  tone: "ok" | "err" | "info";
}
const ToastCtx = createContext<{ push: (text: string, tone?: Toast["tone"]) => void }>({ push: () => {} });

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const push = useCallback((text: string, tone: Toast["tone"] = "info") => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t, { id, text, tone }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3600);
  }, []);
  return (
    <ToastCtx.Provider value={{ push }}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 bottom-20 z-[95] flex flex-col items-center gap-2 px-4 sm:bottom-6">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`animate-rise pointer-events-auto max-w-md rounded-xl border px-4 py-2.5 text-sm font-medium shadow-xl backdrop-blur ${
              t.tone === "ok"
                ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-200"
                : t.tone === "err"
                  ? "border-red-500/40 bg-red-500/15 text-red-200"
                  : "border-white/15 bg-zinc-900/90 text-zinc-100"
            }`}
          >
            {t.text}
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}

export const useToast = () => useContext(ToastCtx);

// ─── Circle + cart store (localStorage-backed) ───────────────────────────────

const CART_KEY = "circles.cart.v2";
const CIRCLE_KEY = "circles.circle.v2";
const HUB_KEY = "circles.hub.v2";

interface CartCtx {
  lines: CartLine[];
  addLine: (restaurantId: string, itemId: string, memberId: string, qty?: number) => void;
  setQty: (key: string, qty: number) => void;
  removeLine: (key: string) => void;
  clear: () => void;
  count: number;
  circle: Circle;
  setCircle: (c: Circle) => void;
  hubId: string;
  setHubId: (id: string) => void;
}

const CartCtx = createContext<CartCtx | null>(null);

function read<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function CartProvider({ children, hubs }: { children: React.ReactNode; hubs?: Hub[] }) {
  const [lines, setLines] = useState<CartLine[]>([]);
  const [circle, setCircleState] = useState<Circle>(freshCircle());
  const [hubId, setHubIdState] = useState<string>(HUBS[0].id);

  useEffect(() => {
    setLines(read<CartLine[]>(CART_KEY, []));
    setCircleState(read<Circle>(CIRCLE_KEY, freshCircle()));
    const stored = read<string | null>(HUB_KEY, null);
    const valid = (hubs ?? HUBS).some((h) => h.id === stored);
    if (stored && valid) setHubIdState(stored);
  }, [hubs]);

  const persistLines = (next: CartLine[]) => {
    setLines(next);
    try {
      window.localStorage.setItem(CART_KEY, JSON.stringify(next));
    } catch {}
  };

  const value = useMemo<CartCtx>(
    () => ({
      lines,
      addLine: (restaurantId, itemId, memberId, qty = 1) =>
        persistLines([
          ...lines.filter((l) => !(l.restaurantId === restaurantId && l.itemId === itemId && l.memberId === memberId)),
          { key: `${restaurantId}:${itemId}:${memberId}`, restaurantId, itemId, memberId, qty },
        ]),
      setQty: (key, qty) =>
        persistLines(qty <= 0 ? lines.filter((l) => l.key !== key) : lines.map((l) => (l.key === key ? { ...l, qty } : l))),
      removeLine: (key) => persistLines(lines.filter((l) => l.key !== key)),
      clear: () => persistLines([]),
      count: lines.reduce((s, l) => s + l.qty, 0),
      circle,
      setCircle: (c) => {
        setCircleState(c);
        try {
          window.localStorage.setItem(CIRCLE_KEY, JSON.stringify(c));
        } catch {}
      },
      hubId,
      setHubId: (id) => {
        setHubIdState(id);
        try {
          window.localStorage.setItem(HUB_KEY, JSON.stringify(id));
        } catch {}
      },
    }),
    [lines, circle, hubId]
  );

  return <CartCtx.Provider value={value}>{children}</CartCtx.Provider>;
}

export function useCart() {
  const ctx = useContext(CartCtx);
  if (!ctx) throw new Error("useCart outside provider");
  return ctx;
}

// ─── Quote fetch (cart → live server-priced quote) ───────────────────────────

export function useQuote(hubId: string, mode: "hub" | "door", tip: number, coupon: string | null) {
  const { lines, circle } = useCart();
  const [quote, setQuote] = useState<Quote | null>(null);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (lines.length === 0) {
      setQuote(null);
      return;
    }
    try {
      const q = await api<Quote>("/api/quote", {
        method: "POST",
        body: JSON.stringify({ lines, circleId: circle.id, hubId, mode, tip, coupon }),
      });
      setQuote(q);
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "quote failed");
    }
  }, [lines, circle.id, hubId, mode, tip, coupon]);

  useEffect(() => {
    refresh();
    const t = setInterval(refresh, 5000); // ladder + batch count stay live
    return () => clearInterval(t);
  }, [refresh]);

  return { quote, error, refresh };
}

// ─── Live order (tracking page) ──────────────────────────────────────────────

export function useOrder(id: string | null) {
  const { data, error } = useLive<PublicOrder>(id ? `/api/orders/${id}` : null, 2000);
  return { order: data, error };
}

export function useBatch(hubId: string | null) {
  const { data } = useLive<BatchState>(hubId ? `/api/batch?hub=${hubId}` : null, 3000);
  return data ?? null;
}

// ─── Countdown ticker (local, smooth) ────────────────────────────────────────

export function useTicker(intervalMs = 1000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(t);
  }, [intervalMs]);
  return now;
}

export function countdown(secondsLeft: number) {
  if (secondsLeft <= 0) return "00:00";
  const h = Math.floor(secondsLeft / 3600);
  const m = Math.floor((secondsLeft % 3600) / 60);
  const s = secondsLeft % 60;
  const mm = String(m).padStart(2, "0");
  const ss = String(s).padStart(2, "0");
  return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
}

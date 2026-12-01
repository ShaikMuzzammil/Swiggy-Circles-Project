"use client";

import { useEffect, useRef, useState } from "react";
import type { PublicOrder } from "./types";

export interface OpsSnapshot {
  active: number;
  ready: number;
  total: number;
  gov: number;
  saved: number;
  riders: number;
  bags: number;
  soloTripsAvoided: number;
  hubLoad: { id: string; name: string; orders: number; capacity: number }[];
}

interface LiveState {
  orders: PublicOrder[];
  ops: OpsSnapshot | null;
  connected: boolean;
  at: string | null;
}

/**
 * One EventSource per tab. The server sends a full snapshot every 1.2s, so
 * every screen — student tracker, friend's payment sheet, ops wall — is looking
 * at the same row in the database, not at a local animation.
 */
export function useLive(scope: "all" | "mine" = "all", enabled = true): LiveState {
  const [state, setState] = useState<LiveState>({ orders: [], ops: null, connected: false, at: null });
  const sourceRef = useRef<EventSource | null>(null);

  useEffect(() => {
    if (!enabled) return;
    let closed = false;
    const es = new EventSource(`/api/stream?scope=${scope}`);
    sourceRef.current = es;

    es.onopen = () => setState((s) => ({ ...s, connected: true }));
    es.onmessage = (ev) => {
      try {
        const data = JSON.parse(ev.data);
        if (closed) return;
        setState({
          orders: data.orders ?? [],
          ops: data.ops ?? null,
          connected: true,
          at: data.at ?? null,
        });
      } catch {
        /* ignore malformed frame */
      }
    };
    es.onerror = () => {
      setState((s) => ({ ...s, connected: false }));
      // EventSource retries on its own; don't hammer it.
    };

    return () => {
      closed = true;
      es.close();
      sourceRef.current = null;
    };
  }, [scope, enabled]);

  return state;
}

/** Small helper for pages that only need their own order. */
export function useOrder(orderId: string | null) {
  const { orders, connected } = useLive("all", Boolean(orderId));
  return {
    order: orderId ? orders.find((o) => o.id === orderId) ?? null : null,
    connected,
    all: orders,
  };
}

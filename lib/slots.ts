// ─────────────────────────────────────────────────────────────────────────────
// Delivery windows ("time limits").
//
// Two things are time-limited in Circles:
//   1. The kitchen run — a slot whose cart closes 12 minutes before dispatch.
//   2. The money — every member's UPI share must settle within 10 minutes of the
//      order being placed, or the share expires and the batch re-prices.
//
// Slot ids carry the dispatch epoch, so the server can validate a slot the
// client picked without trusting a client timestamp.
// ─────────────────────────────────────────────────────────────────────────────

export interface DeliverySlot {
  id: string;
  label: string;
  window: string;
  detail: string;
  isNow: boolean;
  etaMins: number;
  cutoffISO: string;
  dispatchISO: string;
  arriveISO: string;
}

export const PAYMENT_WINDOW_MIN = 10;
export const CUTOFF_GAP_MIN = 12;
export const NOW_ETA_MIN = 34;

function iso(d: Date) {
  return d.toISOString();
}

function clock(d: Date) {
  return d.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", hour12: true });
}

function nowSlot(now: Date): DeliverySlot {
  const dispatch = new Date(now.getTime() + 4 * 60_000);
  const arrive = new Date(now.getTime() + NOW_ETA_MIN * 60_000);
  return {
    id: "now",
    label: "Fastest run",
    window: `Arrives ~${NOW_ETA_MIN} min`,
    detail: "Joins the batch already forming at the kitchen",
    isNow: true,
    etaMins: NOW_ETA_MIN,
    cutoffISO: iso(new Date(now.getTime() + 4 * 60_000)),
    dispatchISO: iso(dispatch),
    arriveISO: iso(arrive),
  };
}

/** Now + the next three half-hour campus runs. Deterministic for a given `now`. */
export function listSlots(now = new Date()): DeliverySlot[] {
  const slots: DeliverySlot[] = [nowSlot(now)];

  // First dispatch = next 30-minute boundary at least 40 minutes out.
  const base = new Date(now.getTime() + 40 * 60_000);
  base.setSeconds(0, 0);
  const mins = base.getMinutes();
  base.setMinutes(mins <= 30 ? 30 : 60, 0, 0);

  for (let i = 0; i < 3; i++) {
    const dispatch = new Date(base.getTime() + i * 30 * 60_000);
    const cutoff = new Date(dispatch.getTime() - CUTOFF_GAP_MIN * 60_000);
    const arrive = new Date(dispatch.getTime() + 22 * 60_000);
    slots.push({
      id: `sched-${dispatch.getTime()}`,
      label: `Campus run ${i + 1}`,
      window: `${clock(cutoff)} – ${clock(arrive)}`,
      detail: "One kitchen pass · scheduled rider · counter handoff",
      isNow: false,
      etaMins: Math.round((arrive.getTime() - now.getTime()) / 60_000),
      cutoffISO: iso(cutoff),
      dispatchISO: iso(dispatch),
      arriveISO: iso(arrive),
    });
  }
  return slots;
}

/** Validate a slot id picked by the client. Expired or unknown slots are rejected. */
export function resolveSlot(id: string | undefined | null, now = new Date()): DeliverySlot | null {
  if (!id) return listSlots(now)[0];
  if (id === "now") return nowSlot(now);

  const match = /^sched-(\d{10,})$/.exec(id);
  if (!match) return null;
  const dispatch = new Date(Number(match[1]));
  if (Number.isNaN(dispatch.getTime())) return null;

  const cutoff = new Date(dispatch.getTime() - CUTOFF_GAP_MIN * 60_000);
  // Allow a 60-second grace so a checkout that started just before the cutoff
  // is not rejected while the member is paying.
  if (cutoff.getTime() < now.getTime() - 60_000) return null;

  const arrive = new Date(dispatch.getTime() + 22 * 60_000);
  const index = listSlots(now).find((s) => s.id === id);
  return {
    id,
    label: index?.label ?? "Scheduled run",
    window: `${clock(cutoff)} – ${clock(arrive)}`,
    detail: "One kitchen pass · scheduled rider · counter handoff",
    isNow: false,
    etaMins: Math.round((arrive.getTime() - now.getTime()) / 60_000),
    cutoffISO: iso(cutoff),
    dispatchISO: iso(dispatch),
    arriveISO: iso(arrive),
  };
}

export function payByISO(createdAt: string | Date) {
  return new Date(new Date(createdAt).getTime() + PAYMENT_WINDOW_MIN * 60_000).toISOString();
}

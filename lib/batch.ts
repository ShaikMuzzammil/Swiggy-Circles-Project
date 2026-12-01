import type { BatchWindow, Hub } from "./types";

// ─── Batch windows ───────────────────────────────────────────────────────────
// Every hub defines daily windows (cutoff → dispatch → arrive). The storefront
// always shows a live countdown to the next cutoff; checkout lets the user pick
// any upcoming window (today's, or tomorrow's if today's are gone).

function atTime(base: Date, hm: string): Date {
  const [h, m] = hm.split(":").map(Number);
  const d = new Date(base);
  d.setHours(h, m, 0, 0);
  return d;
}

export function nextWindows(hub: Hub, now = new Date(), count = 3) {
  const out: { window: BatchWindow; cutoffISO: string; arriveISO: string; dispatchISO: string; tomorrow: boolean }[] = [];
  let day = new Date(now);
  for (let i = 0; i < 3 && out.length < count; i++) {
    for (const w of hub.windows) {
      const cutoff = atTime(day, w.cutoff);
      if (cutoff.getTime() > now.getTime() + 60_000) {
        out.push({
          window: w,
          cutoffISO: cutoff.toISOString(),
          dispatchISO: atTime(day, w.dispatch).toISOString(),
          arriveISO: atTime(day, w.arrive).toISOString(),
          tomorrow: i > 0,
        });
        if (out.length >= count) break;
      }
    }
    day = new Date(day.getTime() + 86400_000);
  }
  return out;
}

export function currentWindow(hub: Hub, now = new Date()) {
  return nextWindows(hub, now, 1)[0] ?? null;
}

/** A window object by id, resolved against a reference date. */
export function resolveWindow(hub: Hub, windowId?: string, ref = new Date()) {
  const w = hub.windows.find((x) => x.id === windowId) ?? hub.windows[0];
  let cutoff = atTime(ref, w.cutoff);
  if (cutoff.getTime() < ref.getTime() - 30 * 60_000) {
    // Window already passed today → it refers to the next occurrence.
    cutoff = new Date(cutoff.getTime() + 86400_000);
  }
  return {
    window: w,
    cutoffISO: cutoff.toISOString(),
    dispatchISO: new Date(cutoff.getTime() + 11 * 60_000).toISOString(),
    arriveISO: new Date(cutoff.getTime() + 45 * 60_000).toISOString(),
  };
}

export function secondsLeft(iso: string, now = Date.now()) {
  return Math.max(0, Math.round((Date.parse(iso) - now) / 1000));
}

export function fmtCountdown(s: number) {
  if (s <= 0) return "cut-off reached";
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const mm = String(m).padStart(2, "0");
  const ss = String(sec).padStart(2, "0");
  return h > 0 ? `${h}:${mm}:${ss}` : `${m}:${ss}`;
}

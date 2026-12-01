import { RUNNER_ROUTES, VAN_ROUTES } from "./routes";

// ─── Live position along a baked road route ──────────────────────────────────
// The van's position is derived server-side: given the route and elapsed
// fraction, return the coordinate + bearing. Real road geometry from OSRM, so
// the marker turns at real junctions instead of sliding across a straight line.

export interface LivePoint {
  lat: number;
  lng: number;
  bearing: number;
  progress: number;
}

function bearing(a: [number, number], b: [number, number]) {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const y = Math.sin(toRad(b[0] - a[0])) * Math.cos(toRad(b[1]));
  const x =
    Math.cos(toRad(a[1])) * Math.sin(toRad(b[1])) -
    Math.sin(toRad(a[1])) * Math.cos(toRad(b[1])) * Math.cos(toRad(b[0] - a[0]));
  return (Math.atan2(y, x) * 180) / Math.PI;
}

export function pointAlong(coords: [number, number][], t: number): LivePoint {
  const clamped = Math.min(1, Math.max(0, t));
  const idxF = clamped * (coords.length - 1);
  const i = Math.floor(idxF);
  const j = Math.min(coords.length - 1, i + 1);
  const f = idxF - i;
  const a = coords[i];
  const b = coords[j];
  return {
    lng: a[0] + (b[0] - a[0]) * f,
    lat: a[1] + (b[1] - a[1]) * f,
    bearing: bearing(a, b),
    progress: clamped,
  };
}

export function vanRoute(routeId: string) {
  return VAN_ROUTES[routeId] ?? VAN_ROUTES["hub_avv_main"];
}

export function runnerRoute(routeId?: string) {
  if (routeId && RUNNER_ROUTES[routeId]) return RUNNER_ROUTES[routeId];
  return RUNNER_ROUTES["run_blockC"];
}

/** Van distance in km remaining, for the tracker's "x km to go" readout. */
export function kmRemaining(routeId: string, t: number) {
  const r = vanRoute(routeId);
  return Math.round(r.distanceKm * (1 - Math.min(1, Math.max(0, t))) * 10) / 10;
}

/** Route polyline trimmed to the travelled fraction — drawn behind the van. */
export function travelled(coords: [number, number][], t: number): [number, number][] {
  const n = Math.max(2, Math.round(Math.min(1, Math.max(0, t)) * (coords.length - 1)) + 1);
  return coords.slice(0, n);
}

"use client";

// ─── Live tracking map (MapLibre GL + CARTO dark tiles + OSM data) ───────────
// Free, keyless stack: CARTO's dark basemap over OpenStreetMap, real OSRM road
// geometry from lib/routes.ts, and a van marker whose position is computed
// server-side on every poll. If tiles can't load (offline demo), the route,
// markers and glow still render over the dark background.

import { useEffect, useRef } from "react";
import type { Map as MLMap, Marker as MLMarker } from "maplibre-gl";
export interface LiveMapProps {
  /** Full route polyline of the active leg, [lng, lat]. */
  route: [number, number][];
  /** Travelled portion (bright), also [lng, lat]. */
  travelled: [number, number][];
  van: { lng: number; lat: number } | null;
  start: { lng: number; lat: number; label: string };
  end: { lng: number; lat: number; label: string };
  drop?: { lng: number; lat: number; label: string } | null;
  follow?: boolean;
  height?: number;
  vanIcon?: string;
}

export default function LiveMap({ route, travelled, van, start, end, drop, follow = true, height = 320, vanIcon = "🚐" }: LiveMapProps) {
  const holder = useRef<HTMLDivElement | null>(null);
  const map = useRef<MLMap | null>(null);
  const vanMarker = useRef<MLMarker | null>(null);
  const startMarker = useRef<MLMarker | null>(null);
  const endMarker = useRef<MLMarker | null>(null);
  const dropMarker = useRef<MLMarker | null>(null);
  const ready = useRef(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const ml = await import("maplibre-gl");
      await import("maplibre-gl/dist/maplibre-gl.css");
      if (cancelled || !holder.current || map.current) return;

      const m = new ml.Map({
        container: holder.current,
        style: {
          version: 8,
          sources: {
            carto: {
              type: "raster",
              tiles: ["https://basemaps.cartocdn.com/dark_all/{z}/{x}/{y}@2x.png"],
              tileSize: 256,
              maxzoom: 19,
              attribution: '<a href="https://www.openstreetmap.org/copyright">© OpenStreetMap</a> <a href="https://carto.com/">© CARTO</a>',
            },
          },
          layers: [
            { id: "bg", type: "background", paint: { "background-color": "#0c0c0e" } },
            { id: "carto", type: "raster", source: "carto", paint: { "raster-opacity": 0.92 } },
          ],
        },
        center: end ? [end.lng, end.lat] : [80.15, 12.95],
        zoom: 11,
        attributionControl: false,
      });
      map.current = m;
      m.addControl(new ml.AttributionControl({ compact: true }), "bottom-right");

      const pin = (emoji: string, ring: string) => {
        const el = document.createElement("div");
        el.className = "grid place-items-center";
        el.innerHTML = `<div class="grid h-9 w-9 place-items-center rounded-full border-2 ${ring} bg-[#141417] text-lg shadow-xl">${emoji}</div>`;
        return el;
      };

      m.on("load", () => {
        if (cancelled) return;
        m.addSource("route", { type: "geojson", data: { type: "Feature", properties: {}, geometry: { type: "LineString", coordinates: route } } });
        m.addSource("done", { type: "geojson", data: { type: "Feature", properties: {}, geometry: { type: "LineString", coordinates: travelled } } });
        m.addLayer({ id: "route-glow", type: "line", source: "route", paint: { "line-color": "#fc8019", "line-width": 10, "line-opacity": 0.12 }, layout: { "line-cap": "round", "line-join": "round" } });
        m.addLayer({ id: "route-line", type: "line", source: "route", paint: { "line-color": "#7a4d17", "line-width": 3.5, "line-opacity": 0.75, "line-dasharray": [2, 1.5] }, layout: { "line-cap": "round", "line-join": "round" } });
        m.addLayer({ id: "done-line", type: "line", source: "done", paint: { "line-color": "#fc8019", "line-width": 4.5, "line-opacity": 1 }, layout: { "line-cap": "round", "line-join": "round" } });

        startMarker.current = new ml.Marker({ element: pin("🍳", "border-amber-400/70") }).setLngLat([start.lng, start.lat]).addTo(m);
        endMarker.current = new ml.Marker({ element: pin("📍", "border-mint/70") }).setLngLat([end.lng, end.lat]).addTo(m);
        if (drop) {
          dropMarker.current = new ml.Marker({ element: pin("🏠", "border-sky-400/70") }).setLngLat([drop.lng, drop.lat]).addTo(m);
        }

        const vanEl = document.createElement("div");
        vanEl.className = "map-van-halo grid place-items-center";
        vanEl.innerHTML = `<div class="animate-van-bounce grid h-10 w-10 place-items-center rounded-full bg-swiggy text-xl shadow-[0_8px_20px_-6px_rgba(252,128,25,0.9)]">${vanIcon}</div>`;
        vanMarker.current = new ml.Marker({ element: vanEl }).setLngLat(van ? [van.lng, van.lat] : [start.lng, start.lat]).addTo(m);

        // Fit the whole journey once.
        const bounds = route.length
          ? route.reduce(
              (b, c) => b.extend(c as [number, number]),
              new ml.LngLatBounds(route[0] as [number, number], route[0] as [number, number])
            )
          : new ml.LngLatBounds([start.lng, start.lat], [end.lng, end.lat]);
        m.fitBounds(bounds, { padding: 64, duration: 0, maxZoom: 13 });
        ready.current = true;
      });
    })();
    return () => {
      cancelled = true;
      map.current?.remove();
      map.current = null;
      ready.current = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Live updates: travelled line + van position + gentle follow.
  useEffect(() => {
    const m = map.current;
    if (!m || !ready.current) return;
    const src = m.getSource("done") as { setData: (d: unknown) => void } | undefined;
    src?.setData({ type: "Feature", geometry: { type: "LineString", coordinates: travelled } });
    if (van) {
      vanMarker.current?.setLngLat([van.lng, van.lat]);
      if (follow) m.easeTo({ center: [van.lng, van.lat], duration: 800 });
    }
  }, [travelled, van, follow]);

  return (
    <div className="relative overflow-hidden rounded-2xl border border-line" style={{ height }}>
      <div ref={holder} className="absolute inset-0" />
      <div className="pointer-events-none absolute left-3 top-3 rounded-lg border border-line bg-bg/80 px-2.5 py-1.5 text-[10px] font-semibold tracking-wide text-zinc-400 backdrop-blur">
        <span className="mr-1.5 inline-block h-1.5 w-1.5 rounded-full bg-swiggy" />
        LIVE · OpenStreetMap / CARTO
      </div>
    </div>
  );
}

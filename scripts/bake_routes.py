#!/usr/bin/env python3
"""Fetch real OSRM driving routes (city restaurant cluster -> campus hubs)
and emit a TypeScript data file with downsampled polylines for live tracking."""
import json, time, urllib.request

CITY = [80.2200, 13.0400]  # T. Nagar restaurant cluster, Chennai

HUBS = {
    "hub_avv_main":   [80.1270, 12.9165],  # A.V.V. Chennai main campus, Gate 2  (9.2 km)
    "hub_avv_north":  [80.1231, 12.9192],  # North gate annexe / Block C
    "hub_svpes":      [79.9900, 12.9100],  # Sriperumbudur engg college (remote, ~40 km)
    "hub_vandalur":   [80.0800, 12.8900],  # Vandalur polytechnic / village center
}

RUNNER = {
    "run_blockC":  [80.1270, 12.9165, 80.1231, 12.9192],  # gate2 -> Block C porch
    "run_library": [80.1270, 12.9165, 80.1305, 12.9134],  # gate2 -> Library annexe
}

def osrm(a, b):
    url = (f"https://router.project-osrm.org/route/v1/driving/"
           f"{a[0]},{a[1]};{b[0]},{b[1]}?overview=full&geometries=geojson")
    with urllib.request.urlopen(url, timeout=25) as r:
        d = json.load(r)
    route = d["routes"][0]
    return route["geometry"]["coordinates"], round(route["distance"]), round(route["duration"])

def downsample(coords, n=140):
    if len(coords) <= n:
        return [[round(c[0], 5), round(c[1], 5)] for c in coords]
    step = (len(coords) - 1) / (n - 1)
    out = []
    for i in range(n):
        c = coords[round(i * step)]
        out.append([round(c[0], 5), round(c[1], 5)])
    return out

lines = []
meta = []
for hid, hub in HUBS.items():
    coords, dist, dur = osrm(CITY, hub)
    pts = downsample(coords)
    lines.append(f'  "{hid}": {{\n    distanceKm: {round(dist/1000, 1)},\n    durationMin: {round(dur/60)},\n    coords: {json.dumps(pts)},\n  }},')
    meta.append((hid, round(dist/1000,1), round(dur/60), len(coords)))
    time.sleep(1)

runner_lines = []
for rid, r in RUNNER.items():
    coords, dist, dur = osrm(r[0:2], r[2:4])
    pts = downsample(coords, 40)
    runner_lines.append(f'  "{rid}": {{\n    distanceKm: {round(dist/1000, 2)},\n    durationMin: {round(dur/60)},\n    coords: {json.dumps(pts)},\n  }},')
    meta.append((rid, round(dist/1000,2), round(dur/60), len(coords)))
    time.sleep(1)

ts = "\n// Generated from real OSRM (OpenStreetMap) driving routes.\n"
ts += "// City pickup cluster: T. Nagar, Chennai [80.220, 13.040]\n"
ts += "export type BakedRoute = { distanceKm: number; durationMin: number; coords: [number, number][] };\n\n"
ts += "export const VAN_ROUTES: Record<string, BakedRoute> = {\n" + "\n".join(lines) + "\n};\n\n"
ts += "export const RUNNER_ROUTES: Record<string, BakedRoute> = {\n" + "\n".join(runner_lines) + "\n};\n"

open("/home/z/my-project/swiggy-circles/lib/routes.ts", "w").write(ts)
for m in meta:
    print(m)
print("written lib/routes.ts")

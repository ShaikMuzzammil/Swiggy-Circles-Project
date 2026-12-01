"use client";

// Hand-rolled SVG charts for the admin console — no chart library, full
// control over the dark theme, zero extra payload.

export function BarChart({ data, unit = "", height = 130 }: { data: { label: string; value: number; hint?: string }[]; unit?: string; height?: number }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  return (
    <div className="flex items-end gap-2" style={{ height }}>
      {data.map((d) => (
        <div key={d.label} className="group flex flex-1 flex-col items-center justify-end gap-1.5">
          <span className="stat-num text-[10px] font-bold text-zinc-400 opacity-0 transition group-hover:opacity-100">
            {unit}
            {d.value}
          </span>
          <div
            className="w-full rounded-t-md bg-gradient-to-t from-swiggy-deep/60 to-swiggy transition-all duration-500"
            style={{ height: `${Math.max(3, (d.value / max) * (height - 34))}px` }}
            title={`${d.label}: ${unit}${d.value}${d.hint ? ` (${d.hint})` : ""}`}
          />
          <span className="text-[10px] font-semibold text-zinc-500">{d.label}</span>
        </div>
      ))}
    </div>
  );
}

export function DonutChart({ segments, size = 130, thickness = 16 }: { segments: { label: string; value: number; color: string }[]; size?: number; thickness?: number }) {
  const total = Math.max(1, segments.reduce((s, x) => s + x.value, 0));
  const r = (size - thickness) / 2;
  const c = 2 * Math.PI * r;
  let acc = 0;
  return (
    <div className="flex items-center gap-4">
      <svg width={size} height={size} className="shrink-0 -rotate-90">
        {segments.map((s) => {
          const frac = s.value / total;
          const dash = `${frac * c} ${c}`;
          const offset = -acc * c;
          acc += frac;
          return <circle key={s.label} cx={size / 2} cy={size / 2} r={r} fill="none" stroke={s.color} strokeWidth={thickness} strokeDasharray={dash} strokeDashoffset={offset} strokeLinecap="butt" />;
        })}
        <circle cx={size / 2} cy={size / 2} r={r - thickness / 1.6} fill="#141417" />
      </svg>
      <div className="space-y-1.5">
        {segments.map((s) => (
          <div key={s.label} className="flex items-center gap-2 text-xs">
            <span className="h-2.5 w-2.5 rounded-sm" style={{ background: s.color }} />
            <span className="text-zinc-400">{s.label}</span>
            <span className="stat-num ml-auto font-bold text-white">{s.value}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function Funnel({ rows }: { rows: { title: string; icon: string; count: number }[] }) {
  const max = Math.max(1, ...rows.map((r) => r.count));
  return (
    <div className="space-y-2">
      {rows.map((r) => (
        <div key={r.title} className="flex items-center gap-3">
          <span className="w-32 shrink-0 truncate text-xs font-semibold text-zinc-400">
            {r.icon} {r.title}
          </span>
          <div className="h-5 flex-1 overflow-hidden rounded-md bg-white/5">
            <div className="flex h-full items-center rounded-md bg-gradient-to-r from-swiggy-deep/50 to-swiggy/80 px-2 transition-all duration-500" style={{ width: `${Math.max(6, (r.count / max) * 100)}%` }}>
              <span className="stat-num text-[10px] font-bold text-white">{r.count}</span>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export function HBar({ rows, unit = "" }: { rows: { label: string; value: number; color?: string }[]; unit?: string }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <div className="space-y-2.5">
      {rows.map((r) => (
        <div key={r.label} className="flex items-center gap-3">
          <span className="w-36 shrink-0 truncate text-xs font-semibold text-zinc-400">{r.label}</span>
          <div className="h-4 flex-1 overflow-hidden rounded-md bg-white/5">
            <div className="h-full rounded-md transition-all duration-500" style={{ width: `${Math.max(4, (r.value / max) * 100)}%`, background: r.color ?? "linear-gradient(90deg,#e06700,#fc8019)" }} />
          </div>
          <span className="stat-num w-14 text-right text-xs font-bold text-white">
            {unit}
            {r.value}
          </span>
        </div>
      ))}
    </div>
  );
}

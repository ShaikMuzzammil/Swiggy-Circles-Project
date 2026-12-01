"use client";

import { Badge } from "./ui";
import { STAGE_META, type OrderStage } from "@/lib/types";

export function StagePill({ stage }: { stage: OrderStage }) {
  const m = STAGE_META[stage];
  const tone =
    stage === "DELIVERED" ? "mint" : stage === "DISPATCHED" || stage === "OUT_FOR_DELIVERY" ? "orange" : "default";
  return (
    <Badge tone={tone}>
      {m.icon} {stage.replace(/_/g, " ").toLowerCase()}
    </Badge>
  );
}

export function KPI({ label, value, sub, tone = "default" }: { label: string; value: string; sub?: string; tone?: "default" | "orange" | "mint" | "sky" }) {
  const tones = { default: "text-white", orange: "text-swiggy", mint: "text-emerald-300", sky: "text-sky-300" };
  return (
    <div className="card p-4">
      <div className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">{label}</div>
      <div className={`stat-num mt-1.5 text-2xl font-extrabold tracking-tight ${tones[tone]}`}>{value}</div>
      {sub && <div className="mt-1 text-[11px] text-zinc-500">{sub}</div>}
    </div>
  );
}

export function AdminTable({ head, children }: { head: string[]; children: React.ReactNode }) {
  return (
    <div className="card overflow-x-auto">
      <table className="w-full min-w-[640px] text-left text-sm">
        <thead>
          <tr className="border-b border-line">
            {head.map((h) => (
              <th key={h} className="px-4 py-3 text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-line/60">{children}</tbody>
      </table>
    </div>
  );
}

"use client";

// The circle: members, invite code + QR, drop point, streak, live cart state.

import { useState } from "react";
import { Avatar, Badge, Button, LiveBadge, Sheet, Stat } from "@/components/ui";
import { api, useCart, useLive, useToast } from "@/lib/client";
import type { Circle, Hub } from "@/lib/types";

export default function CirclePage() {
  const { data } = useLive<{ circle: Circle; hubs: Hub[] }>("/api/circle", 10000);
  const { circle: localCircle, setCircle, hubId, setHubId, lines } = useCart();
  const { push } = useToast();
  const [joinOpen, setJoinOpen] = useState(false);
  const [joinName, setJoinName] = useState("");
  const [joinRoom, setJoinRoom] = useState("");

  const circle = data?.circle ?? localCircle;
  const hubs = data?.hubs ?? [];
  const hub = hubs.find((h) => h.id === hubId) ?? hubs[0];
  const yourLines = lines.filter((l) => l.memberId === circle.members[0]?.id).length;

  const saveDrop = (dropPointId: string) => {
    const next = { ...circle, hubId: hub?.id ?? circle.hubId, dropPointId };
    setCircle(next);
    push("Drop point saved for the whole circle", "ok");
  };

  const join = async () => {
    if (!joinName.trim()) return;
    try {
      const { circle: updated } = await api<{ circle: Circle }>("/api/circle", {
        method: "POST",
        body: JSON.stringify({ code: circle.joinCode, name: joinName, room: joinRoom }),
      });
      setCircle(updated);
      setJoinOpen(false);
      setJoinName("");
      push("Member joined the circle 🎉", "ok");
    } catch (e) {
      push(e instanceof Error ? e.message : "Join failed", "err");
    }
  };

  return (
    <div className="space-y-5">
      {/* Header card */}
      <div className="card relative overflow-hidden p-5 sm:p-6">
        <div className="pointer-events-none absolute -right-12 -top-12 h-44 w-44 rounded-full bg-swiggy/15 blur-3xl" />
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <LiveBadge label="ACTIVE CIRCLE" />
            <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight text-white">{circle.name}</h1>
            <div className="mt-1 text-sm text-zinc-400">
              {circle.campus} · hub: {hub?.name ?? "—"}
            </div>
          </div>
          <div className="text-right">
            <div className="font-display text-3xl font-semibold text-swiggy">🔥 {circle.streakDays}</div>
            <div className="text-[10px] uppercase tracking-wider text-zinc-500">day streak</div>
          </div>
        </div>

        {/* Members */}
        <div className="mt-5 flex flex-wrap gap-2">
          {circle.members.map((m) => (
            <div key={m.id} className="flex items-center gap-2 rounded-xl border border-line bg-surface2 px-3 py-2">
              <Avatar name={m.name} tint={m.tint} size={26} />
              <div>
                <div className="text-xs font-bold text-zinc-100">
                  {m.name} {m.isYou && <span className="text-zinc-500">(you)</span>}
                </div>
                <div className="text-[10px] text-zinc-500">Room {m.room}</div>
              </div>
              {m.id === circle.members[0].id && yourLines > 0 && <Badge tone="orange">{yourLines} items</Badge>}
            </div>
          ))}
          <button
            onClick={() => setJoinOpen(true)}
            className="flex items-center gap-2 rounded-xl border border-dashed border-zinc-600 px-3 py-2 text-xs font-bold text-zinc-400 hover:border-swiggy/60 hover:text-swiggy"
          >
            + join with code
          </button>
        </div>

        {/* Invite */}
        <div className="mt-5 grid gap-3 sm:grid-cols-[1fr_auto]">
          <div className="rounded-xl border border-line bg-surface2 p-4">
            <div className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">Invite code — share on the floor WhatsApp</div>
            <div className="mt-1.5 font-display text-2xl font-semibold tracking-[0.2em] text-swiggy">{circle.joinCode}</div>
          </div>
          <div className="grid place-items-center rounded-xl border border-line bg-surface2 p-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/api/invite/${circle.joinCode}/qr`} alt="Invite QR" className="h-20 w-20 rounded-lg bg-white p-1.5" />
          </div>
        </div>
      </div>

      {/* Drop point + hub */}
      <div className="grid gap-3 sm:grid-cols-3">
        <Stat value={circle.members.length} label="members" sub={`${lines.length} lines in the live cart`} tone="orange" />
        <Stat value={hub ? `₹${hub.hubPickupFee}` : "₹9"} label="hub pickup tier" sub={`doorstep +₹${hub?.doorstepFee ?? 29}`} />
        <Stat value={hub ? `${hub.distanceKm} km` : "—"} label="from city cluster" sub={`${hub?.windows.length ?? 4} batch windows daily`} />
      </div>

      <div className="card p-5">
        <h2 className="text-sm font-bold text-zinc-100">Where should the van stop?</h2>
        <p className="mt-1 text-xs text-zinc-500">One drop point for the whole circle — pick the counter closest to most rooms.</p>
        <div className="mt-4 space-y-2">
          {(hub?.dropPoints ?? []).map((d) => (
            <button
              key={d.id}
              onClick={() => saveDrop(d.id)}
              className={`flex w-full items-center justify-between rounded-xl border p-3.5 text-left transition ${
                circle.dropPointId === d.id ? "border-swiggy/60 bg-swiggy/10" : "border-line bg-surface2 hover:border-zinc-600"
              }`}
            >
              <div>
                <div className="text-sm font-semibold text-zinc-100">{d.name}</div>
                <div className="mt-0.5 text-xs text-zinc-500">
                  {d.walkMins} min walk · capacity {d.capacity} · {d.host}
                </div>
              </div>
              {circle.dropPointId === d.id && <Badge tone="orange">chosen</Badge>}
            </button>
          ))}
        </div>
      </div>

      <Sheet open={joinOpen} onClose={() => setJoinOpen(false)} title={`Join circle ${circle.joinCode}`}>
        <div className="space-y-3">
          <input
            value={joinName}
            onChange={(e) => setJoinName(e.target.value)}
            placeholder="Your name"
            className="w-full rounded-xl border border-line bg-surface2 px-4 py-3 text-sm text-zinc-100 placeholder-zinc-600 outline-none focus:border-swiggy/50"
          />
          <input
            value={joinRoom}
            onChange={(e) => setJoinRoom(e.target.value)}
            placeholder="Room (e.g. C-314)"
            className="w-full rounded-xl border border-line bg-surface2 px-4 py-3 text-sm text-zinc-100 placeholder-zinc-600 outline-none focus:border-swiggy/50"
          />
          <Button className="w-full" onClick={join}>
            Join the circle →
          </Button>
        </div>
      </Sheet>
    </div>
  );
}

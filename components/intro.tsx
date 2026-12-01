"use client";

// ─── Cinematic intro ─────────────────────────────────────────────────────────
// A 3-second opening title sequence, pure CSS (no animation library), skippable
// and shown once per session. Sets the tone: this is a product film, not a form.

import { useEffect, useState } from "react";

const WORDS_1 = ["Order", "together."];
const WORDS_2 = ["Pay", "₹9", "not", "₹54."];
const WORDS_3 = ["Stay", "hot."];

export function CinematicIntro() {
  // Hydration-safe: the server always renders nothing; after mount we decide
  // whether to play (once per session). The overlay appearing a frame later
  // is invisible to the eye.
  const [phase, setPhase] = useState<"show" | "exit" | "gone">("gone");

  useEffect(() => {
    if (sessionStorage.getItem("circles.intro.played")) return;
    setPhase("show");
  }, []);

  useEffect(() => {
    if (phase !== "show") return;
    const t1 = setTimeout(() => setPhase("exit"), 3400);
    return () => clearTimeout(t1);
  }, [phase]);

  useEffect(() => {
    if (phase === "exit") {
      sessionStorage.setItem("circles.intro.played", "1");
      const t = setTimeout(() => setPhase("gone"), 600);
      return () => clearTimeout(t);
    }
    if (phase === "gone") {
      sessionStorage.setItem("circles.intro.played", "1");
    }
  }, [phase]);

  if (phase === "gone") return null;

  const word = (text: string, i: number, delay: number, big = false) => (
    <span
      key={`${text}-${i}`}
      className={`intro-word ${big ? "font-display text-4xl font-semibold sm:text-6xl" : "font-display text-3xl font-semibold sm:text-5xl"}`}
      style={{ animationDelay: `${delay}s` }}
    >
      {text}&nbsp;
    </span>
  );

  return (
    <div className={`intro-stage ${phase === "exit" ? "intro-exit" : ""}`} onClick={() => setPhase("exit")}>
      <div className="intro-veil" />
      <div className="relative z-10 px-6 text-center">
        <div className="mb-5 flex items-center justify-center gap-2">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-swiggy to-swiggy-deep font-black text-white shadow-[0_8px_24px_-8px_rgba(252,128,25,0.9)]">C</span>
          <span className="text-xs font-bold uppercase tracking-[0.35em] text-zinc-400">Swiggy Circles</span>
        </div>
        <div className="min-h-[3.4rem] text-white sm:min-h-[4.2rem]">{WORDS_1.map((w, i) => word(w, i, 0.15 + i * 0.16))}</div>
        <div className="min-h-[3.4rem] sm:min-h-[4.2rem]">
          {WORDS_2.map((w, i) => (
            <span key={w} className={`intro-word font-display text-4xl font-semibold sm:text-6xl ${i === 1 ? "text-swiggy" : "text-white"}`} style={{ animationDelay: `${0.7 + i * 0.16}s` }}>
              {w}&nbsp;
            </span>
          ))}
        </div>
        <div className="min-h-[3.4rem] text-emerald-300 sm:min-h-[4.2rem]">{WORDS_3.map((w, i) => word(w, i, 1.45 + i * 0.16))}</div>
        <div className="mx-auto mt-6 h-[2px] w-56 intro-line" />
        <div className="intro-badge mt-5 text-xs font-semibold uppercase tracking-[0.3em] text-zinc-500">
          Food for Thought 2.0 · Campus batch delivery
        </div>
      </div>
      <button
        className="absolute bottom-8 right-8 rounded-full border border-white/15 px-4 py-2 text-xs font-semibold text-zinc-400 transition hover:text-white"
        onClick={(e) => {
          e.stopPropagation();
          setPhase("exit");
        }}
      >
        Skip intro →
      </button>
    </div>
  );
}

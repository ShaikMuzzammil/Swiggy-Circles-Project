"use client";

import { useEffect, useState } from "react";

const SCENES = [
  {
    kicker: "9:40 PM · Hostel Block C",
    line: "Four thousand eight hundred students.",
    sub: "One dinner rush. Thirty separate delivery apps open on thirty separate phones.",
    image: "/food/hero-campus.jpg",
  },
  {
    kicker: "The same biryani",
    line: "Thirty riders. Thirty trips.",
    sub: "The kitchen cooks it thirty times, the gate receives it thirty times, and three friends still owe each other ₹180.",
    image: "/food/biryani.jpg",
  },
  {
    kicker: "What if the campus ordered as one?",
    line: "One kitchen run. One rider. One bill.",
    sub: "A circle of friends, a shared cart, and a delivery fee that finally behaves like a group discount.",
    image: "/food/hero-spread.jpg",
  },
];

export function CinematicIntro() {
  const [scene, setScene] = useState(-1);
  const [done, setDone] = useState(true);

  useEffect(() => {
    let seen = true;
    try {
      seen = sessionStorage.getItem("sc_intro_seen") === "1";
    } catch {
      seen = false;
    }
    if (seen) return;
    setDone(false);
    setScene(0);
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
    };
  }, []);

  useEffect(() => {
    if (done || scene < 0) return;
    if (scene >= SCENES.length) return;
    const t = setTimeout(() => setScene((s) => s + 1), 2600);
    return () => clearTimeout(t);
  }, [scene, done]);

  useEffect(() => {
    if (done) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" || e.key === "Enter" || e.key === " ") finish();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [done]);

  function finish() {
    try {
      sessionStorage.setItem("sc_intro_seen", "1");
    } catch {
      /* private mode */
    }
    setDone(true);
    setScene(-1);
    document.body.style.overflow = "";
  }

  if (done) return null;

  const s = scene >= 0 && scene < SCENES.length ? SCENES[scene] : null;

  return (
    <div
      className="fixed inset-0 z-[100] overflow-hidden bg-[#050507]"
      onClick={() => (scene >= SCENES.length ? finish() : setScene((n) => n + 1))}
      role="dialog"
      aria-label="Swiggy Circles intro"
    >
      <div
        className="absolute inset-0 opacity-70"
        style={{
          background:
            "radial-gradient(900px 600px at 70% 20%, rgba(255,106,0,0.22), transparent 60%), radial-gradient(700px 500px at 20% 80%, rgba(140,124,255,0.16), transparent 60%)",
        }}
      />
      {s && (
        <div key={`bg-${scene}`} className="absolute inset-0 fade-in">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={s.image} alt="" className="kenburns h-full w-full object-cover opacity-45" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#050507] via-[#050507]/75 to-[#050507]/25" />
        </div>
      )}
      <div className="grid-bg absolute inset-0 opacity-60" />

      {/* moving route lines */}
      <svg className="absolute inset-0 h-full w-full" viewBox="0 0 1200 800" preserveAspectRatio="xMidYMid slice">
        {[
          "M-50 620 C240 560 340 380 620 340 C840 310 980 210 1250 120",
          "M-50 240 C180 260 360 340 520 470 C660 590 860 640 1250 700",
          "M420 -40 C450 160 500 300 640 420 C760 520 800 660 820 840",
        ].map((d, i) => (
          <path
            key={i}
            d={d}
            fill="none"
            stroke={i === 0 ? "rgba(255,106,0,0.5)" : "rgba(255,255,255,0.09)"}
            strokeWidth={i === 0 ? 2 : 1}
            strokeDasharray="6 10"
            className={i === 0 ? "route-dash" : ""}
          />
        ))}
      </svg>

      <button
        onClick={(e) => {
          e.stopPropagation();
          finish();
        }}
        className="absolute right-5 top-5 z-10 rounded-full border border-white/15 bg-white/5 px-4 py-2 text-[11.5px] font-medium text-white/70 backdrop-blur transition hover:bg-white/10 hover:text-white"
      >
        Skip intro
      </button>

      {s ? (
        <div key={scene} className="relative z-10 flex h-full flex-col justify-center px-6 sm:px-16 lg:px-24">
          <div className="rise-in max-w-4xl">
            <p className="eyebrow !text-[#ffb07a]">{s.kicker}</p>
            <h1 className="display mt-5 text-[clamp(2.6rem,7vw,5.8rem)] text-white">{s.line}</h1>
            <p className="mt-6 max-w-xl text-[14.5px] leading-relaxed text-white/60 sm:text-[16px]">{s.sub}</p>
          </div>
          <div className="absolute bottom-10 left-6 right-6 flex items-center gap-3 sm:left-16 sm:right-16 lg:left-24 lg:right-24">
            {SCENES.map((_, i) => (
              <span
                key={i}
                className={`h-[2px] flex-1 overflow-hidden rounded-full ${i === scene ? "bg-white/20" : "bg-white/10"}`}
              >
                {i === scene && <span className="intro-line block h-full w-full bg-[var(--color-brand)]" style={{ animationDuration: "2.6s" }} />}
                {i < scene && <span className="block h-full w-full bg-white/70" />}
              </span>
            ))}
            <span className="mono ml-2 text-[10px] text-white/40">0{scene + 1} / 03</span>
          </div>
        </div>
      ) : (
        <div className="relative z-10 flex h-full flex-col items-center justify-center px-6 text-center">
          <div className="rise-in flex flex-col items-center">
            <span className="relative grid h-20 w-20 place-items-center rounded-full gradient-brand shadow-[0_0_80px_rgba(255,106,0,0.55)]">
              <span className="absolute h-10 w-10 rounded-full border-[3px] border-black/80" />
              <span className="absolute h-3.5 w-3.5 rounded-full bg-black/80" />
            </span>
            <h2 className="display mt-8 text-[clamp(3rem,8vw,6rem)] text-white">
              Swiggy <span className="text-[var(--color-brand)]">Circles</span>
            </h2>
            <p className="mt-4 max-w-md text-[14px] leading-relaxed text-white/60">
              The campus orders as a group. One kitchen run instead of thirty rider trips.
            </p>
            <button
              className="btn btn-primary btn-lg mt-9"
              onClick={(e) => {
                e.stopPropagation();
                finish();
              }}
            >
              Enter the prototype
            </button>
            <p className="mono mt-5 text-[10.5px] text-white/35">FOOD FOR THOUGHT 2.0 · STUDENT CASE COMPETITION</p>
          </div>
        </div>
      )}
    </div>
  );
}

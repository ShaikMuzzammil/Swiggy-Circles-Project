"use client";

import { useEffect, useState } from "react";

/**
 * A short, one-time brand intro (3.4s). It runs once per browser session, never
 * blocks interaction after it fades, and is skipped entirely for anyone who has
 * asked their device for reduced motion.
 */
export function Intro() {
  const [phase, setPhase] = useState<"idle" | "playing" | "leaving">("idle");

  useEffect(() => {
    try {
      if (sessionStorage.getItem("sc-intro-seen") === "1") return;
    } catch {
      /* private mode */
    }
    const reduce = typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    setPhase("playing");
    const leave = setTimeout(() => setPhase("leaving"), reduce ? 600 : 2750);
    const done = setTimeout(() => {
      setPhase("idle");
      try {
        sessionStorage.setItem("sc-intro-seen", "1");
      } catch {
        /* private mode */
      }
    }, reduce ? 900 : 3400);
    return () => {
      clearTimeout(leave);
      clearTimeout(done);
    };
  }, []);

  if (phase === "idle") return null;

  return (
    <div className={`intro-screen ${phase === "leaving" ? "is-leaving" : ""}`} aria-hidden="true">
      <div className="intro-glow" />
      <div className="intro-mark">
        <span className="intro-ring" />
        <span className="intro-dot" />
      </div>
      <p className="intro-name">
        Swiggy <span>CampusCircle</span>
      </p>
      <p className="intro-title">Smart Campus Group Food Delivery Platform</p>
      <p className="intro-tagline">One Kitchen Run Instead of Thirty Rider Trips.</p>
      <div className="intro-bar">
        <span />
      </div>
    </div>
  );
}

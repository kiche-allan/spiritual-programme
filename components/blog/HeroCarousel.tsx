"use client";

import { useCallback, useEffect, useState } from "react";
import { HERO_SLIDES, type HeroSlide } from "@/lib/hero-images";

const INTERVAL_MS = 7000;

/**
 * Crossfading background carousel for the blog hero. The parent must be
 * `position: relative; overflow: hidden`. Photos are decorative; the heading
 * on top carries the meaning. Auto-advances, pauses while hovered, focused or
 * touched, and does not auto-advance for people who prefer reduced motion.
 */
export function HeroCarousel({ slides = HERO_SLIDES, soft = false }: { slides?: HeroSlide[]; soft?: boolean }) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [reduced, setReduced] = useState(false);
  const count = slides.length;

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(mq.matches);
    const onChange = () => setReduced(mq.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    if (paused || reduced) return;
    const id = window.setInterval(() => setIndex((i) => (i + 1) % count), INTERVAL_MS);
    return () => window.clearInterval(id);
  }, [paused, reduced, count]);

  const prev = useCallback(() => setIndex((i) => (i + count - 1) % count), [count]);
  const next = useCallback(() => setIndex((i) => (i + 1) % count), [count]);

  const btn: React.CSSProperties = {
    width: 44, height: 44, borderRadius: "50%", padding: 0, cursor: "pointer",
    display: "flex", alignItems: "center", justifyContent: "center",
    border: "1.5px solid rgba(255,255,255,.7)", background: "rgba(18,31,61,.55)", color: "#fff",
  };

  return (
    <div
      className="hero-carousel"
      style={{ position: "absolute", inset: 0 }}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      onTouchStart={() => setPaused(true)}
      onTouchEnd={() => setPaused(false)}
    >
      {slides.map((s, k) => (
        <div
          key={k}
          aria-hidden="true"
          style={{
            position: "absolute", inset: 0, background: s.gradient,
            opacity: k === index ? 1 : 0,
            transition: reduced ? "none" : "opacity .8s ease",
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={s.src}
            alt=""
            loading={k === 0 ? "eager" : "lazy"}
            decoding="async"
            referrerPolicy="no-referrer"
            onError={(e) => { e.currentTarget.style.display = "none"; }}
            style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
          />
        </div>
      ))}

      {/* Scrim keeps the white and gold text readable on any photo. */}
      <div
        aria-hidden="true"
        style={{
          position: "absolute", inset: 0, pointerEvents: "none",
          background: soft
            ? "linear-gradient(180deg,rgba(18,31,61,.15) 0%,rgba(18,31,61,.25) 60%,rgba(18,31,61,.65) 100%)"
            : "linear-gradient(180deg,rgba(18,31,61,.72) 0%,rgba(18,31,61,.58) 50%,rgba(18,31,61,.85) 100%)",
        }}
      />

      <div
        role="group"
        aria-roledescription="carousel"
        aria-label="Background photos"
        style={{
          position: "absolute", left: 0, right: 0, bottom: 12, zIndex: 2,
          display: "flex", alignItems: "center", justifyContent: "center", gap: 4,
        }}
      >
        <button type="button" aria-label="Previous photo" onClick={prev} style={btn}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>
        </button>
        {slides.map((_, k) => (
          <button
            key={k}
            type="button"
            aria-label={`Show photo ${k + 1} of ${count}`}
            aria-current={k === index ? "true" : undefined}
            onClick={() => setIndex(k)}
            style={{ width: 28, height: 44, padding: 0, border: 0, background: "transparent", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}
          >
            <span
              style={{
                display: "block", height: 8, borderRadius: 999,
                width: k === index ? 22 : 8,
                background: k === index ? "#E3C16F" : "rgba(255,255,255,.65)",
                transition: "width .3s ease",
              }}
            />
          </button>
        ))}
        <button type="button" aria-label="Next photo" onClick={next} style={btn}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg>
        </button>
      </div>
    </div>
  );
}

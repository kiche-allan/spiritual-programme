import type { HeroSlide } from "@/lib/hero-images";

/** Decorative wide photo that breaks up a long list. The gradient shows if the photo fails. */
export function PhotoBand({ slide }: { slide: HeroSlide }) {
  return (
    <div
      aria-hidden="true"
      style={{
        gridColumn: "1 / -1", height: 150, borderRadius: 14, overflow: "hidden",
        position: "relative", background: slide.gradient,
      }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={slide.src}
        alt=""
        loading="lazy"
        decoding="async"
        referrerPolicy="no-referrer"
        onError={(e) => { e.currentTarget.style.display = "none"; }}
        style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
      />
      <span style={{ position: "absolute", inset: 0, background: "linear-gradient(180deg,rgba(18,31,61,.15),rgba(18,31,61,.45))" }} />
    </div>
  );
}

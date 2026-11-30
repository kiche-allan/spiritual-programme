/**
 * Background photos for the blog hero carousel (6 slides).
 *
 * These use picsum.photos (free licence, stable per seed, same convention as
 * lib/card-image.ts), so they always load but are NOT themed. To use chosen
 * photos, replace each `src` with a direct image URL (for example from
 * Unsplash or Pexels) or a file under /public. `gradient` shows while the
 * photo loads and stays visible if it fails.
 * Suggested themes, in order: Rift Valley sunrise, an open Bible by lamplight,
 * Nairobi skyline at dusk, hands lifted in worship, Mount Kenya at dawn,
 * a path through a tea farm.
 */
export interface HeroSlide {
  src: string;
  gradient: string;
}

const photo = (seed: string) => `https://picsum.photos/seed/${seed}/1600/900`;

export const HERO_SLIDES: HeroSlide[] = [
  { src: photo("wwg-hero-sunrise"), gradient: "linear-gradient(180deg,#1b2a4e 0%,#7a4a5a 45%,#e8a05a 75%,#2b3a2a 100%)" },
  { src: photo("wwg-hero-lamp"), gradient: "radial-gradient(circle at 50% 70%,#d8a24a 0%,#4a3420 35%,#121a2e 80%)" },
  { src: photo("wwg-hero-city"), gradient: "linear-gradient(180deg,#141c3a 0%,#3c3a6a 50%,#c97a5a 85%,#1a1a24 100%)" },
  { src: photo("wwg-hero-worship"), gradient: "radial-gradient(circle at 50% 30%,#e9c46a 0%,#6b4a6a 30%,#151c36 75%)" },
  { src: photo("wwg-hero-mountain"), gradient: "linear-gradient(180deg,#26385e 0%,#8fa3bd 55%,#e6d6b8 80%,#2f4a3a 100%)" },
  { src: photo("wwg-hero-path"), gradient: "linear-gradient(180deg,#1d2b4a 0%,#5f8a6a 50%,#2e5a3a 100%)" },
];

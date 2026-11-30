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

/** 10 photos for the carousel at the top of the weeks archive (same swap rules as above). */
export const ARCHIVE_SLIDES: HeroSlide[] = [
  ["wwg-arc-dawn", "linear-gradient(180deg,#1b2a4e 0%,#7a4a5a 50%,#e8a05a 100%)"],
  ["wwg-arc-field", "linear-gradient(180deg,#1d2b4a 0%,#5f8a6a 60%,#2e5a3a 100%)"],
  ["wwg-arc-river", "linear-gradient(180deg,#1a2a44 0%,#4a7a9a 60%,#1f3a4a 100%)"],
  ["wwg-arc-hills", "linear-gradient(180deg,#26385e 0%,#8fa3bd 60%,#2f4a3a 100%)"],
  ["wwg-arc-night", "radial-gradient(circle at 50% 30%,#3c3a6a 0%,#151c36 75%)"],
  ["wwg-arc-lamp", "radial-gradient(circle at 50% 70%,#d8a24a 0%,#4a3420 40%,#121a2e 85%)"],
  ["wwg-arc-road", "linear-gradient(180deg,#141c3a 0%,#6b5a4a 60%,#2a2a24 100%)"],
  ["wwg-arc-rain", "linear-gradient(180deg,#1f2c44 0%,#556b82 70%,#26323f 100%)"],
  ["wwg-arc-harvest", "linear-gradient(180deg,#2a3a4a 0%,#c9a24a 65%,#6a4a2a 100%)"],
  ["wwg-arc-sky", "linear-gradient(180deg,#26385e 0%,#e6d6b8 85%)"],
].map(([seed, gradient]) => ({ src: photo(seed), gradient }));

/** Wide photo bands placed between groups of week cards. They cycle if there are more groups than photos. */
export const BAND_SLIDES: HeroSlide[] = [
  ["wwg-band-1", "linear-gradient(90deg,#1b2a4e,#7a4a5a,#e8a05a)"],
  ["wwg-band-2", "linear-gradient(90deg,#1d2b4a,#5f8a6a,#2e5a3a)"],
  ["wwg-band-3", "linear-gradient(90deg,#26385e,#8fa3bd,#e6d6b8)"],
  ["wwg-band-4", "linear-gradient(90deg,#141c3a,#3c3a6a,#c97a5a)"],
].map(([seed, gradient]) => ({ src: `https://picsum.photos/seed/${seed}/1600/500`, gradient }));

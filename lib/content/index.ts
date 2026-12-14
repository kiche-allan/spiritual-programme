// lib/content/index.ts
import type { DayContent } from "./types";

const WEEK_LOADERS: Record<number, () => Promise<{ default: DayContent[] }>> = {
  1: () => import("./week-1"),
  2: () => import("./week-2"),
  3: () => import("./week-3"),
  4: () => import("./week-4"),
  5: () => import("./week-5"),
  6: () => import("./week-6"),
  7: () => import("./week-7"),
  8: () => import("./week-8"),
  9: () => import("./week-9"),
  10: () => import("./week-10"),
  11: () => import("./week-11"),
  12: () => import("./week-12"),
  13: () => import("./week-13"),
  14: () => import("./week-14"),
  15: () => import("./week-15"), 
  16: () => import("./week-16"),
  17: () => import("./week-17"),
  18: () => import("./week-18"),
  19: () => import("./week-19"),
  20: () => import("./week-20"), 
  21: () => import("./week-21"),
  22: () => import("./week-22"),
  23: () => import("./week-23"),
  24: () => import("./week-24"),
  25: () => import("./week-25"),
  26: () => import("./week-26"),
  27: () => import("./week-27"),
  28: () => import("./week-28"),
  29: () => import("./week-29"),
  30: () => import("./week-30"),
  31: () => import("./week-31"),
  32: () => import("./week-32"),
  33: () => import("./week-33"),
  34: () => import("./week-34"),
  35: () => import("./week-35"),
  36: () => import("./week-36"),
  37: () => import("./week-37"),

};

export async function getWeekContentAsync(weekId: number): Promise<DayContent[] | null> {
  const loader = WEEK_LOADERS[weekId];
  if (!loader) return null;
  const mod = await loader();
  return mod.default;
}

// Synchronous version still works for server-side rendering
export { getWeekContent } from "./registry";
export type { DayContent };
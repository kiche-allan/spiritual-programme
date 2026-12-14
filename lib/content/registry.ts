// lib/content/registry.ts
// Synchronous registry for server-side rendering
// This keeps all imports static so getWeekContent is synchronous

import type { DayContent } from "./types";
import week1 from "./week-1";
import week2 from "./week-2";
import week3 from "./week-3";
import week4 from "./week-4";
import week5 from "./week-5";
import week6 from "./week-6";
import week7 from "./week-7";
import week_8 from "./week-8";
import week_9 from "./week-9";
import week_10 from "./week-10";
import week_11 from "./week-11";
import week_12 from "./week-12";
import week13 from "./week-13";
import week14 from "./week-14";
import week15 from "./week-15";
import week16 from "./week-16";
import week17 from "./week-17";
import week18 from "./week-18";
import week19 from "./week-19";
import week20 from "./week-20";
import week21 from "./week-21";
import week22 from "./week-22";
import week23 from "./week-23";
import week24 from "./week-24";
import week25 from "./week-25";
import week26 from "./week-26";
import week27 from "./week-27";
import week28 from "./week-28";
import week29 from "./week-29";
import week30 from "./week-30";
import week31 from "./week-31";
import week32 from "./week-32";
import week33 from "./week-33";
import week34 from "./week-34";
import week35 from "./week-35";
import week36 from "./week-36";
import week37 from "./week-37";



const CONTENT_REGISTRY: Record<number, DayContent[]> = {
  1: week1,
  2: week2,
  3: week3,
  4: week4,
  5: week5,
  6: week6,
  7: week7,
  8: week_8,
  9: week_9,
  10: week_10,
  11: week_11,
  12: week_12,
  13: week13,
  14: week14,
  15: week15,
  16: week16,
  17: week17,
  18: week18,
  19: week19,
  20: week20,
  21: week21,
  22: week22,
  23: week23,
  24: week24,
  25: week25,
  26: week26,
  27: week27,
  28: week28,
  29: week29,
  30: week30,
  31: week31,
  32: week32,
  33: week33,
  34: week34,
  35: week35,
  36: week36,
  37: week37

};

export function getWeekContent(weekId: number): DayContent[] | null {
  return CONTENT_REGISTRY[weekId] ?? null;
}

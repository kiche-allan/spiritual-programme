// lib/groups.ts — shared rules for small reading groups.
import { WEEKS_META } from "@/lib/weeks";

export const GROUP_LIMITS = {
  nameMin: 3, nameMax: 60,
  displayMin: 1, displayMax: 30,
  questionMin: 3, questionMax: 300,
  maxMembers: 50,
  maxLedPerUser: 5,
  maxJoinedPerUser: 20,
} as const;

// No 0/O/1/I so a code is easy to read out loud.
const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export function makeCode(rand: () => number = Math.random): string {
  let s = "";
  for (let i = 0; i < 6; i++) s += ALPHABET[Math.floor(rand() * ALPHABET.length)];
  return s;
}

export function normaliseCode(input: unknown): string | null {
  if (typeof input !== "string") return null;
  const c = input.toUpperCase().replace(/[^A-Z0-9]/g, "").replace(/^WWG/, "");
  return /^[A-Z0-9]{6}$/.test(c) ? c : null;
}

// eslint-disable-next-line no-control-regex
const CONTROL = /[\u0000-\u001f\u007f]/g;
const LINK = /(https?:\/\/|www\.|@)/i;

export function cleanText(s: unknown): string {
  return typeof s === "string" ? s.replace(CONTROL, " ").replace(/\s+/g, " ").trim() : "";
}

type Result<T> = { ok: true; value: T } | { ok: false; error: string };

export function validateName(input: unknown): Result<string> {
  const v = cleanText(input);
  if (v.length < GROUP_LIMITS.nameMin) return { ok: false, error: "Give the group a name of at least 3 characters." };
  if (v.length > GROUP_LIMITS.nameMax) return { ok: false, error: "That group name is too long." };
  if (LINK.test(v)) return { ok: false, error: "Please leave links and handles out of the group name." };
  return { ok: true, value: v };
}

export function validateDisplayName(input: unknown): Result<string> {
  const v = cleanText(input);
  if (v.length < GROUP_LIMITS.displayMin) return { ok: false, error: "Please enter the name your group should see." };
  if (v.length > GROUP_LIMITS.displayMax) return { ok: false, error: "That name is too long." };
  if (LINK.test(v)) return { ok: false, error: "Please use just your first name." };
  return { ok: true, value: v };
}

export function validateQuestion(input: unknown): Result<string> {
  const v = cleanText(input);
  if (v.length < GROUP_LIMITS.questionMin) return { ok: false, error: "Write a question of at least 3 characters." };
  if (v.length > GROUP_LIMITS.questionMax) return { ok: false, error: "That question is too long (300 characters at most)." };
  return { ok: true, value: v };
}

export function validateWeek(input: unknown): Result<number> {
  const n = typeof input === "number" ? input : Number.NaN;
  if (!Number.isInteger(n) || !WEEKS_META.some(w => w.id === n)) return { ok: false, error: "That week does not exist." };
  return { ok: true, value: n };
}

export function validateDay(input: unknown): Result<number> {
  const n = typeof input === "number" ? input : Number.NaN;
  if (!Number.isInteger(n) || n < 1 || n > 7) return { ok: false, error: "Day must be between 1 and 7." };
  return { ok: true, value: n };
}

export interface MemberView {
  userId: string;
  name: string;
  isLeader: boolean;
  isMe: boolean;
  days: number[]; // day numbers this member has read, for the group's week
}

export interface GroupView {
  member: true;
  code: string;
  name: string;
  weekId: number;
  weekTitle: string;
  totalDays: number;
  isLeader: boolean;
  members: MemberView[];
  questions: Record<string, string>;
  nextDay: number | null; // first day the viewer has not read
}

export interface GroupPreview {
  member: false;
  code: string;
  name: string;
  weekTitle: string;
  memberCount: number;
}

export interface GroupListItem {
  code: string;
  name: string;
  weekTitle: string;
  memberCount: number;
  isLeader: boolean;
}

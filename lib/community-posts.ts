// lib/community-posts.ts — shared rules for reader-written posts.

export const KINDS = {
  reflection: "Reflection",
  testimony: "Testimony",
  "bible-study": "Bible study",
  prayer: "Prayer",
} as const;
export type Kind = keyof typeof KINDS;

export const LIMITS = {
  titleMin: 5, titleMax: 120,
  wordsMin: 40, wordsMax: 1200,
  nameMin: 2, nameMax: 60,
  townMax: 60,
  maxPending: 3,
  maxPerDay: 5,
} as const;

export interface PublicCommunityPost {
  id: string;
  slug: string;
  title: string;
  kind: Kind;
  body: string;
  author_name: string;
  author_town: string | null;
  published_at: string;
}

export interface CommunityListItem {
  slug: string;
  title: string;
  kind: Kind;
  excerpt: string;
  author_name: string;
  author_town: string | null;
  published_at: string;
  readingTime: number;
}

const LINK = /(https?:\/\/|www\.|\b[a-z0-9-]+\.(com|org|net|co|ke|io|me|tv|info|xyz|app|link)\b)/i;
const PHONE = /(\+?\d[\d\s().-]{8,}\d)/;
// eslint-disable-next-line no-control-regex
const CONTROL = /[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g;

export function clean(s: unknown): string {
  return typeof s === "string" ? s.replace(CONTROL, "").replace(/\r\n/g, "\n").trim() : "";
}

export function wordCount(text: string): number {
  return text.split(/\s+/).filter(Boolean).length;
}

export function readingTime(text: string): number {
  return Math.max(1, Math.ceil(wordCount(text) / 200));
}

export function excerptOf(body: string, max = 170): string {
  const first = body.split(/\n\s*\n/)[0]?.replace(/\s+/g, " ").trim() ?? "";
  return first.length > max ? `${first.slice(0, max).trimEnd()}…` : first;
}

export function slugify(title: string): string {
  const base = title
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60)
    .replace(/-+$/g, "");
  const suffix = Math.random().toString(36).slice(2, 6);
  return `${base || "post"}-${suffix}`;
}

export interface Submission {
  title: string;
  kind: Kind;
  body: string;
  authorName: string;
  authorTown: string | null;
}

export function validateSubmission(input: unknown): { ok: true; value: Submission } | { ok: false; error: string } {
  const i = (input ?? {}) as Record<string, unknown>;
  const title = clean(i.title);
  const body = clean(i.body);
  const authorName = clean(i.authorName).replace(/\s+/g, " ");
  const authorTown = clean(i.authorTown).replace(/\s+/g, " ") || null;
  const kind = i.kind as Kind;

  if (!(kind in KINDS)) return { ok: false, error: "Choose what kind of post this is." };
  if (title.length < LIMITS.titleMin || title.length > LIMITS.titleMax)
    return { ok: false, error: `Title must be ${LIMITS.titleMin} to ${LIMITS.titleMax} characters.` };
  const words = wordCount(body);
  if (words < LIMITS.wordsMin) return { ok: false, error: `Please write at least ${LIMITS.wordsMin} words.` };
  if (words > LIMITS.wordsMax || body.length > 12000)
    return { ok: false, error: `Please keep it under ${LIMITS.wordsMax} words.` };
  if (authorName.length < LIMITS.nameMin || authorName.length > LIMITS.nameMax)
    return { ok: false, error: "Add the name you want shown on your post." };
  if (authorTown && authorTown.length > LIMITS.townMax) return { ok: false, error: "Town is too long." };
  if (LINK.test(title) || LINK.test(body) || LINK.test(authorName) || (authorTown && LINK.test(authorTown)))
    return { ok: false, error: "Please remove web links and website names. Posts can't include links." };
  if (PHONE.test(body) || PHONE.test(title))
    return { ok: false, error: "Please remove phone numbers from your post." };

  return { ok: true, value: { title, kind, body, authorName, authorTown } };
}

/** Comma-separated ADMIN_EMAILS env var, lower-cased. Empty means nobody is admin. */
export function isAdminEmail(email: string | null | undefined): boolean {
  if (!email) return false;
  const list = (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map(s => s.trim().toLowerCase())
    .filter(Boolean);
  return list.includes(email.toLowerCase());
}

export function toListItem(p: PublicCommunityPost): CommunityListItem {
  return {
    slug: p.slug, title: p.title, kind: p.kind,
    excerpt: excerptOf(p.body),
    author_name: p.author_name, author_town: p.author_town,
    published_at: p.published_at, readingTime: readingTime(p.body),
  };
}

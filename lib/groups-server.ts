// lib/groups-server.ts — server-only helpers. Groups are read and written through
// the service role, so every route must check who is asking before it touches data.
import { NextResponse } from "next/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getServiceClient } from "@/lib/supabase";
import { getRequestUser, hasSupabaseEnv } from "@/lib/supabase/server";
import { WEEKS_META } from "@/lib/weeks";
import { normaliseCode, type GroupView, type MemberView } from "@/lib/groups";

export interface GroupRow {
  id: string;
  code: string;
  name: string;
  week_id: number;
  leader_id: string;
  created_at: string;
}

export const weekOf = (id: number) => WEEKS_META.find(w => w.id === id);

export function jsonError(error: string, status: number) {
  return NextResponse.json({ error }, { status, headers: { "Cache-Control": "no-store" } });
}

export function json(body: unknown, status = 200) {
  return NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

/** Signed-in user plus a service client, or a ready-made error response. */
export async function requireUser(req: Request) {
  if (!hasSupabaseEnv() || !process.env.SUPABASE_SERVICE_ROLE_KEY)
    return { error: jsonError("Groups are not available right now.", 503) } as const;
  const session = await getRequestUser(req);
  if (!session) return { error: jsonError("Please sign in to use groups.", 401) } as const;
  return { user: session.user, db: getServiceClient() } as const;
}

export async function findGroup(db: SupabaseClient, rawCode: string): Promise<GroupRow | null> {
  const code = normaliseCode(rawCode);
  if (!code) return null;
  const { data } = await db.from("groups").select("id, code, name, week_id, leader_id, created_at").eq("code", code).maybeSingle();
  return (data as GroupRow | null) ?? null;
}

export async function isMember(db: SupabaseClient, groupId: string, userId: string): Promise<boolean> {
  const { data } = await db.from("group_members").select("user_id").eq("group_id", groupId).eq("user_id", userId).maybeSingle();
  return Boolean(data);
}

/** Full view for a member: who has read which day of the group's week (ticks only, never notes). */
export async function buildView(db: SupabaseClient, g: GroupRow, viewerId: string): Promise<GroupView> {
  const [{ data: members }, { data: qs }] = await Promise.all([
    db.from("group_members").select("user_id, display_name, joined_at").eq("group_id", g.id).order("joined_at"),
    db.from("group_questions").select("day, question").eq("group_id", g.id),
  ]);
  const ids = (members ?? []).map(m => m.user_id as string);
  const { data: prog } = ids.length
    ? await db.from("progress").select("user_id, day").eq("week", g.week_id).in("user_id", ids)
    : { data: [] as { user_id: string; day: number }[] };
  const byUser = new Map<string, number[]>();
  for (const p of prog ?? []) {
    const list = byUser.get(p.user_id as string) ?? [];
    list.push(p.day as number);
    byUser.set(p.user_id as string, list);
  }
  const week = weekOf(g.week_id);
  const total = week?.totalDays ?? 7;
  const mine = new Set(byUser.get(viewerId) ?? []);
  let nextDay: number | null = null;
  for (let d = 1; d <= total; d++) if (!mine.has(d)) { nextDay = d; break; }

  const list: MemberView[] = (members ?? []).map(m => ({
    userId: m.user_id as string,
    name: m.display_name as string,
    isLeader: m.user_id === g.leader_id,
    isMe: m.user_id === viewerId,
    days: (byUser.get(m.user_id as string) ?? []).sort((a, b) => a - b),
  }));
  return {
    member: true,
    code: g.code,
    name: g.name,
    weekId: g.week_id,
    weekTitle: week?.title ?? `Week ${g.week_id}`,
    totalDays: total,
    isLeader: g.leader_id === viewerId,
    members: list,
    questions: Object.fromEntries((qs ?? []).map(q => [String(q.day), q.question as string])),
    nextDay,
  };
}

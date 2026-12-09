// app/api/groups/route.ts — my groups (GET) and create a group (POST).
import { NextRequest } from "next/server";
import { GROUP_LIMITS, makeCode, validateDisplayName, validateName, validateWeek, type GroupListItem } from "@/lib/groups";
import { json, jsonError, requireUser, weekOf } from "@/lib/groups-server";
import { logError } from "@/lib/logger";

export async function GET(req: NextRequest) {
  const s = await requireUser(req);
  if ("error" in s) return s.error;
  const { data: mine, error } = await s.db.from("group_members").select("group_id").eq("user_id", s.user.id);
  if (error) { logError("groups.list_failed", error); return jsonError("Could not load your groups.", 500); }
  const ids = (mine ?? []).map(m => m.group_id as string);
  if (ids.length === 0) return json({ groups: [] });
  const [{ data: groups }, { data: counts }] = await Promise.all([
    s.db.from("groups").select("id, code, name, week_id, leader_id").in("id", ids).order("created_at", { ascending: false }),
    s.db.from("group_members").select("group_id").in("group_id", ids),
  ]);
  const n = new Map<string, number>();
  for (const c of counts ?? []) n.set(c.group_id as string, (n.get(c.group_id as string) ?? 0) + 1);
  const out: GroupListItem[] = (groups ?? []).map(g => ({
    code: g.code as string,
    name: g.name as string,
    weekTitle: weekOf(g.week_id as number)?.title ?? `Week ${g.week_id}`,
    memberCount: n.get(g.id as string) ?? 1,
    isLeader: g.leader_id === s.user.id,
  }));
  return json({ groups: out });
}

export async function POST(req: NextRequest) {
  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return jsonError("Invalid request.", 400); }
  const name = validateName(body.name);
  if (!name.ok) return jsonError(name.error, 400);
  const week = validateWeek(body.weekId);
  if (!week.ok) return jsonError(week.error, 400);
  const display = validateDisplayName(body.displayName);
  if (!display.ok) return jsonError(display.error, 400);

  const s = await requireUser(req);
  if ("error" in s) return s.error;

  const { count: led } = await s.db.from("groups").select("id", { count: "exact", head: true }).eq("leader_id", s.user.id);
  if ((led ?? 0) >= GROUP_LIMITS.maxLedPerUser) return jsonError("You already lead 5 groups. Close one before starting another.", 429);

  for (let attempt = 0; attempt < 5; attempt++) {
    const code = makeCode();
    const { data, error } = await s.db
      .from("groups").insert({ code, name: name.value, week_id: week.value, leader_id: s.user.id })
      .select("id, code").single();
    if (error) {
      if (error.code === "23505") continue; // code collision, try another
      logError("groups.create_failed", error);
      return jsonError("Could not create the group. Please try again.", 500);
    }
    const { error: mErr } = await s.db.from("group_members").insert({ group_id: data.id, user_id: s.user.id, display_name: display.value });
    if (mErr) {
      logError("groups.create_member_failed", mErr);
      await s.db.from("groups").delete().eq("id", data.id);
      return jsonError("Could not create the group. Please try again.", 500);
    }
    return json({ code: data.code }, 201);
  }
  return jsonError("Could not create the group. Please try again.", 500);
}

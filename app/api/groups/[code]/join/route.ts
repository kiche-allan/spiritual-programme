// POST /api/groups/[code]/join — join with the invite code. Joining is the consent to share read ticks.
import { NextRequest } from "next/server";
import { GROUP_LIMITS, validateDisplayName } from "@/lib/groups";
import { findGroup, isMember, json, jsonError, requireUser } from "@/lib/groups-server";
import { logError } from "@/lib/logger";

export async function POST(req: NextRequest, { params }: { params: Promise<{ code: string }> }) {
  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return jsonError("Invalid request.", 400); }
  const display = validateDisplayName(body.displayName);
  if (!display.ok) return jsonError(display.error, 400);

  const s = await requireUser(req);
  if ("error" in s) return s.error;
  const g = await findGroup(s.db, (await params).code);
  if (!g) return jsonError("We could not find that group. Check the code and try again.", 404);
  if (await isMember(s.db, g.id, s.user.id)) return json({ ok: true, already: true });

  const { count } = await s.db.from("group_members").select("user_id", { count: "exact", head: true }).eq("group_id", g.id);
  if ((count ?? 0) >= GROUP_LIMITS.maxMembers) return jsonError("This group is full.", 409);
  const { count: joined } = await s.db.from("group_members").select("group_id", { count: "exact", head: true }).eq("user_id", s.user.id);
  if ((joined ?? 0) >= GROUP_LIMITS.maxJoinedPerUser) return jsonError("You have joined as many groups as we allow. Leave one first.", 429);

  const { error } = await s.db.from("group_members").insert({ group_id: g.id, user_id: s.user.id, display_name: display.value });
  if (error) { logError("groups.join_failed", error); return jsonError("Could not join the group. Please try again.", 500); }
  return json({ ok: true }, 201);
}

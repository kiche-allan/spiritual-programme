// app/api/groups/[code]/route.ts — group detail (GET), change name or week (PATCH), close group (DELETE).
import { NextRequest } from "next/server";
import { validateName, validateWeek, type GroupPreview } from "@/lib/groups";
import { buildView, findGroup, isMember, json, jsonError, requireUser, weekOf } from "@/lib/groups-server";
import { logError } from "@/lib/logger";

type Ctx = { params: Promise<{ code: string }> };

export async function GET(req: NextRequest, { params }: Ctx) {
  const s = await requireUser(req);
  if ("error" in s) return s.error;
  const g = await findGroup(s.db, (await params).code);
  if (!g) return jsonError("We could not find that group. Check the code and try again.", 404);

  if (await isMember(s.db, g.id, s.user.id)) return json(await buildView(s.db, g, s.user.id));

  // Not a member yet: show only what someone needs to decide to join.
  const { count } = await s.db.from("group_members").select("user_id", { count: "exact", head: true }).eq("group_id", g.id);
  const preview: GroupPreview = { member: false, code: g.code, name: g.name, weekTitle: weekOf(g.week_id)?.title ?? `Week ${g.week_id}`, memberCount: count ?? 0 };
  return json(preview);
}

export async function PATCH(req: NextRequest, { params }: Ctx) {
  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return jsonError("Invalid request.", 400); }
  const patch: { name?: string; week_id?: number } = {};
  if (body.name !== undefined) { const v = validateName(body.name); if (!v.ok) return jsonError(v.error, 400); patch.name = v.value; }
  if (body.weekId !== undefined) { const v = validateWeek(body.weekId); if (!v.ok) return jsonError(v.error, 400); patch.week_id = v.value; }
  if (Object.keys(patch).length === 0) return jsonError("Nothing to change.", 400);

  const s = await requireUser(req);
  if ("error" in s) return s.error;
  const g = await findGroup(s.db, (await params).code);
  if (!g) return jsonError("Group not found.", 404);
  if (g.leader_id !== s.user.id) return jsonError("Only the group leader can do that.", 403);
  const { error } = await s.db.from("groups").update(patch).eq("id", g.id);
  if (error) { logError("groups.update_failed", error); return jsonError("Could not save that change.", 500); }
  // A new week means the old questions no longer fit.
  if (patch.week_id && patch.week_id !== g.week_id) await s.db.from("group_questions").delete().eq("group_id", g.id);
  return json({ ok: true });
}

export async function DELETE(req: NextRequest, { params }: Ctx) {
  const s = await requireUser(req);
  if ("error" in s) return s.error;
  const g = await findGroup(s.db, (await params).code);
  if (!g) return jsonError("Group not found.", 404);
  if (g.leader_id !== s.user.id) return jsonError("Only the group leader can close the group.", 403);
  const { error } = await s.db.from("groups").delete().eq("id", g.id);
  if (error) { logError("groups.delete_failed", error); return jsonError("Could not close the group.", 500); }
  return json({ ok: true });
}

// POST /api/groups/[code]/leave — leave a group. The leader closes the group instead of leaving.
import { NextRequest } from "next/server";
import { findGroup, json, jsonError, requireUser } from "@/lib/groups-server";

export async function POST(req: NextRequest, { params }: { params: Promise<{ code: string }> }) {
  const s = await requireUser(req);
  if ("error" in s) return s.error;
  const g = await findGroup(s.db, (await params).code);
  if (!g) return jsonError("Group not found.", 404);
  if (g.leader_id === s.user.id) return jsonError("You lead this group. Close it instead of leaving.", 409);
  await s.db.from("group_members").delete().eq("group_id", g.id).eq("user_id", s.user.id);
  return json({ ok: true });
}

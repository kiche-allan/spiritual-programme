// DELETE /api/groups/[code]/members/[userId] — the leader removes a member.
import { NextRequest } from "next/server";
import { findGroup, json, jsonError, requireUser } from "@/lib/groups-server";

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ code: string; userId: string }> }) {
  const s = await requireUser(req);
  if ("error" in s) return s.error;
  const { code, userId } = await params;
  const g = await findGroup(s.db, code);
  if (!g) return jsonError("Group not found.", 404);
  if (g.leader_id !== s.user.id) return jsonError("Only the group leader can remove people.", 403);
  if (userId === g.leader_id) return jsonError("The leader cannot be removed.", 400);
  await s.db.from("group_members").delete().eq("group_id", g.id).eq("user_id", userId);
  return json({ ok: true });
}

// PUT /api/groups/[code]/question — the leader sets (or clears) the discussion question for a day.
import { NextRequest } from "next/server";
import { validateDay, validateQuestion } from "@/lib/groups";
import { findGroup, json, jsonError, requireUser } from "@/lib/groups-server";
import { logError } from "@/lib/logger";

export async function PUT(req: NextRequest, { params }: { params: Promise<{ code: string }> }) {
  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return jsonError("Invalid request.", 400); }
  const day = validateDay(body.day);
  if (!day.ok) return jsonError(day.error, 400);
  const clearing = typeof body.question === "string" && body.question.trim() === "";
  const q = clearing ? null : validateQuestion(body.question);
  if (q && !q.ok) return jsonError(q.error, 400);

  const s = await requireUser(req);
  if ("error" in s) return s.error;
  const g = await findGroup(s.db, (await params).code);
  if (!g) return jsonError("Group not found.", 404);
  if (g.leader_id !== s.user.id) return jsonError("Only the group leader can set questions.", 403);

  if (clearing) {
    await s.db.from("group_questions").delete().eq("group_id", g.id).eq("day", day.value);
    return json({ ok: true });
  }
  const { error } = await s.db.from("group_questions").upsert({ group_id: g.id, day: day.value, question: (q as { value: string }).value });
  if (error) { logError("groups.question_failed", error); return jsonError("Could not save the question.", 500); }
  return json({ ok: true });
}

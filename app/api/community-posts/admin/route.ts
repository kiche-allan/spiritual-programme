// Admin-only: list posts by status, approve (optionally edited), reject, or unpublish.
import { NextRequest, NextResponse } from "next/server";
import { getRequestUser } from "@/lib/supabase/server";
import { getServiceClient } from "@/lib/supabase";
import { clean, isAdminEmail, validateSubmission } from "@/lib/community-posts";

async function requireAdmin(req: NextRequest) {
  const session = await getRequestUser(req);
  if (!session || !session.user.email_confirmed_at) return null;
  return isAdminEmail(session.user.email) ? session : null;
}

export async function GET(req: NextRequest) {
  if (!(await requireAdmin(req))) return NextResponse.json({ error: "Not authorised." }, { status: 403 });
  const status = req.nextUrl.searchParams.get("status") ?? "pending";
  if (!["pending", "published", "rejected"].includes(status))
    return NextResponse.json({ error: "Bad status." }, { status: 400 });
  const db = getServiceClient();
  const { data, error } = await db
    .from("community_posts")
    .select("id, slug, title, kind, body, author_name, author_town, status, reject_reason, created_at, published_at")
    .eq("status", status)
    .order("created_at", { ascending: false })
    .limit(100);
  if (error) return NextResponse.json({ error: "Could not load posts." }, { status: 500 });

  const ids = (data ?? []).map(p => p.id);
  const reports: Record<string, number> = {};
  if (ids.length) {
    const { data: rs } = await db.from("community_post_reports").select("post_id").in("post_id", ids);
    (rs ?? []).forEach(r => { reports[r.post_id] = (reports[r.post_id] ?? 0) + 1; });
  }
  const posts = (data ?? []).map(p => ({ ...p, reports: reports[p.id] ?? 0 }));
  return NextResponse.json({ posts }, { headers: { "Cache-Control": "no-store" } });
}

export async function PATCH(req: NextRequest) {
  if (!(await requireAdmin(req))) return NextResponse.json({ error: "Not authorised." }, { status: 403 });
  let j: Record<string, unknown> = {};
  try { j = await req.json(); } catch { return NextResponse.json({ error: "Invalid request." }, { status: 400 }); }
  const id = clean(j.id);
  const action = clean(j.action);
  if (!id || !["approve", "reject", "unpublish"].includes(action))
    return NextResponse.json({ error: "Bad request." }, { status: 400 });

  const db = getServiceClient();
  const now = new Date().toISOString();
  let update: Record<string, unknown>;

  if (action === "approve") {
    update = { status: "published", published_at: now, reviewed_at: now, reject_reason: null };
    if (j.title !== undefined || j.body !== undefined) {
      const { data: cur } = await db.from("community_posts").select("title, kind, body, author_name, author_town").eq("id", id).maybeSingle();
      if (!cur) return NextResponse.json({ error: "Post not found." }, { status: 404 });
      const v = validateSubmission({
        title: j.title ?? cur.title, kind: cur.kind, body: j.body ?? cur.body,
        authorName: cur.author_name, authorTown: cur.author_town,
      });
      if (!v.ok) return NextResponse.json({ error: v.error }, { status: 400 });
      update.title = v.value.title;
      update.body = v.value.body;
    }
  } else {
    update = { status: "rejected", reviewed_at: now, published_at: null, reject_reason: clean(j.reason).slice(0, 300) || null };
  }

  const { error } = await db.from("community_posts").update(update).eq("id", id);
  if (error) return NextResponse.json({ error: "Could not update the post." }, { status: 500 });
  return NextResponse.json({ ok: true });
}

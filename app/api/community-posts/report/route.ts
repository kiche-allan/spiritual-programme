// A signed-in reader reports a published post for review.
import { NextRequest, NextResponse } from "next/server";
import { getRequestUser } from "@/lib/supabase/server";
import { getServiceClient } from "@/lib/supabase";
import { clean } from "@/lib/community-posts";

export async function POST(req: NextRequest) {
  const session = await getRequestUser(req);
  if (!session) return NextResponse.json({ error: "Please sign in to report a post." }, { status: 401 });
  let json: { slug?: unknown; reason?: unknown } = {};
  try { json = await req.json(); } catch { /* handled below */ }
  const slug = clean(json.slug);
  const reason = clean(json.reason).slice(0, 300) || null;
  if (!slug) return NextResponse.json({ error: "Missing post." }, { status: 400 });

  const db = getServiceClient();
  const { data: post } = await db.from("community_posts").select("id").eq("slug", slug).eq("status", "published").maybeSingle();
  if (!post) return NextResponse.json({ error: "Post not found." }, { status: 404 });

  const { error } = await session.client
    .from("community_post_reports").insert({ post_id: post.id, user_id: session.user.id, reason });
  if (error && error.code !== "23505") return NextResponse.json({ error: "Could not send your report." }, { status: 500 });
  return NextResponse.json({ ok: true });
}

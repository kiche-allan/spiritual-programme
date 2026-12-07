// app/api/community-posts/route.ts — public list (GET) and submit-for-review (POST).
import { NextRequest, NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";
import { getRequestUser, hasSupabaseEnv } from "@/lib/supabase/server";
import { LIMITS, slugify, toListItem, validateSubmission, type PublicCommunityPost } from "@/lib/community-posts";
import { logError } from "@/lib/logger";

export async function GET() {
  if (!hasSupabaseEnv()) return NextResponse.json({ posts: [] });
  const { data, error } = await supabase
    .from("community_posts")
    .select("id, slug, title, kind, body, author_name, author_town, published_at")
    .eq("status", "published")
    .order("published_at", { ascending: false })
    .limit(60);
  if (error) {
    logError("community.list_failed", error);
    return NextResponse.json({ posts: [] });
  }
  return NextResponse.json(
    { posts: (data as PublicCommunityPost[]).map(toListItem) },
    { headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=120" } }
  );
}

export async function POST(req: NextRequest) {
  const session = await getRequestUser(req);
  if (!session) return NextResponse.json({ error: "Please sign in to share a post." }, { status: 401 });

  let json: unknown;
  try { json = await req.json(); } catch { return NextResponse.json({ error: "Invalid request." }, { status: 400 }); }
  const v = validateSubmission(json);
  if (!v.ok) return NextResponse.json({ error: v.error }, { status: 400 });

  const { user, client } = session;
  const { count: pending } = await client
    .from("community_posts").select("id", { count: "exact", head: true })
    .eq("user_id", user.id).eq("status", "pending");
  if ((pending ?? 0) >= LIMITS.maxPending)
    return NextResponse.json({ error: "You already have posts waiting for review. Please wait for those first." }, { status: 429 });

  const since = new Date(Date.now() - 24 * 3600 * 1000).toISOString();
  const { count: recent } = await client
    .from("community_posts").select("id", { count: "exact", head: true })
    .eq("user_id", user.id).gte("created_at", since);
  if ((recent ?? 0) >= LIMITS.maxPerDay)
    return NextResponse.json({ error: "That's enough posts for today. Please try again tomorrow." }, { status: 429 });

  const { error } = await client.from("community_posts").insert({
    user_id: user.id,
    slug: slugify(v.value.title),
    title: v.value.title,
    kind: v.value.kind,
    body: v.value.body,
    author_name: v.value.authorName,
    author_town: v.value.authorTown,
  });
  if (error) {
    logError("community.submit_failed", error);
    return NextResponse.json({ error: "Could not save your post. Please try again." }, { status: 500 });
  }
  return NextResponse.json({ ok: true }, { status: 201 });
}

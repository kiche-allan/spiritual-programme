// The signed-in author's own submissions, with their review status.
import { NextRequest, NextResponse } from "next/server";
import { getRequestUser } from "@/lib/supabase/server";

export async function GET(req: NextRequest) {
  const session = await getRequestUser(req);
  if (!session) return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  const { data, error } = await session.client
    .from("community_posts")
    .select("slug, title, status, reject_reason, created_at")
    .eq("user_id", session.user.id)
    .order("created_at", { ascending: false })
    .limit(20);
  if (error) return NextResponse.json({ posts: [] });
  return NextResponse.json({ posts: data ?? [] }, { headers: { "Cache-Control": "no-store" } });
}

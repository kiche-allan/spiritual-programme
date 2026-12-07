// app/blog/community/[slug]/page.tsx — a published reader-written post.
import { ViewTransition } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import Navbar from "@/components/Navbar";
import { ReadingProgress } from "@/components/blog/ReadingProgress";
import { PostReactions } from "@/components/blog/PostReactions";
import { PostComments } from "@/components/blog/PostComments";
import { InlineMarkdown } from "@/components/blog/InlineMarkdown";
import { ReportButton } from "@/components/community/ReportButton";
import { CardPhoto } from "@/components/ui/CardPhoto";
import { placeholderPhoto } from "@/lib/card-image";
import { supabase } from "@/lib/supabase";
import { hasSupabaseEnv } from "@/lib/supabase/server";
import { KINDS, excerptOf, readingTime, type PublicCommunityPost } from "@/lib/community-posts";
import { communityToCard } from "@/lib/community-cards";
import { shadeColor } from "@/lib/utils";

export const revalidate = 60;

async function load(slug: string): Promise<PublicCommunityPost | null> {
  if (!hasSupabaseEnv()) return null;
  const { data } = await supabase
    .from("community_posts")
    .select("id, slug, title, kind, body, author_name, author_town, published_at")
    .eq("slug", slug).eq("status", "published").maybeSingle();
  return (data as PublicCommunityPost | null) ?? null;
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const post = await load((await params).slug);
  if (!post) return { title: "Post not found · Walking With God" };
  return { title: `${post.title} · Walking With God`, description: excerptOf(post.body, 160) };
}

export default async function CommunityPostPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = await load(slug);
  if (!post) notFound();

  const card = communityToCard({
    slug: post.slug, title: post.title, kind: post.kind, excerpt: "",
    author_name: post.author_name, author_town: post.author_town,
    published_at: post.published_at, readingTime: readingTime(post.body),
  });
  const light = shadeColor(card.coverColor, 16);
  const dark = shadeColor(card.coverColor, -28);
  const date = new Date(post.published_at).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
  const paragraphs = post.body.split(/\n\s*\n/).map(p => p.trim()).filter(Boolean);
  const small = { fontFamily: "Lato,sans-serif", fontSize: 12, color: "rgba(255,255,255,.8)" } as const;

  return (
    <ViewTransition>
      <Navbar />
      <header
        className="blog-post-hero"
        style={{
          background: `linear-gradient(135deg, ${light} 0%, ${card.coverColor} 45%, ${dark} 100%)`,
          color: "#fff", padding: "96px 24px 60px",
        }}
      >
        <CardPhoto src={placeholderPhoto(`community-${post.slug}`, 1600, 800)} scrim="strong" />
        <span className="blog-cover-pattern" aria-hidden="true" style={{ zIndex: 0 }} />
        <div style={{ maxWidth: 780, margin: "0 auto", position: "relative", zIndex: 1 }}>
          <Link href="/blog" style={{
            fontFamily: "Lato,sans-serif", fontSize: 10, fontWeight: 700, letterSpacing: ".14em",
            textTransform: "uppercase", color: "rgba(255,255,255,.75)", textDecoration: "none",
            display: "inline-block", marginBottom: 26,
          }}>← Blog</Link>
          <div style={{ display: "flex", gap: 7, flexWrap: "wrap", marginBottom: 18 }}>
            {[KINDS[post.kind], "Community voice"].map(t => (
              <span key={t} style={{
                fontFamily: "Lato,sans-serif", fontSize: 9, fontWeight: 700, letterSpacing: ".12em",
                textTransform: "uppercase", padding: "3px 10px", borderRadius: 2,
                background: "rgba(255,255,255,.16)", color: "#fff", border: "1px solid rgba(255,255,255,.4)",
              }}>{t}</span>
            ))}
          </div>
          <h1 style={{
            fontFamily: "'Cormorant Garamond',Georgia,serif", fontSize: "clamp(2rem,5vw,3.4rem)",
            fontWeight: 300, lineHeight: 1.18, marginBottom: 22,
          }}>{post.title}</h1>
          <div style={{ display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
            <span style={{
              width: 34, height: 34, borderRadius: "50%", background: "#E3C16F", color: "#121F3D",
              display: "inline-flex", alignItems: "center", justifyContent: "center",
              fontFamily: "Lato,sans-serif", fontWeight: 700, fontSize: 14,
            }}>{post.author_name.charAt(0).toUpperCase()}</span>
            <span style={{ ...small, color: "#fff", fontWeight: 700, fontSize: 13 }}>{post.author_name}</span>
            {post.author_town && <><span style={small}>·</span><span style={small}>{post.author_town}</span></>}
            <span style={small}>·</span><span style={small}>{date}</span>
            <span style={small}>·</span><span style={small}>{card.readingTime} min read</span>
          </div>
        </div>
      </header>

      <div style={{ maxWidth: 740, margin: "0 auto", padding: "56px 24px 80px" }}>
        <ReadingProgress>
          <article className="article-prose">
            {paragraphs.map((p, i) => (
              <p key={i} className={i === 0 ? "opening-para" : undefined} style={{ whiteSpace: "pre-line" }}>
                <InlineMarkdown text={p} />
              </p>
            ))}
          </article>
        </ReadingProgress>

        <div style={{
          marginTop: 36, paddingTop: 16, borderTop: "1px solid var(--border)",
          display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8,
        }}>
          <span style={{ fontFamily: "Lato,sans-serif", fontSize: 12, color: "var(--tl)", lineHeight: 1.5, maxWidth: 440 }}>
            Written by a reader and read before publishing. It reflects their own words and experience.
          </span>
          <ReportButton slug={post.slug} />
        </div>

        <PostReactions slug={`community-${post.slug}`} />
        <PostComments slug={`community-${post.slug}`} />

        <div style={{
          marginTop: 52, paddingTop: 24, borderTop: "1px solid var(--border)",
          display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12,
        }}>
          <Link href="/blog" style={{ fontFamily: "Lato,sans-serif", fontSize: 11, fontWeight: 700, letterSpacing: ".1em", textTransform: "uppercase", color: "var(--tm)", textDecoration: "none" }}>← All Posts</Link>
          <Link href="/blog/write" style={{ fontFamily: "Lato,sans-serif", fontSize: 11, fontWeight: 700, letterSpacing: ".1em", textTransform: "uppercase", color: "var(--tm)", textDecoration: "none" }}>Share your own →</Link>
        </div>
      </div>
    </ViewTransition>
  );
}

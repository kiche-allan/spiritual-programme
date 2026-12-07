// components/blog/BlogCard.tsx
import Link from "next/link";
import type { BlogPost } from "@/lib/blog-content";
import { BlogCover } from "./BlogCover";
import { placeholderPhoto } from "@/lib/card-image";

/**
 * Card photo: the post's own `coverImage` when set, otherwise a stable
 * placeholder photo seeded by slug (picsum.photos serves free-licence photos).
 * Swap placeholders for chosen images by adding `coverImage` to a post.
 */
function cardImage(post: BlogPost): string {
  return post.coverImage ?? placeholderPhoto(post.slug);
}

interface Props {
  post: BlogPost;
  /** Where the card links. Defaults to the built-in post page. */
  href?: string;
  /** Shown only for reader-written posts. Built-in posts carry no byline. */
  byline?: string;
}

export function BlogCard({ post, href, byline }: Props) {
  const date = new Date(post.publishedAt).toLocaleDateString("en-GB", {
    day: "numeric", month: "short", year: "numeric",
  });

  const category = post.tags[0] || "Reflection";

  return (
    <Link href={href ?? `/blog/${post.slug}`} className="blog-grid-card">
      <BlogCover color={post.coverColor} title={post.title} eyebrow={category} image={cardImage(post)} />

      <div style={{ padding: "16px 18px 18px", display: "flex", flexDirection: "column", flex: 1 }}>
        <p style={{
          fontFamily: "Lato,sans-serif",
          fontSize: 13, lineHeight: 1.6,
          color: "var(--tm)", marginBottom: 14,
        }}>
          {post.excerpt.slice(0, 120)}{post.excerpt.length > 120 ? "…" : ""}
        </p>

        <div style={{
          display: "flex", alignItems: "center", gap: 8,
          paddingTop: 12, borderTop: "1px solid var(--border)",
          marginTop: "auto",
        }}>
          {byline && (
            <>
              <div style={{
                width: 22, height: 22, borderRadius: "50%",
                background: `${post.coverColor}18`,
                border: `1px solid ${post.coverColor}40`,
                display: "flex", alignItems: "center", justifyContent: "center",
                fontFamily: "Lato,sans-serif",
                fontSize: 10, fontWeight: 700, color: post.coverColor, flexShrink: 0,
              }}>
                {byline.charAt(0).toUpperCase()}
              </div>
              <span style={{ fontFamily: "Lato,sans-serif", fontSize: 11, color: "var(--tl)", fontWeight: 600 }}>
                {byline}
              </span>
              <span style={{ color: "var(--tl)", fontSize: 10 }}>·</span>
            </>
          )}
          <span style={{ fontFamily: "Lato,sans-serif", fontSize: 11, color: "var(--tl)" }}>{date}</span>
          <span style={{ color: "var(--tl)", fontSize: 10 }}>·</span>
          <span style={{ fontFamily: "Lato,sans-serif", fontSize: 11, color: "var(--tl)" }}>{post.readingTime} min</span>
        </div>
      </div>
    </Link>
  );
}

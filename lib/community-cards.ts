// lib/community-cards.ts — adapts a community post to the shape the blog cards use.
import type { BlogPost } from "@/lib/blog-content";
import { KINDS, type CommunityListItem } from "@/lib/community-posts";

export type CardPost = BlogPost & { href?: string; byline?: string };

const KIND_COLOUR: Record<string, string> = {
  reflection: "#1A3A6E",
  testimony: "#8A2040",
  "bible-study": "#2E6B50",
  prayer: "#5A2D82",
};

export function communityToCard(c: CommunityListItem): CardPost {
  return {
    slug: `community-${c.slug}`,
    title: c.title,
    subtitle: "",
    publishedAt: c.published_at,
    author: c.author_name,
    tags: [KINDS[c.kind], "Community"],
    coverColor: KIND_COLOUR[c.kind] ?? "#1A3A6E",
    coverImage: null,
    excerpt: c.excerpt,
    readingTime: c.readingTime,
    series: null, seriesPart: null, seriesTotal: null,
    content: [],
    href: `/blog/community/${c.slug}`,
    byline: c.author_town ? `${c.author_name}, ${c.author_town}` : c.author_name,
  };
}

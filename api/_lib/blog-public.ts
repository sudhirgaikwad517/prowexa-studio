import type { Article, BlogCta } from "../../src/lib/blog-article.js";
import { blogCta, getBlogSettings } from "./blog-settings.js";
import { query } from "./db.js";

export interface BlogSummary {
  title: string;
  slug: string;
  description: string;
  author: string;
  cover_image: string | null;
  published_at: string;
}
export interface BlogPost extends BlogSummary {
  updated_at: string | null;
  content: string;
  article: Article | null;
  cta: BlogCta | null;
}

// Only published rows and only public columns ever leave through these two functions.
const SUMMARY = "title, slug, description, author, cover_image, published_at";

export const listPublishedPosts = () =>
  query<BlogSummary>(`SELECT ${SUMMARY} FROM blogs WHERE is_published = true ORDER BY published_at DESC`);

export async function getPublishedPost(slug: string): Promise<BlogPost | null> {
  const [row] = await query(
    `SELECT ${SUMMARY}, updated_at, content, article, category FROM blogs WHERE slug = $1 AND is_published = true`,
    [slug],
  );
  if (!row) return null;
  const { category, ...post } = row;
  return { ...post, cta: blogCta(await getBlogSettings(), category, post.title) } as BlogPost;
}

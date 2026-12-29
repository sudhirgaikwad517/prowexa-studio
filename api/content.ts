import type { VercelRequest, VercelResponse } from "@vercel/node";
import { getPublishedPost, listPublishedPosts } from "./_lib/blog-public.js";
import { query } from "./_lib/db.js";
import { getBody, handleServerError, queryParam, requireDatabase, sendError, str } from "./_lib/http.js";

function slugify(text: string) {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 80);
}

// GET  /api/content?type=blogs|testimonials|case-studies  -> published items
// GET  /api/content?type=blogs&slug=...                     -> one published article
// POST /api/content?type=blogs|testimonials               -> public submission (hidden until approved)
export interface PublishedCounts {
  blogs: number;
  testimonials: number;
  caseStudies: number;
}

/** How many published items each content section has; empty sections are hidden from menus and search. */
export async function getPublishedCounts(): Promise<PublishedCounts> {
  const [row] = await query<{ blogs: number; testimonials: number; case_studies: number }>(
    `SELECT (SELECT COUNT(*)::int FROM blogs WHERE is_published = true) AS blogs,
            (SELECT COUNT(*)::int FROM testimonials WHERE is_published = true) AS testimonials,
            (SELECT COUNT(*)::int FROM case_studies WHERE is_published = true) AS case_studies`,
  );
  return { blogs: row.blogs, testimonials: row.testimonials, caseStudies: row.case_studies };
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (!requireDatabase(res)) return;
  const type = queryParam(req, "type");

  try {
    if (req.method === "GET") {
      res.setHeader("Cache-Control", "public, max-age=60, stale-while-revalidate=300");
      if (type === "summary") {
        return res.json({ success: true, data: await getPublishedCounts() });
      }
      if (type === "blogs") {
        const slug = queryParam(req, "slug");
        if (!slug) return res.json({ success: true, data: await listPublishedPosts() });
        const post = await getPublishedPost(slug.toLowerCase());
        return post ? res.json({ success: true, data: post }) : sendError(res, 404, "Article not found");
      }
      if (type === "testimonials") {
        return res.json({
          success: true,
          data: await query("SELECT * FROM testimonials WHERE is_published = true ORDER BY created_at DESC"),
        });
      }
      if (type === "case-studies") {
        return res.json({
          success: true,
          data: await query("SELECT * FROM case_studies WHERE is_published = true ORDER BY created_at DESC"),
        });
      }
      return sendError(res, 400, "Unknown content type");
    }

    if (req.method === "POST") {
      const body = getBody(req);

      if (type === "testimonials") {
        const name = str(body.name, 200);
        const role = str(body.role, 200);
        const quote = str(body.quote, 2000);
        if (!name || !role || !quote) return sendError(res, 400, "Name, role and review are required.");
        const rating = Math.min(5, Math.max(1, Number(body.rating) || 5));
        await query(
          `INSERT INTO testimonials (name, role, type, quote, company_or_course, rating, avatar_url)
           VALUES ($1, $2, $3, $4, $5, $6, $7)`,
          [
            name,
            role,
            body.type === "academy" ? "academy" : "client",
            quote,
            str(body.company_or_course, 200) || null,
            rating,
            str(body.avatar_url, 500) || null,
          ],
        );
        return res.status(201).json({ success: true });
      }

      if (type === "blogs") {
        const title = str(body.title, 300);
        const description = str(body.description, 1000);
        const content = str(body.content, 100000);
        if (!title || !description || !content) return sendError(res, 400, "Title, summary and content are required.");
        // Suffix keeps slugs unique even when two submissions share a title.
        const slug = `${slugify(str(body.slug, 120) || title)}-${Date.now().toString(36)}`;
        await query(
          `INSERT INTO blogs (title, slug, description, content, cover_image, author)
           VALUES ($1, $2, $3, $4, $5, $6)`,
          [title, slug, description, content, str(body.cover_image, 500) || null, str(body.author, 200) || "Guest Author"],
        );
        return res.status(201).json({ success: true });
      }

      return sendError(res, 400, "Unknown content type");
    }

    return sendError(res, 405, "Method not allowed");
  } catch (err) {
    return handleServerError(res, err);
  }
}

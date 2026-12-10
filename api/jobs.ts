import type { VercelRequest, VercelResponse } from "@vercel/node";
import { query } from "./_lib/db.js";
import { handleServerError, requireDatabase, sendError } from "./_lib/http.js";

export const PUBLIC_JOB_COLUMNS = `id, slug, title, department, location, employment_type, experience, salary_range,
  summary, description, responsibilities, requirements, created_at`;

// GET /api/jobs -> open positions for the careers page; ?slug= -> one open position
export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "GET") return sendError(res, 405, "Method not allowed");
  if (!requireDatabase(res)) return;

  try {
    res.setHeader("Cache-Control", "public, max-age=60, stale-while-revalidate=300");
    const slug = typeof req.query.slug === "string" ? req.query.slug.slice(0, 120) : "";
    if (slug) {
      const rows = await query(`SELECT ${PUBLIC_JOB_COLUMNS} FROM jobs WHERE slug = $1 AND is_open = true`, [slug]);
      if (!rows[0]) return sendError(res, 404, "This opening is closed or does not exist");
      return res.json({ success: true, data: rows[0] });
    }
    const data = await query(
      `SELECT ${PUBLIC_JOB_COLUMNS} FROM jobs WHERE is_open = true ORDER BY sort_order ASC, created_at DESC`,
    );
    return res.json({ success: true, data });
  } catch (err) {
    return handleServerError(res, err);
  }
}

import type { VercelRequest, VercelResponse } from "@vercel/node";
import { query } from "./_lib/db.js";
import { handleServerError, requireDatabase, sendError } from "./_lib/http.js";

export const PUBLIC_JOB_COLUMNS = `id, title, department, location, employment_type, experience, salary_range,
  summary, description, responsibilities, requirements, created_at`;

// GET /api/jobs -> open positions for the careers page
export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "GET") return sendError(res, 405, "Method not allowed");
  if (!requireDatabase(res)) return;

  try {
    res.setHeader("Cache-Control", "public, max-age=60, stale-while-revalidate=300");
    const data = await query(
      `SELECT ${PUBLIC_JOB_COLUMNS} FROM jobs WHERE is_open = true ORDER BY sort_order ASC, created_at DESC`,
    );
    return res.json({ success: true, data });
  } catch (err) {
    return handleServerError(res, err);
  }
}

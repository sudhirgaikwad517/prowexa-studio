import type { VercelRequest, VercelResponse } from "@vercel/node";
import { query } from "./_lib/db.js";
import { getBody, handleServerError, requireDatabase, sendError, str } from "./_lib/http.js";

// Small in-memory limit so one visitor cannot inflate the totals. Addresses are never stored.
const recent = new Map<string, number>();
const WINDOW_MS = 10 * 60_000;

function firstInWindow(key: string) {
  const now = Date.now();
  if (recent.size > 5000) for (const [k, at] of recent) if (now - at > WINDOW_MS) recent.delete(k);
  if (recent.size > 20_000) return false;
  const seen = recent.get(key);
  if (seen && now - seen < WINDOW_MS) return false;
  recent.set(key, now);
  return true;
}

// POST /api/track { slug, kind: "view" | "cta" } -> daily totals per published article
export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") return sendError(res, 405, "Method not allowed");
  if (!requireDatabase(res)) return;
  try {
    const body = getBody(req);
    const slug = str(body.slug, 160);
    const kind = str(body.kind, 10);
    if (!/^[a-z0-9-]+$/.test(slug) || !["view", "cta"].includes(kind)) return sendError(res, 400, "Invalid event");
    // The last hop is our own nginx, so take the address it added, not one the client can send.
    const ip = String(req.headers["x-real-ip"] || String(req.headers["x-forwarded-for"] || "").split(",").pop() || "").trim();
    if (firstInWindow(`${ip}|${slug}|${kind}`)) {
      await query(
        `INSERT INTO blog_stats (slug, day, kind, total)
         SELECT slug, (NOW() AT TIME ZONE 'Asia/Kolkata')::date, $2, 1 FROM blogs WHERE slug = $1 AND is_published = true
         ON CONFLICT (slug, day, kind) DO UPDATE SET total = blog_stats.total + 1`,
        [slug, kind],
      );
    }
    return res.status(200).json({ success: true });
  } catch (err) {
    return handleServerError(res, err);
  }
}

import type { VercelRequest, VercelResponse } from "@vercel/node";
import { query } from "./_lib/db.js";
import { requireAdmin } from "./_lib/auth.js";
import { getBody, handleServerError, queryParam, requireDatabase, sendError, str } from "./_lib/http.js";
import { APPLICATION_STATUSES, UUID_RE, getActivity, logActivity } from "./_lib/activity.js";

const APPLICATION_LIST_COLUMNS = `a.id, a.job_id, a.job_title, a.name, a.email, a.phone, a.experience, a.current_company,
  a.current_location, a.notice_period, a.expected_ctc, a.portfolio_url, a.cover_note, a.status, a.rating, a.notes,
  a.interview_at, a.interview_mode, a.interview_location, a.created_at, a.updated_at,
  f.filename AS resume_filename, f.size_bytes AS resume_size`;

function lines(value: unknown, maxItems = 30) {
  const list = Array.isArray(value) ? value : typeof value === "string" ? value.split("\n") : [];
  return list
    .map((v) => str(v, 500).replace(/^[-•]\s*/, ""))
    .filter(Boolean)
    .slice(0, maxItems);
}

// Admin hiring API
//   GET    ?resource=jobs                      openings with application counts
//   POST   ?resource=jobs                      create / update an opening ({ id } to update)
//   PATCH  ?resource=jobs&id=                  { is_open }
//   DELETE ?resource=jobs&id=
//   GET    ?resource=applications              all applications (no file data)
//   GET    ?resource=applications&id=          one application + its activity
//   PATCH  ?resource=applications&id=          { status?, notes?, rating? }
//   DELETE ?resource=applications&id=
//   GET    ?resource=resume&id=                download the resume file
export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader("Cache-Control", "no-store");
  if (!requireDatabase(res)) return;

  try {
    const admin = await requireAdmin(req, res);
    if (!admin) return;

    const resource = queryParam(req, "resource");
    const id = queryParam(req, "id");
    if (id && !UUID_RE.test(id)) return sendError(res, 400, "Invalid id");

    if (resource === "jobs") {
      if (req.method === "GET") {
        const data = await query(
          `SELECT j.*, COUNT(a.id)::int AS application_count,
             COUNT(a.id) FILTER (WHERE a.status = 'new')::int AS new_count
           FROM jobs j LEFT JOIN applications a ON a.job_id = j.id
           GROUP BY j.id ORDER BY j.is_open DESC, j.sort_order ASC, j.created_at DESC`,
        );
        return res.json({ success: true, data });
      }

      if (req.method === "POST") {
        const body = getBody(req);
        const job = {
          title: str(body.title, 200),
          department: str(body.department, 100) || "Engineering",
          location: str(body.location, 200) || "Pune",
          employment_type: str(body.employment_type, 60) || "Full-time",
          experience: str(body.experience, 100) || null,
          salary_range: str(body.salary_range, 100) || null,
          summary: str(body.summary, 600),
          description: str(body.description, 8000),
          responsibilities: lines(body.responsibilities),
          requirements: lines(body.requirements),
          is_open: body.is_open === undefined ? true : Boolean(body.is_open),
          sort_order: Number.isFinite(Number(body.sort_order)) ? Math.trunc(Number(body.sort_order)) : 0,
        };
        if (!job.title || !job.summary) return sendError(res, 400, "Title and short summary are required.");
        const values = Object.values(job);
        const existingId = str(body.id, 60);
        const rows = UUID_RE.test(existingId)
          ? await query(
              `UPDATE jobs SET title=$2, department=$3, location=$4, employment_type=$5, experience=$6, salary_range=$7,
                 summary=$8, description=$9, responsibilities=$10, requirements=$11, is_open=$12, sort_order=$13,
                 updated_at=NOW()
               WHERE id = $1 RETURNING *`,
              [existingId, ...values],
            )
          : await query(
              `INSERT INTO jobs (title, department, location, employment_type, experience, salary_range, summary,
                 description, responsibilities, requirements, is_open, sort_order)
               VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) RETURNING *`,
              values,
            );
        if (!rows[0]) return sendError(res, 404, "Opening not found");
        if (!rows[0].slug) {
          // New opening: give it its permanent public URL (kept even if the title changes later).
          const [withSlug] = await query(
            `UPDATE jobs SET slug = trim(both '-' from regexp_replace(lower(title), '[^a-z0-9]+', '-', 'g')) || '-' || left(id::text, 4)
              WHERE id = $1 RETURNING *`,
            [rows[0].id],
          );
          return res.json({ success: true, data: withSlug });
        }
        return res.json({ success: true, data: rows[0] });
      }

      if (!id) return sendError(res, 400, "Missing id");
      if (req.method === "PATCH") {
        const body = getBody(req);
        await query("UPDATE jobs SET is_open = $2, updated_at = NOW() WHERE id = $1", [id, Boolean(body.is_open)]);
        return res.json({ success: true });
      }
      if (req.method === "DELETE") {
        // Applications keep their job_title snapshot; job_id becomes NULL.
        await query("DELETE FROM jobs WHERE id = $1", [id]);
        return res.json({ success: true });
      }
    }

    if (resource === "applications") {
      if (req.method === "GET" && !id) {
        const data = await query(
          `SELECT ${APPLICATION_LIST_COLUMNS} FROM applications a
           LEFT JOIN application_files f ON f.application_id = a.id
           ORDER BY a.created_at DESC`,
        );
        return res.json({ success: true, data });
      }

      if (!id) return sendError(res, 400, "Missing id");

      if (req.method === "GET") {
        const rows = await query(
          `SELECT ${APPLICATION_LIST_COLUMNS} FROM applications a
           LEFT JOIN application_files f ON f.application_id = a.id WHERE a.id = $1`,
          [id],
        );
        if (!rows[0]) return sendError(res, 404, "Application not found");
        return res.json({ success: true, data: { ...rows[0], activity: await getActivity("application", id) } });
      }

      if (req.method === "PATCH") {
        const body = getBody(req);
        const current = await query<{ status: string; notes: string; rating: number | null }>(
          "SELECT status, notes, rating FROM applications WHERE id = $1",
          [id],
        );
        if (!current[0]) return sendError(res, 404, "Application not found");

        if (body.status !== undefined) {
          const status = str(body.status, 20);
          if (!(APPLICATION_STATUSES as readonly string[]).includes(status)) return sendError(res, 400, "Invalid status");
          if (status !== current[0].status) {
            await query("UPDATE applications SET status = $2, updated_at = NOW() WHERE id = $1", [id, status]);
            await logActivity("application", id, "status", `Status: ${current[0].status} → ${status}`, { from: current[0].status, to: status }, admin);
          }
        }
        if (body.notes !== undefined) {
          const notes = str(body.notes, 10000);
          if (notes !== current[0].notes) {
            await query("UPDATE applications SET notes = $2, updated_at = NOW() WHERE id = $1", [id, notes]);
            await logActivity("application", id, "note", "Internal notes updated", {}, admin);
          }
        }
        if (body.rating !== undefined) {
          const rating = body.rating === null ? null : Math.min(5, Math.max(1, Math.trunc(Number(body.rating)) || 1));
          if (rating !== current[0].rating) {
            await query("UPDATE applications SET rating = $2, updated_at = NOW() WHERE id = $1", [id, rating]);
            await logActivity("application", id, "rating", rating ? `Rated ${rating}/5` : "Rating cleared", {}, admin);
          }
        }
        return res.json({ success: true });
      }

      if (req.method === "DELETE") {
        await query("DELETE FROM applications WHERE id = $1", [id]);
        await query("DELETE FROM activity WHERE entity_type = 'application' AND entity_id = $1", [id]);
        return res.json({ success: true });
      }
    }

    if (resource === "resume" && req.method === "GET") {
      if (!id) return sendError(res, 400, "Missing id");
      const rows = await query<{ filename: string; mime_type: string; data: Buffer }>(
        "SELECT filename, mime_type, data FROM application_files WHERE application_id = $1",
        [id],
      );
      if (!rows[0]) return sendError(res, 404, "No resume uploaded");
      const { filename, mime_type, data } = rows[0];
      const inline = queryParam(req, "download") !== "1" && mime_type === "application/pdf";
      res.setHeader("Content-Type", mime_type);
      res.setHeader("Content-Length", String(data.length));
      res.setHeader(
        "Content-Disposition",
        `${inline ? "inline" : "attachment"}; filename="${filename.replace(/"/g, "")}"`,
      );
      res.statusCode = 200;
      return res.end(data);
    }

    return sendError(res, 405, "Method not allowed");
  } catch (err) {
    return handleServerError(res, err);
  }
}

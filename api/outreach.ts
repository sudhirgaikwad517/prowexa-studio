import type { VercelRequest, VercelResponse } from "@vercel/node";
import { query } from "./_lib/db.js";
import { requireAdmin } from "./_lib/auth.js";
import { getBody, handleServerError, queryParam, requireDatabase, sendError, str } from "./_lib/http.js";
import { APPLICATION_STATUSES, LEAD_STATUSES, UUID_RE, getActivity, logActivity, type EntityType } from "./_lib/activity.js";
import { sendCustomEmail } from "./_lib/mailer.js";

// Admin email to a candidate or a lead, written or edited in the admin panel.
//   GET  ?entity=application|lead&id=   -> activity timeline
//   POST { entity, id, subject, body, template?, status?, interview?: { at, mode, location } }
export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader("Cache-Control", "no-store");
  if (!requireDatabase(res)) return;

  try {
    const admin = await requireAdmin(req, res);
    if (!admin) return;

    if (req.method === "GET") {
      const entity = queryParam(req, "entity") as EntityType;
      const id = queryParam(req, "id");
      if (!["application", "lead"].includes(entity) || !UUID_RE.test(id)) return sendError(res, 400, "Invalid request");
      return res.json({ success: true, data: await getActivity(entity, id) });
    }

    if (req.method !== "POST") return sendError(res, 405, "Method not allowed");

    const body = getBody(req);
    const entity = str(body.entity, 20) as EntityType;
    const id = str(body.id, 60);
    const subject = str(body.subject, 300);
    const text = str(body.body, 20000);
    const template = str(body.template, 40) || "custom";
    if (!["application", "lead"].includes(entity) || !UUID_RE.test(id)) return sendError(res, 400, "Invalid recipient");
    if (!subject || !text) return sendError(res, 400, "Subject and message are required.");

    const table = entity === "application" ? "applications" : "leads";
    const rows = await query<{ email: string; name: string; status: string }>(
      `SELECT email, name, status FROM ${table} WHERE id = $1`,
      [id],
    );
    const target = rows[0];
    if (!target) return sendError(res, 404, "Record not found");

    const result = await sendCustomEmail({
      mailbox: entity === "application" ? "hr" : "business",
      to: target.email,
      subject,
      body: text,
    });
    if (!result.success) return sendError(res, result.simulated ? 503 : 502, result.error || "Email could not be sent.");

    await logActivity(entity, id, "email", `Email sent: ${subject}`, { template, subject, body: text, to: target.email }, admin);

    // Optional follow-ups that belong with the email.
    const allowed: readonly string[] = entity === "application" ? APPLICATION_STATUSES : LEAD_STATUSES;
    const status = str(body.status, 20);
    if (status && allowed.includes(status) && status !== target.status) {
      await query(`UPDATE ${table} SET status = $2, updated_at = NOW() WHERE id = $1`, [id, status]);
      await logActivity(entity, id, "status", `Status: ${target.status} → ${status}`, { from: target.status, to: status }, admin);
    }

    const interview = body.interview as { at?: unknown; mode?: unknown; location?: unknown } | undefined;
    if (entity === "application" && interview && typeof interview === "object") {
      const at = new Date(str(interview.at, 60));
      if (!Number.isNaN(at.getTime())) {
        await query(
          "UPDATE applications SET interview_at = $2, interview_mode = $3, interview_location = $4, updated_at = NOW() WHERE id = $1",
          [id, at.toISOString(), str(interview.mode, 60) || null, str(interview.location, 500) || null],
        );
      }
    }

    return res.json({ success: true, message: `Email sent to ${target.email}` });
  } catch (err) {
    return handleServerError(res, err);
  }
}

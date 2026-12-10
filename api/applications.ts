import type { VercelRequest, VercelResponse } from "@vercel/node";
import { query } from "./_lib/db.js";
import { getBody, handleServerError, requireDatabase, sendError, str } from "./_lib/http.js";
import { EMAIL_RE, UUID_RE, logActivity } from "./_lib/activity.js";
import { notifyTeam, sendEmail } from "./_lib/mailer.js";

export const MAX_RESUME_BYTES = 2 * 1024 * 1024;
const RESUME_TYPES: Record<string, string> = {
  pdf: "application/pdf",
  doc: "application/msword",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
};

function cleanUrl(value: unknown) {
  const url = str(value, 500);
  return /^https?:\/\/\S+$/i.test(url) ? url : "";
}

// POST /api/applications — public job application, with an optional resume as base64
export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "POST") return sendError(res, 405, "Method not allowed");
  if (!requireDatabase(res)) return;

  try {
    const body = getBody(req);
    // Honeypot: real visitors never see or fill this field.
    if (str(body.website, 200)) return res.status(201).json({ success: true });

    const app = {
      jobId: UUID_RE.test(str(body.job_id, 60)) ? str(body.job_id, 60) : null,
      jobTitle: str(body.job_title, 200),
      name: str(body.name, 200),
      email: str(body.email, 320).toLowerCase(),
      phone: str(body.phone, 40),
      experience: str(body.experience, 60),
      currentCompany: str(body.current_company, 200) || null,
      currentLocation: str(body.current_location, 200) || null,
      noticePeriod: str(body.notice_period, 60) || null,
      expectedCtc: str(body.expected_ctc, 60) || null,
      portfolioUrl: cleanUrl(body.portfolio_url) || null,
      coverNote: str(body.cover_note, 5000) || null,
    };

    if (!app.name || !EMAIL_RE.test(app.email) || !app.phone) {
      return sendError(res, 400, "Please enter your name, a valid email and your phone number.");
    }

    // Use the opening's current title when it exists, so the admin list stays consistent.
    if (app.jobId) {
      const rows = await query<{ title: string; is_open: boolean }>("SELECT title, is_open FROM jobs WHERE id = $1", [app.jobId]);
      if (!rows[0]) app.jobId = null;
      else app.jobTitle = rows[0].title;
    }
    if (!app.jobTitle) app.jobTitle = "Open Application";

    // Resume: { name, type, data(base64) }
    let resume: { filename: string; mime: string; data: Buffer } | null = null;
    const file = body.resume as { name?: unknown; data?: unknown } | undefined;
    if (file && typeof file === "object" && file.data) {
      const filename = str(file.name, 200).replace(/[^\w.\- ()]+/g, "_") || "resume";
      const ext = filename.split(".").pop()?.toLowerCase() || "";
      const mime = RESUME_TYPES[ext];
      if (!mime) return sendError(res, 400, "Resume must be a PDF, DOC or DOCX file.");
      const data = Buffer.from(String(file.data).replace(/^data:[^,]*,/, ""), "base64");
      if (!data.length) return sendError(res, 400, "The resume file is empty.");
      if (data.length > MAX_RESUME_BYTES) return sendError(res, 400, "Resume must be 2 MB or smaller.");
      resume = { filename, mime, data };
    }

    const rows = await query<{ id: string; created_at: string }>(
      `INSERT INTO applications (job_id, job_title, name, email, phone, experience, current_company,
         current_location, notice_period, expected_ctc, portfolio_url, cover_note)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) RETURNING id, created_at`,
      [
        app.jobId,
        app.jobTitle,
        app.name,
        app.email,
        app.phone,
        app.experience || null,
        app.currentCompany,
        app.currentLocation,
        app.noticePeriod,
        app.expectedCtc,
        app.portfolioUrl,
        app.coverNote,
      ],
    );
    const id = rows[0].id;

    if (resume) {
      await query(
        "INSERT INTO application_files (application_id, filename, mime_type, size_bytes, data) VALUES ($1, $2, $3, $4, $5)",
        [id, resume.filename, resume.mime, resume.data.length, resume.data],
      );
    }

    await logActivity("application", id, "created", `Applied for ${app.jobTitle}`, { resume: Boolean(resume) }, app.email);

    // Saved either way; emails are best effort.
    const ack = await sendEmail({
      type: "job_application",
      recipientEmail: app.email,
      recipientName: app.name,
      details: { role: app.jobTitle },
    });
    if (ack.success) {
      await logActivity("application", id, "email", "Acknowledgement email sent automatically", { template: "received" }, "system");
    }
    await notifyTeam({
      mailbox: "hr",
      subject: `New application: ${app.name} for ${app.jobTitle}`,
      heading: `New application for ${app.jobTitle}`,
      replyTo: app.email,
      rows: [
        ["Name", app.name],
        ["Email", app.email],
        ["Phone", app.phone],
        ["Experience", app.experience],
        ["Current company", app.currentCompany],
        ["Location", app.currentLocation],
        ["Notice period", app.noticePeriod],
        ["Expected CTC", app.expectedCtc],
        ["Portfolio", app.portfolioUrl],
        ["Resume", resume ? `${resume.filename} (in admin panel)` : "Not attached"],
        ["Cover note", app.coverNote],
      ],
    });

    return res.status(201).json({ success: true, data: { id, created_at: rows[0].created_at } });
  } catch (err) {
    return handleServerError(res, err);
  }
}

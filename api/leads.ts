import type { VercelRequest, VercelResponse } from "@vercel/node";
import { query } from "./_lib/db.js";
import { getBody, handleServerError, requireDatabase, sendError, str } from "./_lib/http.js";
import { EMAIL_RE, logActivity } from "./_lib/activity.js";
import { notifyTeam, sendEmail } from "./_lib/mailer.js";

const SERVICE_LABELS: Record<string, string> = {
  "custom-software": "Custom Software Development",
  "web-development": "Web Application Development",
  "mobile-app": "Mobile App Development",
  "ai-solutions": "AI & Machine Learning Solutions",
  "cloud-devops": "Cloud & DevOps",
  "it-consulting": "IT Consulting",
  academy: "Academy & Training Programs",
  other: "Other Inquiry",
};

export function serviceLabel(service: string) {
  if (service.startsWith("academy-enquiry:")) return `Academy: ${service.slice(16).trim()}`;
  return SERVICE_LABELS[service] || service;
}

// POST /api/leads — public contact form and academy enquiries
export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "POST") return sendError(res, 405, "Method not allowed");
  if (!requireDatabase(res)) return;

  try {
    const body = getBody(req);
    if (str(body.website, 200)) return res.status(201).json({ success: true }); // honeypot

    const lead = {
      name: str(body.name, 200),
      email: str(body.email, 320).toLowerCase(),
      phone: str(body.phone, 40) || null,
      company: str(body.company, 300) || null,
      service: str(body.service, 200) || "custom-software",
      budget: str(body.budget, 300) || null,
      message: str(body.message, 5000),
      // Page the visitor read before writing, e.g. /blogs/<slug>; set by our own site.
      source: /^\/[a-z0-9/-]{1,180}$/.test(str(body.source, 200)) ? str(body.source, 200) : null,
    };

    if (!lead.name || !lead.message || !EMAIL_RE.test(lead.email)) {
      return sendError(res, 400, "Please fill in your name, a valid email and a message.");
    }

    const rows = await query<{ id: string; created_at: string }>(
      `INSERT INTO leads (name, email, phone, company, service, budget, message, source)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING id, created_at`,
      [lead.name, lead.email, lead.phone, lead.company, lead.service, lead.budget, lead.message, lead.source],
    );
    const id = rows[0].id;
    const label = serviceLabel(lead.service);
    await logActivity("lead", id, "created", `Inquiry received: ${label}`, {}, lead.email);

    // The inquiry is saved either way; emails are best effort.
    const ack = await sendEmail({
      type: "contact",
      recipientEmail: lead.email,
      recipientName: lead.name,
      details: { service: label, message: lead.message },
    });
    if (ack.success) {
      await logActivity("lead", id, "email", "Acknowledgement email sent automatically", { template: "received" }, "system");
    }
    await notifyTeam({
      mailbox: "business",
      subject: `New inquiry: ${lead.name} (${label})`,
      heading: `New inquiry: ${label}`,
      replyTo: lead.email,
      rows: [
        ["Name", lead.name],
        ["Email", lead.email],
        ["Phone", lead.phone],
        ["Company / details", lead.company],
        ["Budget", lead.budget],
        ["Came from", lead.source],
        ["Message", lead.message],
      ],
    });

    return res.status(201).json({ success: true, data: { id, created_at: rows[0].created_at } });
  } catch (err) {
    return handleServerError(res, err);
  }
}

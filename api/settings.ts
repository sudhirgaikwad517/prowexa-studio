import type { VercelRequest, VercelResponse } from "@vercel/node";
import { query } from "./_lib/db.js";
import { requireAdmin } from "./_lib/auth.js";
import { getBody, handleServerError, requireDatabase, sendError, str } from "./_lib/http.js";
import { EMAIL_RE } from "./_lib/activity.js";
import { DEFAULT_MAIL_SETTINGS, getMailSettings, invalidateMailSettings, type SenderIdentity } from "./_lib/mailer.js";

function identity(value: unknown, fallback: SenderIdentity): SenderIdentity {
  const v = (value && typeof value === "object" ? value : {}) as Record<string, unknown>;
  const senderEmail = str(v.senderEmail, 320).toLowerCase();
  return {
    senderName: str(v.senderName, 120) || fallback.senderName,
    senderEmail: EMAIL_RE.test(senderEmail) ? senderEmail : fallback.senderEmail,
    signatureName: str(v.signatureName, 120) || fallback.signatureName,
    signatureDesignation: str(v.signatureDesignation, 200) || fallback.signatureDesignation,
  };
}

// GET /api/settings  -> email settings     PUT /api/settings -> save them (admin only)
export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader("Cache-Control", "no-store");
  if (!requireDatabase(res)) return;

  try {
    if (!(await requireAdmin(req, res))) return;

    if (req.method === "GET") {
      return res.json({ success: true, data: await getMailSettings() });
    }

    if (req.method === "PUT") {
      const body = getBody(req);
      const notifyList = str(body.notifyEmails, 1000)
        .split(",")
        .map((e) => e.trim().toLowerCase())
        .filter(Boolean);
      const badEmail = notifyList.find((e) => !EMAIL_RE.test(e));
      if (badEmail) return res.status(400).json({ success: false, error: `"${badEmail}" is not a valid email address.` });
      const notifyEmails = notifyList.join(", ");
      const logoUrl = str(body.logoUrl, 500);
      const value = {
        logoUrl: /^https:\/\//i.test(logoUrl) ? logoUrl : DEFAULT_MAIL_SETTINGS.logoUrl,
        companyAddress: str(body.companyAddress, 300) || DEFAULT_MAIL_SETTINGS.companyAddress,
        companyPhone: str(body.companyPhone, 60) || DEFAULT_MAIL_SETTINGS.companyPhone,
        notifyEmails,
        hr: identity(body.hr, DEFAULT_MAIL_SETTINGS.hr),
        business: identity(body.business, DEFAULT_MAIL_SETTINGS.business),
      };
      await query(
        `INSERT INTO settings (key, value, updated_at) VALUES ('email', $1, NOW())
         ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = NOW()`,
        [JSON.stringify(value)],
      );
      invalidateMailSettings();
      return res.json({ success: true, data: value });
    }

    return sendError(res, 405, "Method not allowed");
  } catch (err) {
    return handleServerError(res, err);
  }
}

import nodemailer from "nodemailer";
import { hasDatabase, query } from "./db.js";

export type EmailType =
  | "contact"
  | "job_application"
  | "blog_approved"
  | "testimonial_approved"
  | "subscribe"
  | "admin_otp";

/** Which identity an email goes out as: hiring (HR) or everything else (business). */
export type Mailbox = "hr" | "business";

export interface EmailParams {
  type: EmailType;
  recipientEmail: string;
  recipientName?: string;
  details?: Record<string, any>;
}

export type EmailResult = { success: boolean; simulated?: boolean; error?: string };

export interface SenderIdentity {
  senderName: string;
  senderEmail: string;
  signatureName: string;
  signatureDesignation: string;
}

export interface MailSettings {
  logoUrl: string;
  companyAddress: string;
  companyPhone: string;
  /** Comma-separated addresses that get a copy of every new application / inquiry. */
  notifyEmails: string;
  hr: SenderIdentity;
  business: SenderIdentity;
}

export const DEFAULT_MAIL_SETTINGS: MailSettings = {
  logoUrl: "https://www.prowexa.com/logo.png",
  companyAddress: "Survey No. 44, Plot A, Opp. Bhartiya Vidyapeeth School, Balewadi, Pune, Maharashtra 411045",
  companyPhone: "+91 70303 47209",
  notifyEmails: "hr@prowexa.com",
  hr: {
    senderName: "Prowexa Talent Acquisition",
    senderEmail: "hr@prowexa.com",
    signatureName: "Team Talent Acquisition",
    signatureDesignation: "Human Resources & Hiring",
  },
  business: {
    senderName: "Prowexa Technologies",
    senderEmail: "connect@prowexa.com",
    signatureName: "Client Solutions Team",
    signatureDesignation: "Software Engineering & Digital Transformation",
  },
};

let cachedSettings: { value: MailSettings; at: number } | null = null;

export function invalidateMailSettings() {
  cachedSettings = null;
}

/** Settings saved from the admin panel, merged over the defaults; cached for 30 seconds. */
export async function getMailSettings(): Promise<MailSettings> {
  if (cachedSettings && Date.now() - cachedSettings.at < 30_000) return cachedSettings.value;
  let saved: Partial<MailSettings> = {};
  if (hasDatabase()) {
    try {
      const rows = await query<{ value: Partial<MailSettings> }>("SELECT value FROM settings WHERE key = 'email'");
      saved = rows[0]?.value || {};
    } catch (err: any) {
      console.warn("[mailer] could not read email settings:", err?.message);
    }
  }
  const value: MailSettings = {
    ...DEFAULT_MAIL_SETTINGS,
    ...saved,
    hr: { ...DEFAULT_MAIL_SETTINGS.hr, ...(saved.hr || {}) },
    business: { ...DEFAULT_MAIL_SETTINGS.business, ...(saved.business || {}) },
  };
  cachedSettings = { value, at: Date.now() };
  return value;
}

// Escape every caller-supplied value before it goes into the HTML body.
export function esc(value: unknown) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function safeUrl(value: unknown) {
  const url = String(value ?? "");
  return /^https:\/\//i.test(url) ? esc(url) : "";
}

const FONT = "'Segoe UI', Arial, sans-serif";

function layout(opts: {
  settings: MailSettings;
  mailbox: Mailbox;
  badge: string;
  bodyHtml: string;
  recipientEmail: string;
  withSignature?: boolean;
}) {
  const { settings, mailbox, badge, bodyHtml, recipientEmail, withSignature = true } = opts;
  const id = settings[mailbox];
  const logoUrl = safeUrl(settings.logoUrl);
  const logo = logoUrl
    ? `<img src="${logoUrl}" alt="Prowexa Technologies" style="height: 40px; width: 40px; border-radius: 8px; background: #ffffff; object-fit: contain; vertical-align: middle;" />`
    : `<div style="display: inline-block; background: #a855f7; width: 36px; height: 36px; border-radius: 8px; text-align: center; line-height: 36px; color: #ffffff; font-weight: bold; font-size: 20px; font-family: ${FONT}; vertical-align: middle;">P</div>`;

  const header = `
    <div style="background: linear-gradient(135deg, #2e1065 0%, #4c1d95 100%); padding: 22px 24px; border-bottom: 3px solid #9333ea;">
      <table width="100%" border="0" cellspacing="0" cellpadding="0"><tr>
        <td align="left" style="vertical-align: middle;">
          ${logo}
          <span style="font-family: ${FONT}; color: #ffffff; font-weight: 700; font-size: 18px; vertical-align: middle; margin-left: 10px;">Prowexa Technologies</span>
        </td>
        <td align="right" style="vertical-align: middle; white-space: nowrap;">
          <span style="color: #ffffff; font-family: ${FONT}; font-size: 11px; text-transform: uppercase; font-weight: 700; letter-spacing: 0.8px; background: rgba(255,255,255,0.15); padding: 4px 10px; border-radius: 20px;">${esc(badge)}</span>
        </td>
      </tr></table>
    </div>`;

  const signature = withSignature
    ? `
    <div style="margin-top: 28px; border-top: 1px solid #e2e8f0; padding-top: 20px;">
      <div style="border-left: 4px solid #9333ea; padding-left: 14px; font-family: ${FONT};">
        <div style="font-size: 15px; font-weight: 700; color: #0f172a;">${esc(id.signatureName)}</div>
        <div style="font-size: 13px; color: #475569; margin-top: 2px;">${esc(id.signatureDesignation)}</div>
        <div style="font-size: 13px; color: #0f172a; font-weight: 700; margin-top: 4px;">Prowexa Technologies Pvt. Ltd.</div>
        <div style="font-size: 12px; color: #64748b; margin-top: 6px; line-height: 1.6;">
          ${esc(settings.companyAddress)}<br />
          <a href="mailto:${esc(id.senderEmail)}" style="color: #6d28d9;">${esc(id.senderEmail)}</a> &nbsp;|&nbsp; ${esc(settings.companyPhone)} &nbsp;|&nbsp; <a href="https://www.prowexa.com" style="color: #6d28d9;">www.prowexa.com</a>
        </div>
      </div>
    </div>`
    : "";

  const footer = `
    <div style="background: #f8fafc; padding: 18px 24px; border-top: 1px solid #e2e8f0; text-align: center; font-family: ${FONT}; font-size: 11px; color: #64748b;">
      © ${new Date().getFullYear()} Prowexa Technologies Pvt. Ltd. · Pune, India<br />
      This email was sent to ${esc(recipientEmail)}.
    </div>`;

  return `<!DOCTYPE html>
<html><head><meta charset="utf-8" /><meta name="viewport" content="width=device-width, initial-scale=1.0" /></head>
<body style="background-color: #f1f5f9; margin: 0; padding: 20px 8px; font-family: ${FONT};">
  <table width="100%" border="0" cellspacing="0" cellpadding="0"><tr><td align="center">
    <table width="100%" border="0" cellspacing="0" cellpadding="0" style="max-width: 600px; width: 100%; background-color: #ffffff; border-radius: 16px; border: 1px solid #e2e8f0; overflow: hidden;">
      <tr><td>${header}</td></tr>
      <tr><td><div style="font-family: ${FONT}; padding: 28px 24px; color: #0f172a; background: #ffffff;">${bodyHtml}${signature}</div></td></tr>
      <tr><td>${footer}</td></tr>
    </table>
  </td></tr></table>
</body></html>`;
}

const h1 = (text: string) =>
  `<h1 style="color: #0f172a; font-size: 21px; font-weight: 700; margin: 0 0 16px; line-height: 1.3;">${text}</h1>`;
const p = (html: string, color = "#334155") =>
  `<p style="font-size: 15px; line-height: 1.6; color: ${color}; margin: 0 0 14px;">${html}</p>`;
const box = (inner: string, accent = "#9333ea") =>
  `<div style="background: #f8fafc; border: 1px solid #e2e8f0; border-left: 4px solid ${accent}; padding: 16px; border-radius: 12px; margin: 18px 0;">${inner}</div>`;

function linkify(escaped: string) {
  return escaped.replace(
    /(https?:\/\/[^\s<]+[^\s<.,;:!?)])/g,
    (url) => `<a href="${url}" style="color: #6d28d9; text-decoration: underline;">${url}</a>`,
  );
}

/** Plain text written in the admin panel -> safe HTML: paragraphs, "- " bullet lists, links. */
export function textToHtml(text: string) {
  const blocks = text.replace(/\r\n/g, "\n").trim().split(/\n{2,}/);
  return blocks
    .map((block) => {
      const lines = block.split("\n");
      if (lines.every((l) => /^\s*[-•]\s+/.test(l))) {
        const items = lines
          .map((l) => `<li style="margin: 0 0 6px;">${linkify(esc(l.replace(/^\s*[-•]\s+/, "")))}</li>`)
          .join("");
        return `<ul style="font-size: 15px; line-height: 1.6; color: #334155; margin: 0 0 14px; padding-left: 20px;">${items}</ul>`;
      }
      return p(lines.map((l) => linkify(esc(l))).join("<br />"));
    })
    .join("");
}

async function deliver(opts: {
  mailbox: Mailbox;
  settings: MailSettings;
  to: string;
  subject: string;
  html: string;
  text?: string;
  replyTo?: string;
}): Promise<EmailResult> {
  const smtpHost = process.env.SMTP_HOST || "smtp.gmail.com";
  const smtpPort = parseInt(process.env.SMTP_PORT || "465", 10);
  const smtpUser = process.env.SMTP_USER || "connect@prowexa.com";
  const smtpPass = (process.env.SMTP_PASS || "").replace(/\s+/g, "");

  if (!smtpPass) {
    console.warn("[mailer] SMTP_PASS is not set; email not sent:", opts.subject, opts.to);
    return { success: false, simulated: true, error: "SMTP is not configured (SMTP_PASS missing)." };
  }

  const id = opts.settings[opts.mailbox];
  try {
    const transporter = nodemailer.createTransport({
      host: smtpHost,
      port: smtpPort,
      secure: smtpPort === 465,
      auth: { user: smtpUser, pass: smtpPass },
    });
    await transporter.sendMail({
      from: `"${id.senderName.replace(/["\r\n]/g, "")}" <${id.senderEmail}>`,
      replyTo: opts.replyTo || id.senderEmail,
      to: opts.to,
      subject: opts.subject.replace(/[\r\n]+/g, " "),
      html: opts.html,
      text: opts.text,
    });
    return { success: true };
  } catch (err: any) {
    console.error("[mailer] send failed:", err?.message);
    return { success: false, error: "Failed to send email. Check the SMTP settings and sender address." };
  }
}

/** An email written (or edited) by an admin: interview invites, offers, replies to inquiries. */
export async function sendCustomEmail(opts: {
  mailbox: Mailbox;
  to: string;
  subject: string;
  body: string;
  badge?: string;
}): Promise<EmailResult> {
  const settings = await getMailSettings();
  const html = layout({
    settings,
    mailbox: opts.mailbox,
    badge: opts.badge || (opts.mailbox === "hr" ? "Talent Acquisition" : "Prowexa Technologies"),
    bodyHtml: textToHtml(opts.body),
    recipientEmail: opts.to,
  });
  const id = settings[opts.mailbox];
  const text = `${opts.body.trim()}\n\n--\n${id.signatureName}\n${id.signatureDesignation}\nProwexa Technologies Pvt. Ltd.\n${settings.companyAddress}`;
  return deliver({ mailbox: opts.mailbox, settings, to: opts.to, subject: opts.subject, html, text });
}

/** Internal alert to the team (new application, new inquiry). Fails silently. */
export async function notifyTeam(opts: {
  mailbox: Mailbox;
  subject: string;
  heading: string;
  rows: [string, string | null | undefined][];
  replyTo?: string;
}) {
  const settings = await getMailSettings();
  const recipients = settings.notifyEmails
    .split(",")
    .map((e) => e.trim())
    .filter(Boolean);
  if (!recipients.length) return;

  const rows = opts.rows
    .filter(([, v]) => v)
    .map(
      ([k, v]) =>
        `<tr><td style="padding: 6px 12px 6px 0; color: #64748b; font-size: 13px; vertical-align: top; white-space: nowrap;">${esc(k)}</td><td style="padding: 6px 0; color: #0f172a; font-size: 14px;">${linkify(esc(v)).replace(/\n/g, "<br />")}</td></tr>`,
    )
    .join("");
  const bodyHtml = `${h1(esc(opts.heading))}<table border="0" cellspacing="0" cellpadding="0">${rows}</table>
    ${p(`<a href="https://www.prowexa.com/admin" style="color: #6d28d9; font-weight: 700;">Open the admin panel</a> to review and reply.`)}`;

  for (const to of recipients) {
    await deliver({
      mailbox: opts.mailbox,
      settings,
      to,
      subject: opts.subject,
      html: layout({ settings, mailbox: opts.mailbox, badge: "New submission", bodyHtml, recipientEmail: to, withSignature: false }),
      replyTo: opts.replyTo,
    });
  }
}

/** Fixed system emails: OTPs, acknowledgements, approval notices. */
export async function sendEmail(params: EmailParams): Promise<EmailResult> {
  const { type, recipientEmail, recipientName, details = {} } = params;
  const settings = await getMailSettings();
  const isJob = type === "job_application";
  const mailbox: Mailbox = isJob ? "hr" : "business";
  const name = esc(recipientName);

  let subject = "Notification from Prowexa Technologies";
  let badge = isJob ? "Talent Acquisition" : "Prowexa Technologies";
  let bodyHtml = "";

  switch (type) {
    case "admin_otp":
      badge = "Security";
      subject = `Prowexa admin sign-in code: ${String(details.otp || "")}`;
      bodyHtml = `
        ${h1("Admin sign-in code")}
        ${p("Use this one-time code to sign in to the Prowexa admin panel:")}
        <div style="background: #f8fafc; border: 2px dashed #9333ea; padding: 20px; border-radius: 12px; margin: 20px 0; text-align: center;">
          <div style="font-size: 34px; font-weight: 800; color: #0f172a; letter-spacing: 8px; font-family: monospace;">${esc(details.otp)}</div>
        </div>
        <p style="font-size: 13px; line-height: 1.5; color: #64748b;">The code is valid for 10 minutes. Do not share it. If you did not request it, ignore this email.</p>`;
      break;

    case "contact":
      subject = `We received your inquiry, ${String(recipientName || "there")} | Prowexa Technologies`;
      bodyHtml = `
        ${h1("Thank you for contacting Prowexa")}
        ${p(`Dear <strong>${name || "there"}</strong>,`, "#0f172a")}
        ${p(`We have received your inquiry about <strong>${esc(details.service || "your project")}</strong>. A member of our team will review it and get back to you shortly.`)}
        ${box(`<div style="font-size: 11px; text-transform: uppercase; letter-spacing: 0.8px; color: #0f172a; font-weight: 700; margin-bottom: 6px;">Your message</div>
               <div style="font-size: 14px; color: #334155; line-height: 1.5;">${esc(details.message || "").replace(/\n/g, "<br />")}</div>`, "#0f172a")}
        ${p("If anything is urgent, reply to this email or call us.")}`;
      break;

    case "job_application":
      subject = `Application received: ${String(details.role || "Prowexa Careers")}`;
      bodyHtml = `
        ${h1("We have received your application")}
        ${p(`Dear <strong>${name || "Candidate"}</strong>,`, "#0f172a")}
        ${p(`Thank you for applying for the <strong>${esc(details.role || "open")}</strong> role at Prowexa Technologies.`)}
        ${box(`<div style="font-size: 11px; text-transform: uppercase; color: #0f172a; font-weight: 700; margin-bottom: 6px; letter-spacing: 0.5px;">What happens next</div>
               <p style="font-size: 14px; color: #334155; margin: 0; line-height: 1.5;">Our hiring team reviews every application. If your profile matches the role, we will email you to schedule an interview.</p>`)}
        ${p("We appreciate your interest in building products with Prowexa.")}`;
      break;

    case "blog_approved":
      subject = `Published: your article "${String(details.title || "")}" is live on the Prowexa blog`;
      bodyHtml = `
        ${h1("Your article is live")}
        ${p(`Hi <strong>${name || "there"}</strong>,`, "#0f172a")}
        ${p(`Your article <strong>"${esc(details.title)}"</strong> has been approved and published on the Prowexa blog.`)}
        <div style="margin: 22px 0;">
          <a href="https://www.prowexa.com/blogs/${encodeURIComponent(String(details.slug || ""))}" style="background: #4c1d95; color: #ffffff; padding: 12px 24px; font-weight: 700; text-decoration: none; border-radius: 30px; display: inline-block; font-size: 14px;">View article</a>
        </div>`;
      break;

    case "testimonial_approved":
      subject = "Your review is featured on Prowexa Technologies";
      bodyHtml = `
        ${h1("Thank you for your review")}
        ${p(`Hi <strong>${name || "there"}</strong>,`, "#0f172a")}
        ${p("Your review has been approved and is now featured on our Testimonials page.")}`;
      break;

    case "subscribe":
      subject = "Welcome to Prowexa Tech Insights";
      bodyHtml = `
        ${h1("Welcome to Prowexa Tech Insights")}
        ${p("Thank you for subscribing. You will receive engineering guides, architecture breakdowns and AI updates from our team.")}`;
      break;
  }

  const html = layout({ settings, mailbox, badge, bodyHtml, recipientEmail, withSignature: type !== "admin_otp" });
  return deliver({ mailbox, settings, to: recipientEmail, subject, html });
}

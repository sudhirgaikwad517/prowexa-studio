import {
  BLOG_CATEGORIES,
  DEFAULT_BLOG_AGENT_SETTINGS as D,
  type BlogAgentSettings,
  type BlogCategory,
  type ProductConfig,
} from "../../config/blog-agent.js";
import type { BlogCta } from "../../src/lib/blog-article.js";
import { query } from "./db.js";
import { str } from "./http.js";

export const isCategory = (v: unknown): v is BlogCategory => (BLOG_CATEGORIES as readonly unknown[]).includes(v);

function int(value: unknown, min: number, max: number, fallback: number) {
  const n = Math.round(Number(value));
  return value === null || value === "" || !Number.isFinite(n) ? fallback : Math.min(max, Math.max(min, n));
}

/** Accepts anything (stored JSON or a request body) and returns complete, valid settings. */
export function normalizeSettings(input: unknown): BlogAgentSettings {
  const v = (input && typeof input === "object" ? input : {}) as Record<string, any>;
  const mix = Object.fromEntries(
    BLOG_CATEGORIES.map((c) => [c, int(v.mix?.[c], 0, 100, D.mix[c])]),
  ) as Record<BlogCategory, number>;
  const product = (c: BlogCategory): ProductConfig => {
    const p = v.products?.[c] || {};
    const page = str(p.page, 200);
    return {
      label: str(p.label, 120) || D.products[c].label,
      page: /^\/[a-z0-9/-]*$/i.test(page) && !page.startsWith("//") ? page : D.products[c].page,
      audience: str(p.audience, 400) || D.products[c].audience,
      facts: str(p.facts, 6000) || D.products[c].facts,
    };
  };
  const phone = str(v.whatsappNumber, 30).replace(/\D/g, "");
  return {
    enabled: v.enabled === true,
    intervalDays: int(v.intervalDays, 1, 30, D.intervalDays),
    runHour: int(v.runHour, 0, 23, D.runHour),
    focus: isCategory(v.focus) ? v.focus : "mix",
    mix: Object.values(mix).some((n) => n > 0) ? mix : D.mix,
    trendingKeywords: str(v.trendingKeywords, 3000),
    language: v.language === "Hinglish" ? "Hinglish" : "English",
    author: str(v.author, 120) || D.author,
    publicPrice: str(v.publicPrice, 200),
    whatsappNumber: /^\d{11,15}$/.test(phone) ? phone : /^\d{10}$/.test(phone) ? `91${phone}` : D.whatsappNumber,
    monthlyBudgetUsd: int(v.monthlyBudgetUsd, 1, 200, D.monthlyBudgetUsd),
    products: { dairy: product("dairy"), academy: product("academy"), billing: product("billing") },
  };
}

export async function getBlogSettings(): Promise<BlogAgentSettings> {
  const rows = await query<{ value: unknown }>("SELECT value FROM settings WHERE key = 'blog_agent'");
  return normalizeSettings(rows[0]?.value ?? D);
}

export async function saveBlogSettings(input: unknown): Promise<BlogAgentSettings> {
  const value = normalizeSettings(input);
  await query(
    `INSERT INTO settings (key, value, updated_at) VALUES ('blog_agent', $1, NOW())
     ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = NOW()`,
    [JSON.stringify(value)],
  );
  return value;
}

/** The enquiry box of an article: demo on WhatsApp for products, registration form for the course. */
export function blogCta(settings: BlogAgentSettings, category: string | null, title: string): BlogCta | null {
  if (!isCategory(category)) return null;
  const { label, page } = settings.products[category];
  if (category === "academy") {
    return {
      kind: "register",
      heading: "Learn this with projects and an internship",
      text: `${label} at Prowexa Academy, Pune. Send your details and our team will share batch, fee and certificate information.`,
      label: "Register for training & internship",
      href: `${page}?register=1`,
      pageLabel: "See the course",
      page,
    };
  }
  const message = `Hi Prowexa, I read your blog "${title}" and would like to book a free demo of ${label}.`;
  return {
    kind: "demo",
    heading: `See ${label} for your business`,
    text: "Tell us how you work today and we will show you what the software can do for you.",
    label: "Book a free demo",
    href: `https://wa.me/${settings.whatsappNumber}?text=${encodeURIComponent(message)}`,
    pageLabel: `About ${label}`,
    page,
  };
}

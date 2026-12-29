// Production server for self-hosting (Docker): serves the built site from dist/ and the /api handlers.
import fs from "fs";
import http from "http";
import path from "path";
import { fileURLToPath } from "url";
import type { VercelRequest, VercelResponse } from "@vercel/node";
import admin from "../api/admin.js";
import applications from "../api/applications.js";
import auth from "../api/auth.js";
import blogAgent from "../api/blog-agent.js";
import content, { getPublishedCounts, type PublishedCounts } from "../api/content.js";
import health from "../api/health.js";
import hiring from "../api/hiring.js";
import jobs, { PUBLIC_JOB_COLUMNS } from "../api/jobs.js";
import leads from "../api/leads.js";
import outreach from "../api/outreach.js";
import sendEmail from "../api/send-email.js";
import settings from "../api/settings.js";
import track from "../api/track.js";
import { recoverStaleRuns, scheduleTick, startDraftRun } from "../api/_lib/blog-agent.js";
import { getPublishedPost, listPublishedPosts } from "../api/_lib/blog-public.js";
import { indexNowEnabled, indexNowKey } from "../api/_lib/indexnow.js";
import { renderList, renderPost } from "./blog-pages.js";
import { getPool, hasDatabase } from "../api/_lib/db.js";

type Handler = (req: VercelRequest, res: VercelResponse) => unknown;

const ROUTES: Record<string, Handler> = {
  admin,
  applications,
  auth,
  "blog-agent": blogAgent,
  content,
  health,
  hiring,
  jobs,
  leads,
  outreach,
  "send-email": sendEmail,
  settings,
  track,
};

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const DIST = path.resolve(ROOT, process.env.DIST_DIR || "../dist");
const SCHEMA = path.resolve(ROOT, process.env.SCHEMA_FILE || "../db/schema.sql");
const PORT = Number(process.env.PORT || 3000);
const MAX_BODY = 1024 * 1024;
// Job applications carry a base64 resume (2 MB file is about 2.7 MB encoded).
const MAX_APPLICATION_BODY = 4 * 1024 * 1024;

const MIME: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".txt": "text/plain; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
  ".webmanifest": "application/manifest+json",
  ".woff2": "font/woff2",
  ".mp4": "video/mp4",
};

// Same security headers the site sends on Vercel (see vercel.json).
const SECURITY_HEADERS: Record<string, string> = {
  "X-Frame-Options": "DENY",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=(), payment=()",
  "Strict-Transport-Security": "max-age=63072000; includeSubDomains",
  "Content-Security-Policy":
    "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval' https://www.googletagmanager.com https://www.google-analytics.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; img-src 'self' data: https: blob:; font-src 'self' data: https://fonts.gstatic.com; connect-src 'self' https://www.google-analytics.com https://region1.google-analytics.com https://stats.g.doubleclick.net; frame-ancestors 'none';",
};

function resolveStatic(urlPath: string): string | null {
  let decoded: string;
  try {
    decoded = decodeURIComponent(urlPath);
  } catch {
    return null;
  }
  const target = path.normalize(path.join(DIST, decoded));
  if (!target.startsWith(DIST)) return null; // path traversal guard
  const candidates = [target, path.join(target, "index.html"), `${target}.html`];
  for (const file of candidates) {
    if (fs.existsSync(file) && fs.statSync(file).isFile()) return file;
  }
  return null;
}

// Routes that exist only in the browser (no prerendered file): blog posts come from the database.
const CLIENT_ONLY_ROUTES = [/^\/admin\/?$/];

function serveStatic(req: http.IncomingMessage, res: http.ServerResponse, pathname: string) {
  // Prerendered pages are served as files. Client-only routes get the empty app shell; anything
  // else also gets the shell (the app shows its 404 page) but with a real 404 status for crawlers.
  let file = resolveStatic(pathname);
  if (!file) {
    file = path.join(DIST, "_shell.html");
    if (!fs.existsSync(file)) file = path.join(DIST, "index.html");
    if (!CLIENT_ONLY_ROUTES.some((re) => re.test(pathname))) res.statusCode = 404;
  }
  if (/^\/admin(\/|$)/.test(pathname)) res.setHeader("X-Robots-Tag", "noindex, nofollow");
  const ext = path.extname(file).toLowerCase();
  res.setHeader("Content-Type", MIME[ext] || "application/octet-stream");
  res.setHeader(
    "Cache-Control",
    pathname.startsWith("/assets/") ? "public, max-age=31536000, immutable" : "public, max-age=0, must-revalidate",
  );
  if (req.method === "HEAD") return res.end();
  fs.createReadStream(file).pipe(res);
}

// ---------------------------------------------------------------------------------------------
// Job pages (/careers/<slug>): the app renders them in the browser, but link previews (WhatsApp,
// LinkedIn) and Google read the HTML, so the server puts the job's own title, description and
// JobPosting structured data into the shell. Closed or unknown openings get a real 404.
const JOB_ROUTE = /^\/careers\/([a-z0-9-]{1,120})\/?$/i;
const SITE = "https://www.prowexa.com";

const escAttr = (s: string) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const escHtml = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

const EMPLOYMENT_TYPES: Record<string, string> = {
  "full-time": "FULL_TIME",
  "part-time": "PART_TIME",
  internship: "INTERN",
  contract: "CONTRACTOR",
  freelance: "CONTRACTOR",
};

function jobPostingSchema(job: any, url: string) {
  const html = [
    `<p>${escHtml(job.summary)}</p>`,
    job.description ? `<p>${escHtml(job.description).replace(/\n/g, "<br>")}</p>` : "",
    job.responsibilities?.length ? `<h3>What you will do</h3><ul>${job.responsibilities.map((r: string) => `<li>${escHtml(r)}</li>`).join("")}</ul>` : "",
    job.requirements?.length ? `<h3>What we are looking for</h3><ul>${job.requirements.map((r: string) => `<li>${escHtml(r)}</li>`).join("")}</ul>` : "",
  ].join("");
  const posted = new Date(job.created_at);
  const remote = /remote/i.test(job.location);
  return {
    "@context": "https://schema.org",
    "@type": "JobPosting",
    title: job.title,
    description: html,
    identifier: { "@type": "PropertyValue", name: "Prowexa Technologies", value: job.id },
    datePosted: posted.toISOString().slice(0, 10),
    validThrough: new Date(Math.max(posted.getTime(), Date.now()) + 60 * 86400000).toISOString(),
    employmentType: EMPLOYMENT_TYPES[String(job.employment_type).toLowerCase()] || "FULL_TIME",
    directApply: true,
    url,
    industry: "Information Technology",
    occupationalCategory: job.department,
    hiringOrganization: {
      "@type": "Organization",
      name: "Prowexa Technologies Pvt. Ltd.",
      legalName: "PROWEXA TECHNOLOGIES PRIVATE LIMITED",
      duns: "771963934",
      sameAs: SITE,
      logo: `${SITE}/logo.png`,
    },
    jobLocation: {
      "@type": "Place",
      address: {
        "@type": "PostalAddress",
        streetAddress: "Survey No. 44, Plot A, Opp. Bhartiya Vidyapeeth School, Balewadi",
        addressLocality: "Pune",
        addressRegion: "Maharashtra",
        postalCode: "411045",
        addressCountry: "IN",
      },
    },
    ...(remote ? { jobLocationType: "TELECOMMUTE", applicantLocationRequirements: { "@type": "Country", name: "India" } } : {}),
  };
}

function injectJobMeta(html: string, job: any) {
  const url = `${SITE}/careers/${job.slug}`;
  const title = `${job.title} | Careers at Prowexa Technologies`;
  const description = `${job.title} (${job.employment_type}, ${job.location}). ${job.summary}`.slice(0, 160);
  const setMeta = (attr: string, key: string, value: string) => {
    const re = new RegExp(`(<meta[ ]+${attr}="${key}"[ ]+content=")[^"]*(")`, "i");
    html = html.replace(re, `$1${escAttr(value)}$2`);
  };
  html = html.replace(/<title>[^<]*<\/title>/i, `<title>${escHtml(title)}</title>`);
  html = html.replace(/(<link\s+rel="canonical"\s+href=")[^"]*(")/i, `$1${url}$2`);
  setMeta("name", "description", description);
  setMeta("property", "og:url", url);
  setMeta("property", "og:title", `We're hiring: ${job.title} (${job.location})`);
  setMeta("property", "og:description", job.summary);
  setMeta("name", "twitter:title", `We're hiring: ${job.title} (${job.location})`);
  setMeta("name", "twitter:description", job.summary);
  const ld = JSON.stringify(jobPostingSchema(job, url)).replace(/</g, "\\u003c");
  return html.replace("</head>", () => `<script type="application/ld+json">${ld}</script>\n</head>`);
}

async function serveJobPage(req: http.IncomingMessage, res: http.ServerResponse, slug: string) {
  let html = fs.readFileSync(path.join(DIST, "_shell.html"), "utf-8");
  let job: any = null;
  if (hasDatabase()) {
    try {
      const { rows } = await getPool().query(
        `SELECT ${PUBLIC_JOB_COLUMNS} FROM jobs WHERE slug = $1 AND is_open = true`,
        [slug.toLowerCase()],
      );
      job = rows[0] || null;
    } catch (err) {
      console.error("[server] job page lookup failed", err);
      res.statusCode = 503;
    }
  }
  if (job) html = injectJobMeta(html, job);
  else if (res.statusCode === 200) res.statusCode = 404;
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.setHeader("Cache-Control", "public, max-age=0, must-revalidate");
  res.end(req.method === "HEAD" ? undefined : html);
}

// The static sitemap plus one entry per open job.
async function serveSitemap(req: http.IncomingMessage, res: http.ServerResponse) {
  let xml = fs.readFileSync(path.join(DIST, "sitemap.xml"), "utf-8");
  const counts = await publishedCounts();
  if (counts) {
    for (const [page, key] of Object.entries(SECTION_PAGES)) {
      if (counts[key] > 0) continue;
      const loc = `<loc>${SITE}${page}</loc>`;
      const at = xml.indexOf(loc);
      if (at === -1) continue;
      const start = xml.lastIndexOf("<url>", at);
      const end = xml.indexOf("</url>", at) + "</url>".length;
      xml = xml.slice(0, start).trimEnd() + xml.slice(end);
    }
    if (counts.blogs > 0) {
      try {
        const { rows } = await getPool().query(
          "SELECT slug, COALESCE(updated_at, published_at, created_at) AS changed FROM blogs WHERE is_published = true",
        );
        const posts = rows
          .map((b: any) => `  <url>
    <loc>${SITE}/blogs/${b.slug}</loc>
    <lastmod>${new Date(b.changed).toISOString().slice(0, 10)}</lastmod>
  </url>
`)
          .join("");
        const index = xml.includes(`<loc>${SITE}/blogs</loc>`) ? "" : `  <url>
    <loc>${SITE}/blogs</loc>
    <changefreq>weekly</changefreq>
  </url>
`;
        xml = xml.replace("</urlset>", `${index}${posts}</urlset>`);
      } catch (err) {
        console.error("[server] sitemap blog lookup failed", err);
      }
    }
  }
  if (hasDatabase()) {
    try {
      const { rows } = await getPool().query(
        "SELECT slug, updated_at FROM jobs WHERE is_open = true AND slug IS NOT NULL ORDER BY sort_order, created_at DESC",
      );
      const entries = rows
        .map(
          (j: any) =>
            `  <url>\n    <loc>${SITE}/careers/${j.slug}</loc>\n    <lastmod>${new Date(j.updated_at).toISOString().slice(0, 10)}</lastmod>\n    <changefreq>weekly</changefreq>\n    <priority>0.7</priority>\n  </url>\n`,
        )
        .join("");
      xml = xml.replace("</urlset>", `${entries}</urlset>`);
    } catch (err) {
      console.error("[server] sitemap job lookup failed", err);
    }
  }
  res.setHeader("Content-Type", "application/xml; charset=utf-8");
  res.setHeader("Cache-Control", "public, max-age=300");
  res.end(req.method === "HEAD" ? undefined : xml);
}

// ---------------------------------------------------------------------------------------------
// Content sections (case studies, testimonials, blogs) come from the database. While a section has
// nothing published, its page is kept out of search (noindex + not in the sitemap) and menus hide it.
let countsCache: { at: number; value: PublishedCounts | null } = { at: 0, value: null };

async function publishedCounts(): Promise<PublishedCounts | null> {
  if (!hasDatabase()) return null;
  if (Date.now() - countsCache.at < 60_000) return countsCache.value;
  try {
    countsCache = { at: Date.now(), value: await getPublishedCounts() };
  } catch (err) {
    console.error("[server] content count lookup failed", err);
    countsCache = { at: Date.now(), value: null };
  }
  return countsCache.value;
}

const SECTION_PAGES: Record<string, keyof PublishedCounts> = {
  "/blogs": "blogs",
  "/testimonials": "testimonials",
  "/case-studies": "caseStudies",
};

function sendHtml(req: http.IncomingMessage, res: http.ServerResponse, html: string) {
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.setHeader("Cache-Control", "public, max-age=0, must-revalidate");
  res.end(req.method === "HEAD" ? undefined : html);
}

const NOINDEX_META = '<meta name="robots" content="noindex, follow" />';

/** Prerendered section page; adds noindex while the section is empty. */
async function serveSectionPage(req: http.IncomingMessage, res: http.ServerResponse, pathname: string) {
  const file = resolveStatic(pathname);
  if (!file) return serveStatic(req, res, pathname);
  let html = fs.readFileSync(file, "utf-8");
  const counts = await publishedCounts();
  if (counts && counts[SECTION_PAGES[pathname]] === 0) {
    html = html.replace("</head>", `${NOINDEX_META}\n</head>`);
    res.setHeader("X-Robots-Tag", "noindex, follow");
  }
  if (pathname === "/blogs" && counts?.blogs) {
    try {
      html = renderList(html, await listPublishedPosts());
    } catch (err) {
      console.error("[server] blog list failed", err);
    }
  }
  sendHtml(req, res, html);
}

/** Blog posts: complete HTML from the database, and a real 404 for slugs that are not published. */
async function serveBlogPost(req: http.IncomingMessage, res: http.ServerResponse, slug: string) {
  let html = fs.readFileSync(path.join(DIST, "_shell.html"), "utf-8");
  if (hasDatabase()) {
    try {
      const post = await getPublishedPost(slug);
      if (post) html = renderPost(fs.readFileSync(path.join(DIST, "_blog.html"), "utf-8"), post);
      else res.statusCode = 404;
    } catch (err) {
      console.error("[server] blog lookup failed", err);
      res.statusCode = 503;
    }
  }
  sendHtml(req, res, html);
}

/** llms.txt: a plain summary of the company for AI assistants, plus the published articles. */
async function serveLlmsTxt(req: http.IncomingMessage, res: http.ServerResponse) {
  let text = fs.readFileSync(path.join(DIST, "llms.txt"), "utf-8");
  if (hasDatabase()) {
    try {
      const posts = await listPublishedPosts();
      const clean = (s: string) => s.replace(/[\[\]\s]+/g, " ").trim();
      if (posts.length) {
        text += `\n## Articles\n\n${posts.map((p) => `- [${clean(p.title)}](${SITE}/blogs/${p.slug}): ${clean(p.description)}`).join("\n")}\n`;
      }
    } catch (err) {
      console.error("[server] llms.txt article list failed", err);
    }
  }
  res.setHeader("Content-Type", "text/plain; charset=utf-8");
  res.setHeader("Cache-Control", "public, max-age=300");
  res.end(req.method === "HEAD" ? undefined : text);
}

/** Careers page: open roles are loaded in the browser, so list them in the HTML too for crawlers. */
async function serveCareersPage(req: http.IncomingMessage, res: http.ServerResponse) {
  const file = resolveStatic("/careers");
  if (!file) return serveStatic(req, res, "/careers");
  let html = fs.readFileSync(file, "utf-8");
  if (hasDatabase()) {
    try {
      const { rows } = await getPool().query(
        "SELECT slug, title, location, employment_type FROM jobs WHERE is_open = true AND slug IS NOT NULL ORDER BY sort_order, created_at DESC",
      );
      if (rows.length) {
        const items = rows
          .map(
            (j: any) =>
              `<li><a href="/careers/${escAttr(j.slug)}">${escHtml(j.title)}</a> (${escHtml(j.employment_type)}, ${escHtml(j.location)})</li>`,
          )
          .join("");
        const list = `<nav aria-label="Open positions" class="mx-auto max-w-7xl px-6 pb-12"><h2 class="text-lg font-semibold">Open positions</h2><ul class="mt-2 list-disc pl-5 text-sm">${items}</ul></nav>`;
        html = html.replace("<footer", `${list}<footer`);
      }
    } catch (err) {
      console.error("[server] careers job list failed", err);
    }
  }
  sendHtml(req, res, html);
}

async function readBody(req: http.IncomingMessage, limit = MAX_BODY): Promise<string> {
  let size = 0;
  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    size += (chunk as Buffer).length;
    if (size > limit) throw Object.assign(new Error("Payload too large"), { status: 413 });
    chunks.push(chunk as Buffer);
  }
  return Buffer.concat(chunks).toString("utf-8");
}

async function serveApi(req: http.IncomingMessage, res: http.ServerResponse, url: URL, handler: Handler) {
  const limit = url.pathname.startsWith("/api/applications") ? MAX_APPLICATION_BODY : MAX_BODY;
  const raw = req.method === "GET" || req.method === "HEAD" ? "" : await readBody(req, limit);
  let body: unknown = raw || undefined;
  if (raw && (req.headers["content-type"] || "").includes("application/json")) {
    try {
      body = JSON.parse(raw);
    } catch {
      body = {};
    }
  }

  const vreq = Object.assign(req, { query: Object.fromEntries(url.searchParams), body }) as unknown as VercelRequest;
  const vres = Object.assign(res, {
    status(code: number) {
      res.statusCode = code;
      return vres;
    },
    json(data: unknown) {
      if (!res.getHeader("Content-Type")) res.setHeader("Content-Type", "application/json; charset=utf-8");
      res.end(JSON.stringify(data));
      return vres;
    },
    send(data: unknown) {
      res.end(typeof data === "string" ? data : JSON.stringify(data));
      return vres;
    },
  }) as unknown as VercelResponse;

  await handler(vreq, vres);
}

const server = http.createServer(async (req, res) => {
  for (const [key, value] of Object.entries(SECURITY_HEADERS)) res.setHeader(key, value);
  const url = new URL(req.url || "/", "http://localhost");

  try {
    const apiMatch = url.pathname.match(/^\/api\/([a-z0-9-]+)\/?$/i);
    if (apiMatch) {
      const handler = ROUTES[apiMatch[1]];
      if (!handler) {
        res.statusCode = 404;
        res.setHeader("Content-Type", "application/json; charset=utf-8");
        return res.end(JSON.stringify({ success: false, error: "Not found" }));
      }
      return await serveApi(req, res, url, handler);
    }
    if (req.method !== "GET" && req.method !== "HEAD") {
      res.statusCode = 405;
      return res.end();
    }
    if (url.pathname === "/sitemap.xml") return await serveSitemap(req, res);
    if (url.pathname === "/llms.txt") return await serveLlmsTxt(req, res);
    const keyFile = url.pathname.match(/^\/([0-9a-f]{32})\.txt$/);
    if (keyFile && indexNowEnabled() && hasDatabase() && keyFile[1] === (await indexNowKey())) {
      res.setHeader("Content-Type", "text/plain; charset=utf-8");
      return res.end(keyFile[1]);
    }
    const jobMatch = url.pathname.match(JOB_ROUTE);
    if (jobMatch) return await serveJobPage(req, res, jobMatch[1]);
    const page = url.pathname.replace(/\/+$/, "") || "/";
    if (page === "/careers") return await serveCareersPage(req, res);
    if (SECTION_PAGES[page]) return await serveSectionPage(req, res, page);
    const blogMatch = page.match(/^\/blogs\/([a-z0-9-]{1,160})$/i);
    if (blogMatch) return await serveBlogPost(req, res, blogMatch[1].toLowerCase());
    serveStatic(req, res, url.pathname);
  } catch (err: any) {
    console.error("[server] request failed:", err?.message);
    if (!res.headersSent) {
      res.statusCode = err?.status || 500;
      res.setHeader("Content-Type", "application/json; charset=utf-8");
      res.end(JSON.stringify({ success: false, error: err?.status === 413 ? "Payload too large" : "Server error" }));
    }
  }
});

// Apply db/schema.sql on boot (idempotent); retry while Postgres is still starting.
async function migrate() {
  if (!hasDatabase()) {
    console.warn("[server] DATABASE_URL not set; API routes will return 503.");
    return;
  }
  const sql = fs.readFileSync(SCHEMA, "utf-8");
  for (let attempt = 1; attempt <= 30; attempt++) {
    try {
      await getPool().query(sql);
      console.log("[server] database schema is up to date");
      return;
    } catch (err: any) {
      console.warn(`[server] database not ready (attempt ${attempt}): ${err?.message}`);
      await new Promise((r) => setTimeout(r, 2000));
    }
  }
  throw new Error("Could not apply database schema");
}

await migrate();

// `node server.mjs --blog-dry-run`: write one draft, print it, publish nothing, send no email.
if (process.argv.includes("--blog-dry-run")) {
  try {
    const result = await (await startDraftRun("dry-run")).done;
    console.log(`\nDry run ${result.status}: ${result.message}\nCost: $${result.costUsd.toFixed(3)}`);
    if (result.draftId) console.log(`Review it at /admin?tab=blog_agent&draft=${result.draftId} (nothing was published).`);
    process.exit(result.status === "failed" ? 1 : 0);
  } catch (err: any) {
    console.error(`Dry run failed: ${err?.message}`);
    process.exit(1);
  }
}

server.listen(PORT, () => console.log(`[server] Prowexa listening on :${PORT}`));

// Blog agent schedule: the last run is kept in the database, so restarts neither skip nor repeat one.
if (hasDatabase()) {
  await recoverStaleRuns(true);
  const tick = () => scheduleTick().catch((err) => console.error("[blog-agent] schedule failed:", err?.message));
  setTimeout(tick, 60_000).unref();
  setInterval(tick, 10 * 60_000).unref();
}

for (const signal of ["SIGTERM", "SIGINT"]) {
  process.on(signal, () => {
    server.close(() => process.exit(0));
    setTimeout(() => process.exit(0), 5000).unref();
  });
}

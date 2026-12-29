import type { VercelRequest, VercelResponse } from "@vercel/node";
import { UUID_RE } from "./_lib/activity.js";
import { requireAdmin } from "./_lib/auth.js";
import {
  BlogAgentError,
  approveDraft,
  blogModel,
  cancelRun,
  editDraft,
  hasApiKey,
  monthCostUsd,
  recoverStaleRuns,
  rejectDraft,
  requestChanges,
  startDraftRun,
} from "./_lib/blog-agent.js";
import { blogCta, getBlogSettings, saveBlogSettings } from "./_lib/blog-settings.js";
import { query } from "./_lib/db.js";
import { getBody, handleServerError, queryParam, requireDatabase, sendError, str } from "./_lib/http.js";

// Admin only.
// GET  /api/blog-agent            -> settings, drafts, runs, totals
// GET  /api/blog-agent?draft=<id> -> one draft with its article
// PUT  /api/blog-agent            -> save settings
// POST /api/blog-agent { action: run | cancel | approve | reject | changes | edit, id, version, note, article }
export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Robots-Tag", "noindex, nofollow");
  if (!requireDatabase(res)) return;

  try {
    const admin = await requireAdmin(req, res);
    if (!admin) return;

    if (req.method === "GET") {
      const id = queryParam(req, "draft");
      if (id) {
        if (!UUID_RE.test(id)) return sendError(res, 400, "Invalid id");
        const [draft] = await query(
          `SELECT d.id, d.status, d.category, d.search_query, d.title, d.article, d.questions, d.warnings, d.notes, d.version,
                  d.decided_by, d.decided_at, d.created_at, b.slug AS blog_slug, b.is_published AS blog_live
           FROM blog_drafts d LEFT JOIN blogs b ON b.id = d.blog_id WHERE d.id = $1`,
          [id],
        );
        if (!draft) return sendError(res, 404, "Draft not found");
        return res.json({ success: true, data: { ...draft, cta: blogCta(await getBlogSettings(), draft.category, draft.title) } });
      }
      await recoverStaleRuns();
      const [settings, spent, drafts, runs] = await Promise.all([
        getBlogSettings(),
        monthCostUsd(),
        query(
          `SELECT d.id, d.status, d.category, d.search_query, d.title, d.version, d.created_at, d.decided_at,
                  cardinality(d.questions) AS questions, cardinality(d.warnings) AS warnings,
                  b.slug AS blog_slug, b.is_published AS blog_live,
                  (SELECT COALESCE(SUM(cost_usd), 0)::float FROM blog_runs r WHERE r.draft_id = d.id) AS cost,
                  (SELECT COALESCE(SUM(total), 0)::int FROM blog_stats s WHERE s.slug = b.slug AND s.kind = 'view') AS views,
                  (SELECT COALESCE(SUM(total), 0)::int FROM blog_stats s WHERE s.slug = b.slug AND s.kind = 'cta') AS clicks,
                  (SELECT COUNT(*)::int FROM leads l WHERE l.source = '/blogs/' || b.slug) AS leads
           FROM blog_drafts d LEFT JOIN blogs b ON b.id = d.blog_id
           ORDER BY d.created_at DESC LIMIT 200`,
        ),
        query(
          `SELECT id, trigger, status, category, model, input_tokens, output_tokens, searches, cost_usd::float AS cost, message, started_at, finished_at
           FROM blog_runs ORDER BY started_at DESC LIMIT 30`,
        ),
      ]);
      return res.json({
        success: true,
        data: {
          settings,
          drafts,
          runs,
          monthCostUsd: spent,
          model: blogModel(),
          apiKeySet: hasApiKey(),
          emailSet: Boolean(process.env.SMTP_PASS),
        },
      });
    }

    if (req.method === "PUT") return res.json({ success: true, data: await saveBlogSettings(getBody(req)) });

    if (req.method === "POST") {
      const body = getBody(req);
      const action = str(body.action, 20);

      if (action === "run") {
        if (!hasApiKey()) return sendError(res, 409, "ANTHROPIC_API_KEY is not set on the server.");
        const { done } = await startDraftRun("manual");
        done.catch((err) => console.error("[blog-agent] manual run crashed:", err));
        return res.status(202).json({ success: true });
      }

      const id = str(body.id, 60);
      if (action === "cancel") {
        if (!UUID_RE.test(id)) return sendError(res, 400, "Invalid run");
        await cancelRun(id);
        return res.json({ success: true });
      }
      const version = Number(body.version);
      if (!UUID_RE.test(id) || !Number.isInteger(version)) return sendError(res, 400, "Invalid draft");

      if (action === "approve") return res.json({ success: true, data: await approveDraft(id, version, admin) });
      if (action === "reject") {
        await rejectDraft(id, version, admin);
        return res.json({ success: true });
      }
      if (action === "edit") {
        await editDraft(id, version, body.article);
        return res.json({ success: true });
      }
      if (action === "changes") {
        const { done } = await requestChanges(id, version, str(body.note, 3000), admin);
        done.catch((err) => console.error("[blog-agent] rewrite crashed:", err));
        return res.status(202).json({ success: true });
      }
      return sendError(res, 400, "Unknown action");
    }

    return sendError(res, 405, "Method not allowed");
  } catch (err) {
    if (err instanceof BlogAgentError) return sendError(res, 409, err.message);
    return handleServerError(res, err);
  }
}

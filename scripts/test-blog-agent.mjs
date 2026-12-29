// npm run blog:test -> end-to-end test of the blog agent against the real server code, with a fake
// Claude API and a fake mail server. No money is spent and no email leaves this computer.
// Needs an EMPTY throwaway PostgreSQL database in TEST_DATABASE_URL and a finished `npm run build`:
//   docker run -d --rm --name blog-test-db -e POSTGRES_PASSWORD=test -p 127.0.0.1:55433:5432 postgres:17-alpine
//   TEST_DATABASE_URL=postgresql://postgres:test@127.0.0.1:55433/postgres npm run blog:test
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import crypto from "node:crypto";
import http from "node:http";
import net from "node:net";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import pg from "pg";

const DB = process.env.TEST_DATABASE_URL;
if (!DB || !/@(localhost|127\.0\.0\.1)[:/]/.test(DB)) {
  console.error("Set TEST_DATABASE_URL to a throwaway database on this computer.");
  process.exit(1);
}
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const db = new pg.Pool({ connectionString: DB });
const q = async (sql, params) => (await db.query(sql, params)).rows;
const existing = await q("SELECT to_regclass('public.leads') AS t");
if (existing[0].t && (await q("SELECT 1 FROM leads UNION ALL SELECT 1 FROM blogs LIMIT 1")).length) {
  console.error("The test database already holds data. Use an empty one.");
  process.exit(1);
}

let passed = 0;
const test = async (name, fn) => {
  try {
    await fn();
    passed++;
    console.log(`ok   ${name}`);
  } catch (err) {
    console.error(`FAIL ${name}\n     ${err.message}`);
    process.exitCode = 1;
  }
};
const listen = (server) => new Promise((r) => server.listen(0, "127.0.0.1", () => r(server.address().port)));
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
async function until(fn, what) {
  for (let i = 0; i < 100; i++) {
    const value = await fn();
    if (value) return value;
    await wait(100);
  }
  throw new Error(`Timed out: ${what}`);
}

// --- Fake Claude ------------------------------------------------------------------------------
const GOOD = "https://example.gov.in/dairy-report";
const claude = { calls: [], topic: "how to choose milk delivery app for dairy", mode: "ok", note: "" };
const EVIL = "<script>alert(1)</script><img src=x onerror=alert(2)>";
const article = (extra) => ({
  title: "How to Choose a Milk Delivery App",
  slug: "Choose Milk Delivery App!!",
  description: "A short guide for dairy owners.",
  directAnswer: `Pick the app that fits your routes. ${EVIL}`,
  sections: [
    { heading: "What to check?", body: `- **Routes**\n- Billing\n\nSee [the report](${GOOD}), [bad](https://evil.example/x), [js](javascript:alert(1)) and [our page](/dairy-erp).` },
    { heading: "Compare", body: "| Way | Cost |\n| --- | --- |\n| Register | ₹500 |\n| App | 100% guaranteed profit |" },
    { heading: "Steps", body: extra || "1. List needs\n2. See a demo" },
  ],
  faq: [{ question: "Is it hard?", answer: "No. $& $1 stay as they are." }],
  sources: [{ title: "Report", url: GOOD }, { title: "Evil", url: "https://evil.example/x" }],
  questionsForOwner: ["Is the customer app on Android and iPhone?"],
});
function sse(res, blocks, stop, usage) {
  res.writeHead(200, { "content-type": "text/event-stream" });
  const send = (e) => res.write(`event: ${e.type}\ndata: ${JSON.stringify(e)}\n\n`);
  send({ type: "message_start", message: { id: "msg_1", type: "message", role: "assistant", model: "claude-sonnet-5-6", content: [], stop_reason: null, stop_sequence: null, usage: { ...usage, output_tokens: 0 } } });
  blocks.forEach((b, index) => {
    if (b.type === "text") {
      send({ type: "content_block_start", index, content_block: { type: "text", text: "", citations: null } });
      send({ type: "content_block_delta", index, delta: { type: "text_delta", text: b.text } });
    } else send({ type: "content_block_start", index, content_block: b });
    send({ type: "content_block_stop", index });
  });
  send({ type: "message_delta", delta: { stop_reason: stop, stop_sequence: null }, usage });
  send({ type: "message_stop" });
  res.end();
}
const claudeServer = http.createServer(async (req, res) => {
  let raw = "";
  for await (const c of req) raw += c;
  const body = JSON.parse(raw);
  claude.calls.push(body);
  if (claude.mode === "unauthorized") {
    res.writeHead(401, { "content-type": "application/json" });
    return res.end(JSON.stringify({ type: "error", error: { type: "authentication_error", message: "invalid x-api-key" } }));
  }
  if (body.tools) {
    const usage = { input_tokens: 40000, output_tokens: 2000, cache_creation_input_tokens: 0, cache_read_input_tokens: 0, server_tool_use: { web_search_requests: 3, web_fetch_requests: 0 } };
    const text = claude.mode === "no-topic" ? "NO_TOPIC: everything is covered" : `TOPIC: Choosing an app\nQUERY: ${claude.topic}\nWHY: buyers\nNOTES:\nFact (${GOOD})`;
    return sse(res, [
      { type: "server_tool_use", id: "srvtoolu_1", name: "web_search", input: { query: "x" }, caller: { type: "direct" } },
      { type: "web_search_tool_result", tool_use_id: "srvtoolu_1", caller: { type: "direct" }, content: [{ type: "web_search_result", title: "Report", url: GOOD, encrypted_content: "x", page_age: null }] },
      { type: "text", text },
    ], "end_turn", usage);
  }
  if (claude.mode === "slow") {
    res.on("close", () => (claude.aborted = !res.writableEnded));
    await wait(3000);
    if (res.destroyed) return;
  }
  await wait(400);
  const usage = { input_tokens: 6000, output_tokens: 5000, cache_creation_input_tokens: 0, cache_read_input_tokens: 0 };
  if (claude.mode === "refusal") return sse(res, [], "refusal", usage);
  const rewrite = JSON.stringify(body.messages).includes("owner_notes");
  sse(res, [{ type: "text", text: JSON.stringify(article(rewrite ? "Rewritten with the owner's note." : "")) }], "end_turn", usage);
});

// --- Fake mail server -------------------------------------------------------------------------
const mails = [];
const smtp = net.createServer((s) => {
  let data = null;
  let buffer = "";
  s.on("error", () => {});
  s.write("220 test\r\n");
  s.on("data", (chunk) => {
    buffer += chunk;
    let at;
    while ((at = buffer.indexOf("\r\n")) >= 0) {
      const line = buffer.slice(0, at);
      buffer = buffer.slice(at + 2);
      if (data !== null) {
        if (line === ".") {
          mails.push(data.replace(/=\n/g, "").replace(/=3D/g, "="));
          data = null;
          s.write("250 ok\r\n");
        } else data += `${line}\n`;
      } else if (/^EHLO/i.test(line)) s.write("250-test\r\n250 AUTH PLAIN\r\n");
      else if (/^AUTH/i.test(line)) s.write("235 ok\r\n");
      else if (/^DATA/i.test(line)) {
        data = "";
        s.write("354 go\r\n");
      } else if (/^QUIT/i.test(line)) s.end("221 bye\r\n");
      else s.write("250 ok\r\n");
    }
  });
});

// --- Start the real server --------------------------------------------------------------------
const [claudePort, smtpPort] = [await listen(claudeServer), await listen(smtp)];
const probe = net.createServer();
const port = await listen(probe);
await new Promise((r) => probe.close(r));
const outfile = path.join(root, "node_modules/.cache/blog-agent/test-server.mjs");
await build({
  entryPoints: [path.join(root, "server/index.ts")], outfile, bundle: true, platform: "node", target: "node22", format: "esm",
  external: ["pg-native"], logLevel: "warning",
  banner: { js: "import { createRequire } from 'module'; const require = createRequire(import.meta.url);" },
});
const env = {
  PATH: process.env.PATH, SystemRoot: process.env.SystemRoot, NODE_ENV: "production", PORT: String(port),
  DATABASE_URL: DB, DIST_DIR: path.join(root, "dist"), SCHEMA_FILE: path.join(root, "db/schema.sql"),
  ADMIN_EMAILS: "owner@example.com", ANTHROPIC_API_KEY: "test-key", ANTHROPIC_BASE_URL: `http://127.0.0.1:${claudePort}`,
  SMTP_HOST: "127.0.0.1", SMTP_PORT: String(smtpPort), SMTP_USER: "u", SMTP_PASS: "p",
};
let log = "";
const app = spawn(process.execPath, [outfile], { env });
app.stdout.on("data", (d) => (log += d));
app.stderr.on("data", (d) => (log += d));
const base = `http://localhost:${port}`;

try {
  await until(() => fetch(`${base}/api/health`).then((r) => r.ok, () => false), "server start");
  const token = crypto.randomBytes(16).toString("hex");
  await q("INSERT INTO admin_sessions (token_hash, admin_email, expires_at) VALUES ($1, 'owner@example.com', NOW() + INTERVAL '1 hour')", [crypto.createHash("sha256").update(token).digest("hex")]);
  const api = async (method, url, body, signedIn = true) => {
    const r = await fetch(base + url, { method, headers: { "content-type": "application/json", ...(signedIn ? { cookie: `prowexa_admin=${token}` } : {}) }, body: body && JSON.stringify(body) });
    return { status: r.status, body: await r.json() };
  };
  const post = (body) => api("POST", "/api/blog-agent", body);
  const idle = () => until(async () => !(await q("SELECT 1 FROM blog_runs WHERE status = 'running'")).length, "run to finish");
  const newest = async () => (await q("SELECT * FROM blog_drafts ORDER BY created_at DESC LIMIT 1"))[0];
  const page = async (url) => {
    const r = await fetch(base + url);
    return { status: r.status, html: await r.text(), headers: r.headers };
  };

  await test("everything in the agent API needs a signed-in admin", async () => {
    for (const [m, b] of [["GET"], ["PUT", { enabled: true }], ["POST", { action: "run" }], ["POST", { action: "approve", id: crypto.randomUUID(), version: 1 }]]) {
      assert.equal((await api(m, "/api/blog-agent", b, false)).status, 401);
    }
    assert.equal((await q("SELECT 1 FROM blog_runs")).length, 0);
  });

  await test("settings are saved and cleaned", async () => {
    const { settings } = (await api("GET", "/api/blog-agent")).body.data;
    assert.equal(settings.enabled, false);
    const r = await api("PUT", "/api/blog-agent", { ...settings, focus: "dairy", trendingKeywords: "milk app trend", intervalDays: 999, whatsappNumber: "98765 43210", products: { ...settings.products, dairy: { ...settings.products.dairy, page: "//evil.example" } } });
    assert.equal(r.body.data.intervalDays, 30);
    assert.equal(r.body.data.whatsappNumber, "919876543210");
    assert.equal(r.body.data.products.dairy.page, "/dairy-erp");
  });

  await test("a run creates one private draft, and a second run cannot overlap", async () => {
    const [a, b] = await Promise.all([post({ action: "run" }), post({ action: "run" })]);
    assert.deepEqual([a.status, b.status].sort(), [202, 409]);
    await idle();
    assert.equal((await q("SELECT 1 FROM blog_drafts")).length, 1);
    assert.equal((await q("SELECT 1 FROM blogs")).length, 0);
    const [run] = await q("SELECT * FROM blog_runs");
    assert.equal(run.status, "succeeded", run.message);
    // (46000 in * $2 + 7000 out * $10) / 1M + 3 searches * $0.01
    assert.equal(Number(run.cost_usd), 0.192);
  });

  await test("the request to Claude is limited and carries the owner's keywords", async () => {
    const [r, w] = claude.calls;
    assert.equal(r.model, "claude-sonnet-5-6");
    assert.equal(r.tools[0].max_uses, 5);
    assert.match(JSON.stringify(r.messages), /milk app trend/);
    assert.equal(w.tools, undefined);
  });

  await test("links that the search did not return are removed, and claims are flagged", async () => {
    const d = await newest();
    const text = JSON.stringify(d.article);
    assert.doesNotMatch(text, /evil\.example|javascript:/);
    assert.match(text, /example\.gov\.in/);
    assert.equal(d.article.slug, "choose-milk-delivery-app");
    assert.ok(d.warnings.some((w) => /guarantee/i.test(w)));
    assert.ok(d.warnings.some((w) => /₹500/.test(w)));
  });

  await test("the draft email links to the admin panel and has no approve link", async () => {
    const mail = await until(() => mails.find((m) => /New blog draft/.test(m)), "email");
    assert.match(mail, /admin\?tab=blog_agent/);
    assert.doesNotMatch(mail, /action=approve/);
  });

  await test("a draft is nowhere on the public site", async () => {
    assert.equal((await page("/blogs/choose-milk-delivery-app")).status, 404);
    assert.equal((await api("GET", "/api/content?type=blogs&slug=choose-milk-delivery-app", null, false)).status, 404);
    for (const url of ["/blogs", "/sitemap.xml", "/llms.txt", "/api/content?type=blogs"]) assert.doesNotMatch((await page(url)).html, /choose-milk-delivery-app/);
    assert.equal((await page("/blogs")).headers.get("x-robots-tag"), "noindex, follow");
  });

  await test("request changes rewrites the draft; the old version can no longer be approved", async () => {
    const before = await newest();
    assert.equal((await post({ action: "changes", id: before.id, version: before.version, note: "" })).status, 409);
    assert.equal((await post({ action: "changes", id: before.id, version: before.version, note: "App is on Android" })).status, 202);
    assert.equal((await post({ action: "approve", id: before.id, version: before.version })).status, 409);
    await idle();
    const after = await until(async () => { const d = await newest(); return d.status === "pending" && d; }, "rewrite");
    assert.equal(after.version, before.version + 1);
    assert.match(JSON.stringify(after.article), /Rewritten with the owner/);
    assert.match(JSON.stringify(claude.calls.at(-1).messages), /App is on Android/);
    assert.equal((await post({ action: "approve", id: before.id, version: before.version })).status, 409);
    assert.ok(await until(() => mails.some((m) => /Rewritten draft/.test(m)), "rewrite email"));
  });

  await test("a failed rewrite keeps the previous version reviewable", async () => {
    const before = await newest();
    claude.mode = "refusal";
    await post({ action: "changes", id: before.id, version: before.version, note: "again" });
    await idle();
    claude.mode = "ok";
    const after = await until(async () => { const d = await newest(); return d.status === "pending" && d; }, "recovery");
    assert.equal(after.version, before.version);
    assert.ok(await until(() => mails.some((m) => /run failed/.test(m)), "failure email"));
  });

  await test("manual edits are saved", async () => {
    const d = await newest();
    const edited = { ...d.article, title: "Edited: Milk Delivery App Guide" };
    assert.equal((await post({ action: "edit", id: d.id, version: d.version, article: edited })).status, 200);
    assert.equal((await newest()).title, edited.title);
  });

  await test("approve publishes the article once", async () => {
    const d = await newest();
    const results = await Promise.all([1, 2].map(() => post({ action: "approve", id: d.id, version: d.version })));
    assert.deepEqual(results.map((r) => r.status).sort(), [200, 409]);
    assert.equal((await q("SELECT 1 FROM blogs WHERE is_published")).length, 1);
  });

  await test("the live page has full, safe HTML with metadata and schema", async () => {
    const { status, html } = await page("/blogs/choose-milk-delivery-app");
    assert.equal(status, 200);
    assert.match(html, /<h1[^>]*>Edited: Milk Delivery App Guide<\/h1>/);
    assert.match(html, /<link rel="canonical" href="https:\/\/www\.prowexa\.com\/blogs\/choose-milk-delivery-app" \/>/);
    assert.match(html, /<meta property="og:type" content="article"/);
    assert.match(html, /<title>Edited: Milk Delivery App Guide \| Prowexa Technologies<\/title>/);
    assert.match(html, /\$&amp; \$1 stay as they are/);
    assert.match(html, /<table/);
    assert.match(html, /<footer/);
    assert.doesNotMatch(html, /<script>alert|<img src=x/);
    assert.match(html, /wa\.me\/919876543210\?text=[^"]*Edited/);
    const ld = JSON.parse(html.match(/<script type="application\/ld\+json">(.*?)<\/script>/s)[1]);
    assert.deepEqual(ld["@graph"].map((g) => g["@type"]), ["BlogPosting", "BreadcrumbList", "FAQPage"]);
    const data = JSON.parse(html.match(/<script type="application\/json" id="blog-post-data">(.*?)<\/script>/s)[1]);
    assert.equal(data.slug, "choose-milk-delivery-app");
    assert.equal(data.research, undefined);
  });

  await test("tracking counts a visitor once and only for live articles", async () => {
    for (const kind of ["view", "view", "cta"]) await api("POST", "/api/track", { slug: "choose-milk-delivery-app", kind }, false);
    await api("POST", "/api/track", { slug: "not-real", kind: "view" }, false);
    assert.deepEqual((await q("SELECT slug, kind, total FROM blog_stats ORDER BY kind")).map((r) => [r.kind, r.total]), [["cta", 1], ["view", 1]]);
  });

  await test("a lead is credited to the article", async () => {
    const lead = { name: "A", email: "a@example.com", message: "Hi", service: "academy-enquiry: X", source: "/blogs/choose-milk-delivery-app" };
    assert.equal((await api("POST", "/api/leads", lead, false)).status, 201);
    await api("POST", "/api/leads", { ...lead, source: "https://evil.example" }, false);
    assert.deepEqual((await q("SELECT source FROM leads ORDER BY created_at")).map((l) => l.source), [lead.source, null]);
    assert.equal((await api("GET", "/api/blog-agent")).body.data.drafts[0].leads, 1);
  });

  await test("a repeated topic is skipped before the article is paid for", async () => {
    const calls = claude.calls.length;
    claude.topic = "choosing milk delivery apps for a dairy: how to choose";
    await post({ action: "run" });
    await idle();
    assert.equal((await q("SELECT status FROM blog_runs ORDER BY started_at DESC LIMIT 1"))[0].status, "skipped");
    assert.equal(claude.calls.length, calls + 1);
  });

  await test("a new draft can be cancelled: Claude is stopped, cost is kept, no draft or email", async () => {
    const count = async (t) => (await q(`SELECT COUNT(*)::int AS n FROM ${t}`))[0].n;
    const [drafts, sent] = [await count("blog_drafts"), mails.length];
    claude.mode = "slow";
    claude.topic = "milk route planning problem";
    await post({ action: "run" });
    const run = await until(async () => claude.calls.at(-1).tools === undefined && (await q("SELECT id FROM blog_runs WHERE status = 'running'"))[0], "writing step");
    assert.equal((await api("POST", "/api/blog-agent", { action: "cancel", id: run.id }, false)).status, 401);
    assert.equal((await post({ action: "cancel", id: run.id })).status, 200);
    await idle();
    claude.mode = "ok";
    const [row] = await q("SELECT * FROM blog_runs WHERE id = $1", [run.id]);
    assert.equal(row.status, "cancelled");
    assert.equal(Number(row.cost_usd), 0.13);
    await until(() => claude.aborted, "request to Claude to stop");
    await wait(300);
    assert.equal(await count("blog_drafts"), drafts);
    assert.equal(mails.length, sent);
    assert.equal((await post({ action: "cancel", id: run.id })).status, 409);
  });

  await test("a cancelled rewrite keeps the previous version", async () => {
    claude.topic = "cow feed cost tracking sheet";
    await post({ action: "run" });
    await idle();
    const d = await newest();
    claude.mode = "slow";
    await post({ action: "changes", id: d.id, version: d.version, note: "shorter" });
    assert.equal((await post({ action: "cancel", id: d.id })).status, 200);
    await idle();
    claude.mode = "ok";
    const after = await until(async () => { const x = await newest(); return x.status === "pending" && x; }, "draft back");
    assert.equal(after.version, d.version);
  });

  await test("reject keeps the draft private", async () => {
    claude.topic = "farmer payment register software price";
    await post({ action: "run" });
    await idle();
    const d = await newest();
    assert.equal((await post({ action: "reject", id: d.id, version: d.version })).status, 200);
    assert.equal((await post({ action: "approve", id: d.id, version: d.version })).status, 409);
    assert.equal((await q("SELECT 1 FROM blogs")).length, 1);
  });

  await test("a rejected API key fails cleanly without leaking details", async () => {
    claude.mode = "unauthorized";
    claude.topic = "something new entirely";
    await post({ action: "run" });
    await idle();
    claude.mode = "ok";
    const [run] = await q("SELECT * FROM blog_runs ORDER BY started_at DESC LIMIT 1");
    assert.equal(run.status, "failed");
    assert.match(run.message, /ANTHROPIC_API_KEY/);
    assert.doesNotMatch(log + JSON.stringify(mails), /test-key/);
  });

  await test("the monthly budget stops new runs before any API call", async () => {
    const { settings } = (await api("GET", "/api/blog-agent")).body.data;
    await api("PUT", "/api/blog-agent", { ...settings, monthlyBudgetUsd: 1 });
    await q("INSERT INTO blog_runs (trigger, status, cost_usd) VALUES ('manual', 'succeeded', 5)");
    const calls = claude.calls.length;
    await post({ action: "run" });
    await idle();
    assert.equal(claude.calls.length, calls);
    await q("DELETE FROM blog_runs WHERE cost_usd = 5");
  });

  await test("dry run writes a draft, sends no email and publishes nothing", async () => {
    claude.topic = "dairy subscription holiday management";
    await api("PUT", "/api/blog-agent", { ...(await api("GET", "/api/blog-agent")).body.data.settings, monthlyBudgetUsd: 20 });
    await wait(300);
    const sent = mails.length;
    const dry = spawn(process.execPath, [outfile, "--blog-dry-run"], { env });
    let out = "";
    dry.stdout.on("data", (d) => (out += d));
    dry.stderr.on("data", (d) => (out += d));
    assert.equal(await new Promise((r) => dry.on("exit", r)), 0, out);
    assert.match(out, /Dry run succeeded/);
    assert.equal(mails.length, sent);
    assert.equal((await q("SELECT 1 FROM blogs")).length, 1);
  });

  await test("unpublishing takes the article down", async () => {
    const [blog] = await q("SELECT id FROM blogs");
    await api("PATCH", `/api/admin?resource=blogs&id=${blog.id}`, { is_published: false });
    assert.equal((await page("/blogs/choose-milk-delivery-app")).status, 404);
  });

  await test("product pages are complete HTML and in the sitemap", async () => {
    const sitemap = (await page("/sitemap.xml")).html;
    for (const url of ["/dairy-erp", "/custom-billing-software", "/python-fastapi-devops-course"]) {
      const { status, html } = await page(url);
      assert.equal(status, 200);
      assert.equal(html.match(/<h1/g).length, 1);
      assert.match(html, new RegExp(`rel="canonical" href="https://www.prowexa.com${url}"`));
      assert.match(html, /"@type":"FAQPage"/);
      assert.match(sitemap, new RegExp(`${url}<`));
    }
    for (const url of ["/", "/portfolio", "/academy", "/careers", "/contact"]) assert.equal((await page(url)).status, 200);
  });
} catch (err) {
  console.error(err, "\n", log);
  process.exitCode = 1;
} finally {
  app.kill();
  claudeServer.close();
  smtp.close();
  await db.end();
}
console.log(`\n${passed} tests passed${process.exitCode ? ", with failures" : ""}`);
process.exit(process.exitCode || 0);

// The structured article used by the blog agent, the admin preview and the public pages.
// Articles never contain HTML: text is a small Markdown subset that is parsed into plain data and
// rendered by React, which escapes everything. There is no way to get a tag or script through.

export interface ArticleSection {
  heading: string;
  body: string;
}
export interface ArticleFaq {
  question: string;
  answer: string;
}
export interface ArticleSource {
  title: string;
  url: string;
}
export interface Article {
  title: string;
  slug: string;
  description: string;
  directAnswer: string;
  sections: ArticleSection[];
  faq: ArticleFaq[];
  sources: ArticleSource[];
}

export interface BlogCta {
  kind: "demo" | "register";
  heading: string;
  text: string;
  label: string;
  href: string;
  pageLabel: string;
  page: string;
}

export type Inline = { type: "text" | "bold"; text: string } | { type: "link"; text: string; href: string };
export type Block =
  | { type: "paragraph"; content: Inline[] }
  | { type: "heading"; content: Inline[] }
  | { type: "list"; ordered: boolean; items: Inline[][] }
  | { type: "table"; head: Inline[][]; rows: Inline[][][] };

/** Links may go to our own pages ("/dairy-erp") or to https sites; everything else is dropped. */
export function safeHref(value: string): string | null {
  const href = value.trim();
  if (/^\/(?![/\\])[\w\-/.?=&%#]*$/.test(href)) return href;
  try {
    const url = new URL(href);
    return url.protocol === "https:" && !url.username && !url.password ? url.href : null;
  } catch {
    return null;
  }
}

const INLINE = /\*\*([^*\n]+)\*\*|\[([^\]\n]+)\]\(([^)\s]+)\)/g;

export function parseInline(text: string): Inline[] {
  const out: Inline[] = [];
  let last = 0;
  for (const m of text.matchAll(INLINE)) {
    if (m.index > last) out.push({ type: "text", text: text.slice(last, m.index) });
    if (m[1] !== undefined) out.push({ type: "bold", text: m[1] });
    else {
      const href = safeHref(m[3]);
      out.push(href ? { type: "link", text: m[2], href } : { type: "text", text: m[2] });
    }
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push({ type: "text", text: text.slice(last) });
  return out;
}

const BULLET = /^\s*[-*•]\s+/;
const NUMBER = /^\s*\d{1,2}[.)]\s+/;
const TABLE_ROW = /^\s*\|.*\|\s*$/;
const TABLE_RULE = /^\s*\|[\s:|-]+\|\s*$/;
const cells = (line: string) =>
  line.trim().replace(/^\||\|$/g, "").split("|").map((c) => parseInline(c.trim()));

export function parseBlocks(markdown: string): Block[] {
  const lines = markdown.replace(/\r\n?/g, "\n").split("\n");
  const blocks: Block[] = [];
  let paragraph: string[] = [];
  const flush = () => {
    if (paragraph.length) blocks.push({ type: "paragraph", content: parseInline(paragraph.join(" ")) });
    paragraph = [];
  };
  for (let i = 0; i < lines.length; ) {
    const line = lines[i];
    if (!line.trim()) {
      flush();
      i++;
    } else if (/^\s*#{1,6}\s+/.test(line)) {
      flush();
      blocks.push({ type: "heading", content: parseInline(line.replace(/^\s*#{1,6}\s+/, "").trim()) });
      i++;
    } else if (BULLET.test(line) || NUMBER.test(line)) {
      flush();
      const marker = BULLET.test(line) ? BULLET : NUMBER;
      const items: Inline[][] = [];
      while (i < lines.length && marker.test(lines[i])) items.push(parseInline(lines[i++].replace(marker, "").trim()));
      blocks.push({ type: "list", ordered: marker === NUMBER, items });
    } else if (TABLE_ROW.test(line) && i + 1 < lines.length && TABLE_RULE.test(lines[i + 1])) {
      flush();
      const head = cells(line);
      const rows: Inline[][][] = [];
      i += 2;
      while (i < lines.length && TABLE_ROW.test(lines[i])) rows.push(cells(lines[i++]));
      blocks.push({ type: "table", head, rows });
    } else {
      paragraph.push(line.trim());
      i++;
    }
  }
  flush();
  return blocks;
}

/** Markdown -> plain text, for structured data and checks. */
export const plainText = (markdown: string) =>
  markdown
    .replace(INLINE, (_, bold, label) => bold ?? label)
    .replace(/^\s*(#{1,6}|[-*•]|\d{1,2}[.)])\s+/gm, "")
    .replace(/\s+/g, " ")
    .trim();

export function slugify(text: string) {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .slice(0, 80)
    .replace(/(^-|-$)/g, "");
}

const line = (v: unknown, max: number) =>
  // eslint-disable-next-line no-control-regex
  String(v ?? "").replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\ufeff]+/g, " ").replace(/\s+/g, " ").trim().slice(0, max);
const text = (v: unknown, max: number) =>
  String(v ?? "")
    .replace(/\r\n?/g, "\n")
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u0009\u000b-\u001f\u007f\u200b-\u200f\u202a-\u202e\ufeff]/g, "")
    .trim()
    .slice(0, max);

/**
 * Cleans an article before it is stored. With `allowedUrls`, external links and sources that the web
 * search did not return are removed, so neither the model nor a web page can plant a link.
 */
export function cleanArticle(input: any, allowedUrls?: ReadonlySet<string>): { article: Article; removedLinks: number } {
  let removedLinks = 0;
  const allowed = (href: string) => href.startsWith("/") || !allowedUrls || allowedUrls.has(href);
  const links = (value: string) =>
    value.replace(/\[([^\]\n]+)\]\(([^)\s]+)\)/g, (_, label, raw) => {
      const href = safeHref(raw);
      if (href && allowed(href)) return `[${label}](${href})`;
      removedLinks++;
      return label;
    });
  const list = (v: unknown, max: number): any[] => (Array.isArray(v) ? v.slice(0, max).filter((x) => x && typeof x === "object") : []);

  const title = line(input?.title, 160);
  const seen = new Set<string>();
  const sources = list(input?.sources, 15).flatMap((s) => {
    const href = safeHref(String(s.url ?? ""));
    if (!href || href.startsWith("/") || !allowed(href)) {
      removedLinks++;
      return [];
    }
    if (seen.has(href)) return [];
    seen.add(href);
    return [{ title: line(s.title, 200) || new URL(href).hostname, url: href }];
  });
  const article: Article = {
    title,
    slug: slugify(line(input?.slug, 120)) || slugify(title),
    description: line(input?.description, 300),
    directAnswer: links(text(input?.directAnswer, 1500)),
    sections: list(input?.sections, 20)
      .map((s) => ({ heading: line(s.heading, 200), body: links(text(s.body, 8000)) }))
      .filter((s) => s.heading && s.body),
    faq: list(input?.faq, 12)
      .map((f) => ({ question: line(f.question, 300), answer: links(text(f.answer, 2000)) }))
      .filter((f) => f.question && f.answer),
    sources,
  };
  return { article, removedLinks };
}

export const articleText = (a: Article) =>
  [a.title, a.description, a.directAnswer, ...a.sections.flatMap((s) => [s.heading, s.body]), ...a.faq.flatMap((f) => [f.question, f.answer])]
    .map(plainText)
    .join("\n");

/** Readable copy kept in blogs.content. */
export const articleMarkdown = (a: Article) =>
  [
    a.directAnswer,
    ...a.sections.map((s) => `## ${s.heading}\n\n${s.body}`),
    ...(a.faq.length ? ["## Frequently asked questions", ...a.faq.map((f) => `### ${f.question}\n\n${f.answer}`)] : []),
    ...(a.sources.length ? [`## Sources\n\n${a.sources.map((s) => `- [${s.title.replace(/[[\]]/g, "")}](${s.url})`).join("\n")}`] : []),
  ].join("\n\n");

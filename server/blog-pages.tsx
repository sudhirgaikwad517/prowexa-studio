// Full HTML for the blog list and posts, so search engines and AI crawlers read them without
// running JavaScript. The same data is embedded for the app, which then takes over the page.
import { renderToStaticMarkup } from "react-dom/server";
import type { BlogPost, BlogSummary } from "../api/_lib/blog-public.js";
import { ArticleBody, LegacyBody } from "../src/components/blog/article-body";
import { blogSchema, formatBlogDate } from "../src/lib/blog-schema";

const SITE = "https://www.prowexa.com";
/** JSON that is safe inside a <script> element. */
const json = (data: unknown) => JSON.stringify(data).replace(/</g, "\\u003c").replace(/\u2028/g, "\\u2028").replace(/\u2029/g, "\\u2029");
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

function PostPage({ post }: { post: BlogPost }) {
  return (
    <main className="flex-1 py-16">
      <article className="mx-auto max-w-4xl px-6">
        <nav aria-label="Breadcrumb" className="text-xs text-muted-foreground">
          <a href="/">Home</a> / <a href="/blogs">Blogs</a>
        </nav>
        <header className="mt-8">
          <p className="text-xs text-muted-foreground">
            {post.author} • <time dateTime={new Date(post.published_at).toISOString()}>{formatBlogDate(post.published_at)}</time>
          </p>
          <h1 className="mt-6 text-3xl font-extrabold leading-tight tracking-tight md:text-5xl">{post.title}</h1>
          <p className="mt-4 text-lg leading-relaxed text-muted-foreground">{post.description}</p>
        </header>
        <div className="mt-12">
          {post.article ? <ArticleBody article={post.article} cta={post.cta} /> : <LegacyBody content={post.content} />}
        </div>
      </article>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json(blogSchema(post)) }} />
    </main>
  );
}

function PostCards({ posts }: { posts: BlogSummary[] }) {
  return (
    <>
      {posts.map((p) => (
        <div key={p.slug} className="flex flex-col rounded-2xl border border-border bg-card p-8 text-left shadow-card">
          <p className="mb-4 text-xs text-muted-foreground">
            {p.author} • <time dateTime={new Date(p.published_at).toISOString()}>{formatBlogDate(p.published_at)}</time>
          </p>
          <h2 className="text-xl font-bold tracking-tight">
            <a href={`/blogs/${p.slug}`}>{p.title}</a>
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{p.description}</p>
        </div>
      ))}
    </>
  );
}

function setMeta(html: string, attr: "name" | "property", key: string, value: string) {
  const re = new RegExp(`(<meta\\s+${attr}="${key}"\\s+content=")[^"]*(")`, "i");
  return html.replace(re, (_, a, b) => a + esc(value) + b);
}

const embed = (html: string, id: string, data: unknown) =>
  html.replace("</head>", () => `<script type="application/json" id="${id}">${json(data)}</script>\n</head>`);

/** `template` is dist/_blog.html: the site header and footer around a slot. */
export function renderPost(template: string, post: BlogPost) {
  const url = `${SITE}/blogs/${post.slug}`;
  const title = `${post.title} | Prowexa Technologies`;
  let html = template
    .replace(/<title>[^<]*<\/title>/i, () => `<title>${esc(title)}</title>`)
    .replace(/(<link\s+rel="canonical"\s+href=")[^"]*(")/i, (_, a, b) => a + url + b);
  html = setMeta(html, "name", "description", post.description);
  html = setMeta(html, "property", "og:type", "article");
  html = setMeta(html, "property", "og:url", url);
  html = setMeta(html, "property", "og:title", post.title);
  html = setMeta(html, "property", "og:description", post.description);
  html = setMeta(html, "name", "twitter:url", url);
  html = setMeta(html, "name", "twitter:title", post.title);
  html = setMeta(html, "name", "twitter:description", post.description);
  if (post.cover_image && /^https:\/\//.test(post.cover_image)) {
    html = setMeta(html, "property", "og:image", post.cover_image);
    html = setMeta(html, "name", "twitter:image", post.cover_image);
  }
  html = html.replace("<!--BLOG_SLOT-->", () => renderToStaticMarkup(<PostPage post={post} />));
  return embed(html, "blog-post-data", post);
}

/** Fills the empty grid of the prerendered /blogs page. */
export function renderList(html: string, posts: BlogSummary[]) {
  html = html.replace(/(<div data-blog-list="[^"]*"[^>]*>)(<\/div>)/, (_, a, b) => a + renderToStaticMarkup(<PostCards posts={posts} />) + b);
  return embed(html, "blog-list-data", posts);
}

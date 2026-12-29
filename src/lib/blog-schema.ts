import { articleText, plainText, type Article } from "./blog-article";

const SITE = "https://www.prowexa.com";

export interface SchemaPost {
  title: string;
  slug: string;
  description: string;
  author: string;
  cover_image?: string | null;
  published_at?: string;
  updated_at?: string | null;
  content?: string;
  article?: Article | null;
}

/** Article, breadcrumb and FAQ structured data for a post. */
export function blogSchema(post: SchemaPost) {
  const url = `${SITE}/blogs/${post.slug}`;
  const iso = (v?: string | null) => (v ? new Date(v).toISOString() : undefined);
  const byTeam = /prowexa/i.test(post.author);
  const organization = { "@type": "Organization", "@id": `${SITE}/#organization`, name: "Prowexa Technologies", url: SITE, logo: { "@type": "ImageObject", url: `${SITE}/logo.png` } };
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BlogPosting",
        "@id": `${url}#article`,
        mainEntityOfPage: url,
        url,
        headline: post.title.slice(0, 110),
        description: post.description,
        image: post.cover_image || `${SITE}/og-image.jpg`,
        datePublished: iso(post.published_at),
        dateModified: iso(post.updated_at || post.published_at),
        author: byTeam ? organization : { "@type": "Person", name: post.author },
        publisher: organization,
        wordCount: (post.article ? articleText(post.article) : post.content || "").split(/\s+/).length,
        ...(post.article?.sources.length ? { citation: post.article.sources.map((s) => s.url) } : {}),
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: `${SITE}/` },
          { "@type": "ListItem", position: 2, name: "Blogs", item: `${SITE}/blogs` },
          { "@type": "ListItem", position: 3, name: post.title, item: url },
        ],
      },
      ...(post.article?.faq.length
        ? [
            {
              "@type": "FAQPage",
              mainEntity: post.article.faq.map((f) => ({
                "@type": "Question",
                name: f.question,
                acceptedAnswer: { "@type": "Answer", text: plainText(f.answer) },
              })),
            },
          ]
        : []),
    ],
  };
}

export const formatBlogDate = (value?: string | null) =>
  value ? new Date(value).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Kolkata" }) : "";

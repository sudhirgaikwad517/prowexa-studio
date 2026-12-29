// Renders an article for the public page, the server HTML and the admin preview, so all three match.
// Only relative imports here: the production server bundles this file too.
import { Fragment } from "react";
import { parseBlocks, type Article, type BlogCta, type Inline } from "../../lib/blog-article";

function Text({ content }: { content: Inline[] }) {
  return (
    <>
      {content.map((part, i) => {
        if (part.type === "bold") return <strong key={i} className="font-semibold text-foreground">{part.text}</strong>;
        if (part.type === "link") {
          const external = !part.href.startsWith("/");
          return (
            <a key={i} href={part.href} className="font-medium text-brand underline underline-offset-2" {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
              {part.text}
            </a>
          );
        }
        return <Fragment key={i}>{part.text}</Fragment>;
      })}
    </>
  );
}

export function Markdown({ children }: { children: string }) {
  return (
    <div className="space-y-4">
      {parseBlocks(children).map((block, i) => {
        if (block.type === "heading") return <h3 key={i} className="pt-2 text-lg font-bold text-foreground"><Text content={block.content} /></h3>;
        if (block.type === "list") {
          const List = block.ordered ? "ol" : "ul";
          return (
            <List key={i} className={`space-y-2 pl-6 ${block.ordered ? "list-decimal" : "list-disc"}`}>
              {block.items.map((item, j) => <li key={j}><Text content={item} /></li>)}
            </List>
          );
        }
        if (block.type === "table") {
          return (
            <div key={i} className="overflow-x-auto rounded-xl border border-border">
              <table className="w-full text-left text-sm">
                <thead className="bg-surface text-foreground">
                  <tr>{block.head.map((c, j) => <th key={j} scope="col" className="px-4 py-3 font-semibold"><Text content={c} /></th>)}</tr>
                </thead>
                <tbody>
                  {block.rows.map((row, j) => (
                    <tr key={j} className="border-t border-border">{row.map((c, k) => <td key={k} className="px-4 py-3 align-top"><Text content={c} /></td>)}</tr>
                  ))}
                </tbody>
              </table>
            </div>
          );
        }
        return <p key={i}><Text content={block.content} /></p>;
      })}
    </div>
  );
}

function CtaBox({ cta, onCtaClick }: { cta: BlogCta; onCtaClick?: () => void }) {
  const external = !cta.href.startsWith("/");
  return (
    <aside className="rounded-2xl border border-border bg-gradient-hero p-6 shadow-card md:p-8">
      <p className="text-xl font-bold text-foreground">{cta.heading}</p>
      <p className="mt-2 text-sm text-muted-foreground">{cta.text}</p>
      <div className="mt-5 flex flex-wrap items-center gap-4">
        <a
          href={cta.href}
          onClick={onCtaClick}
          className="inline-flex items-center justify-center rounded-full bg-gradient-brand px-6 py-3 text-sm font-semibold text-primary-foreground shadow-glow transition hover:opacity-90"
          {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
        >
          {cta.label}
        </a>
        <a href={cta.page} className="text-sm font-semibold text-brand hover:underline">{cta.pageLabel}</a>
      </div>
    </aside>
  );
}

export function ArticleBody({ article, cta, onCtaClick }: { article: Article; cta: BlogCta | null; onCtaClick?: () => void }) {
  return (
    <div className="text-base leading-relaxed text-muted-foreground md:text-lg">
      <div className="rounded-2xl border-l-4 border-brand bg-surface p-5 text-foreground md:p-6">
        <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-brand">Short answer</p>
        <Markdown>{article.directAnswer}</Markdown>
      </div>

      {article.sections.map((s, i) => (
        <Fragment key={i}>
          <section className="mt-10">
            <h2 className="mb-4 text-2xl font-bold tracking-tight text-foreground md:text-3xl">{s.heading}</h2>
            <Markdown>{s.body}</Markdown>
          </section>
          {cta && i === 1 && article.sections.length > 3 && <div className="mt-10"><CtaBox cta={cta} onCtaClick={onCtaClick} /></div>}
        </Fragment>
      ))}

      {article.faq.length > 0 && (
        <section className="mt-12">
          <h2 className="mb-4 text-2xl font-bold tracking-tight text-foreground md:text-3xl">Frequently asked questions</h2>
          <div className="space-y-6">
            {article.faq.map((f, i) => (
              <div key={i}>
                <h3 className="mb-2 text-lg font-bold text-foreground">{f.question}</h3>
                <Markdown>{f.answer}</Markdown>
              </div>
            ))}
          </div>
        </section>
      )}

      {cta && <div className="mt-12"><CtaBox cta={cta} onCtaClick={onCtaClick} /></div>}

      {article.sources.length > 0 && (
        <section className="mt-12 border-t border-border pt-6 text-sm">
          <h2 className="mb-3 text-base font-bold text-foreground">Sources</h2>
          <ul className="list-disc space-y-1.5 pl-5">
            {article.sources.map((s) => (
              <li key={s.url}><Text content={[{ type: "link", text: s.title, href: s.url }]} /></li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

/** Posts written by people before structured articles: plain paragraphs. */
export function LegacyBody({ content }: { content: string }) {
  return (
    <div className="space-y-6 text-base leading-relaxed text-muted-foreground md:text-lg">
      {content.split(/\n{2,}/).map((paragraph, i) => <p key={i}><Text content={[{ type: "text", text: paragraph }]} /></p>)}
    </div>
  );
}

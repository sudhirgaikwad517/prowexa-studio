import { useEffect, useState } from "react";
import { ArrowRight, CheckCircle2, GraduationCap, MessageCircle } from "lucide-react";
import type { LandingPage } from "@/lib/landing-pages";
import { plainText } from "@/lib/blog-article";
import { trackCTAClick } from "@/lib/gtag";
import { getLeadSource, setLeadSource } from "@/lib/lead-source";
import { AcademyEnquireModal } from "./academy-enquire-modal";
import { Markdown } from "./blog/article-body";
import { Footer } from "./footer";
import { SEOHead, defaultOrganizationSchema } from "./seo-head";
import { SiteHeader } from "./site-header";

const SITE = "https://www.prowexa.com";
const WHATSAPP = "917030347209";

function schema(page: LandingPage) {
  const url = SITE + page.path;
  const org = { "@id": `${SITE}/#organization` };
  const main =
    page.kind === "course"
      ? { "@type": "Course", "@id": `${url}#course`, name: page.name, description: page.answer, url, inLanguage: "en-IN", provider: { ...org, "@type": "Organization", name: "Prowexa Technologies", sameAs: SITE } }
      : { "@type": "Service", "@id": `${url}#service`, name: page.name, serviceType: page.eyebrow, description: page.answer, url, provider: org, areaServed: { "@type": "Country", name: "India" } };
  const { "@context": _context, ...organization } = defaultOrganizationSchema;
  return {
    "@context": "https://schema.org",
    "@graph": [
      organization,
      main,
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: `${SITE}/` },
          { "@type": "ListItem", position: 2, name: page.eyebrow, item: url },
        ],
      },
      {
        "@type": "FAQPage",
        mainEntity: page.faq.map((f) => ({ "@type": "Question", name: f.question, acceptedAnswer: { "@type": "Answer", text: plainText(f.answer) } })),
      },
    ],
  };
}

const h2 = "text-3xl font-bold tracking-tight md:text-4xl";

export function ProductLandingPage({ page }: { page: LandingPage }) {
  const [registerOpen, setRegisterOpen] = useState(false);
  const course = page.kind === "course";

  useEffect(() => {
    // Keep the article that brought the visitor here; otherwise credit this page.
    if (!getLeadSource()) setLeadSource(page.path);
    if (course && new URLSearchParams(window.location.search).get("register") === "1") setRegisterOpen(true);
  }, [page.path, course]);

  const buttonClass =
    "inline-flex items-center gap-2 rounded-full bg-gradient-brand px-8 py-3.5 text-sm font-semibold text-primary-foreground shadow-glow transition hover:opacity-90";
  const cta = course ? (
    <button
      type="button"
      onClick={() => {
        trackCTAClick(`${page.path} register`);
        setRegisterOpen(true);
      }}
      className={buttonClass}
    >
      <GraduationCap className="h-4 w-4" /> Register now
    </button>
  ) : (
    <a
      href={`https://wa.me/${WHATSAPP}?text=${encodeURIComponent(`Hi Prowexa, I would like to book a free demo of ${page.name}.`)}`}
      target="_blank"
      rel="noopener noreferrer"
      onClick={() => trackCTAClick(`${page.path} demo`)}
      className={buttonClass}
    >
      <MessageCircle className="h-4 w-4" /> Book a free demo
    </a>
  );

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <SEOHead title={page.seoTitle} description={page.seoDescription} canonicalPath={page.path} structuredData={schema(page)} />
      <SiteHeader />

      <main className="flex-1">
        <section className="relative overflow-hidden py-16 md:py-20">
          <div className="absolute inset-0 bg-gradient-hero" />
          <div className="relative mx-auto max-w-4xl px-6 text-center">
            <span className="text-xs font-semibold uppercase tracking-[0.2em] text-brand">{page.eyebrow}</span>
            <h1 className="mt-4 text-4xl font-bold tracking-tight md:text-5xl">{page.h1}</h1>
            <p className="mx-auto mt-6 max-w-3xl text-lg leading-relaxed text-muted-foreground">{page.answer}</p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
              {cta}
              <a href="tel:+917030347209" className="text-sm font-semibold text-brand hover:underline">
                Call +91 70303 47209
              </a>
            </div>
          </div>
        </section>

        <section className="py-12 md:py-16">
          <div className="mx-auto max-w-7xl px-6">
            <h2 className={h2}>{page.partsTitle}</h2>
            <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {page.parts.map((p) => (
                <div key={p.title} className="rounded-2xl border border-border bg-card p-6 shadow-card">
                  <h3 className="text-lg font-bold">{p.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{p.text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="bg-surface/40 py-12 md:py-16">
          <div className="mx-auto max-w-5xl px-6">
            <h2 className={h2}>{page.compareTitle}</h2>
            <div className="mt-8 overflow-x-auto rounded-2xl border border-border bg-card">
              <table className="w-full min-w-[560px] text-left text-sm">
                <thead className="bg-surface">
                  <tr>
                    {page.compare.head.map((c, i) => (
                      <th key={i} scope="col" className="px-5 py-4 font-semibold">
                        {c || <span className="sr-only">Point</span>}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {page.compare.rows.map(([label, a, b]) => (
                    <tr key={label} className="border-t border-border">
                      <th scope="row" className="px-5 py-4 font-semibold">{label}</th>
                      <td className="px-5 py-4 text-muted-foreground">{a}</td>
                      <td className="px-5 py-4 text-muted-foreground">{b}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        <section className="py-12 md:py-16">
          <div className="mx-auto grid max-w-7xl gap-12 px-6 lg:grid-cols-2">
            <div>
              <h2 className={h2}>{page.stepsTitle}</h2>
              <ol className="mt-8 space-y-6">
                {page.steps.map((s, i) => (
                  <li key={s.title} className="flex gap-4">
                    <span className="flex h-9 w-9 flex-none items-center justify-center rounded-full bg-gradient-brand text-sm font-bold text-primary-foreground">{i + 1}</span>
                    <div>
                      <h3 className="font-bold">{s.title}</h3>
                      <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{s.text}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
            <div>
              <h2 className={h2}>{page.forTitle}</h2>
              <ul className="mt-8 space-y-4">
                {page.forWho.map((w) => (
                  <li key={w} className="flex gap-3 text-muted-foreground">
                    <CheckCircle2 className="mt-0.5 h-5 w-5 flex-none text-brand" /> {w}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        <section className="bg-surface/40 py-12 md:py-16">
          <div className="mx-auto max-w-4xl px-6">
            <h2 className={h2}>Frequently asked questions</h2>
            <div className="mt-8 space-y-6">
              {page.faq.map((f) => (
                <div key={f.question} className="rounded-2xl border border-border bg-card p-6">
                  <h3 className="font-bold">{f.question}</h3>
                  <div className="mt-2 text-sm leading-relaxed text-muted-foreground">
                    <Markdown>{f.answer}</Markdown>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="py-12 md:py-16">
          <div className="mx-auto max-w-3xl px-6 text-center">
            <h2 className={h2}>{page.ctaTitle}</h2>
            <p className="mt-4 text-muted-foreground">{page.ctaText}</p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
              {cta}
              <a href={course ? "/academy" : "/portfolio"} className="inline-flex items-center gap-1 text-sm font-semibold text-brand hover:underline">
                {course ? "See all courses" : "See our other work"} <ArrowRight className="h-4 w-4" />
              </a>
            </div>
          </div>
        </section>
      </main>

      {course && <AcademyEnquireModal isOpen={registerOpen} onClose={() => setRegisterOpen(false)} defaultCourse={page.name} />}
      <Footer />
    </div>
  );
}

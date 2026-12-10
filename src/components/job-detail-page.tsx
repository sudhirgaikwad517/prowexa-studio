import { useEffect, useState } from "react";
import { Link, useParams } from "@tanstack/react-router";
import {
  ArrowLeft,
  ArrowRight,
  Briefcase,
  Building2,
  CalendarDays,
  CheckCircle2,
  Clock,
  GraduationCap,
  IndianRupee,
  MapPin,
} from "lucide-react";
import { fetchOpenJob, fetchOpenJobs, type Job } from "@/lib/hiring";
import { SiteHeader } from "./site-header";
import { Footer } from "./footer";
import { SEOHead } from "./seo-head";
import { ApplyJobModal } from "./apply-job-modal";
import { ShareJobButton } from "./share-job-button";

function postedLabel(iso: string) {
  const days = Math.floor((Date.now() - new Date(iso).getTime()) / 86400000);
  if (days <= 0) return "Posted today";
  if (days === 1) return "Posted yesterday";
  if (days < 30) return `Posted ${days} days ago`;
  return `Posted ${new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}`;
}

export function JobDetailPage() {
  const { slug = "" } = useParams({ strict: false }) as { slug?: string };
  const [job, setJob] = useState<Job | null | undefined>(undefined);
  const [others, setOthers] = useState<Job[]>([]);
  const [applyOpen, setApplyOpen] = useState(false);

  useEffect(() => {
    setJob(undefined);
    fetchOpenJob(slug).then(setJob);
    fetchOpenJobs().then((all) => setOthers((all || []).filter((j) => j.slug !== slug)));
    window.scrollTo(0, 0);
  }, [slug]);

  const facts = job
    ? [
        { icon: MapPin, label: "Location", value: job.location },
        { icon: Clock, label: "Job type", value: job.employment_type },
        { icon: GraduationCap, label: "Experience", value: job.experience ? (/^[0-9][0-9 .+-]*$/.test(job.experience.trim()) ? `${job.experience.trim()} years` : job.experience) : "Any" },
        { icon: IndianRupee, label: "Salary", value: job.salary_range || "As per industry standards" },
        { icon: Building2, label: "Department", value: job.department },
      ]
    : [];

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <SEOHead
        title={job ? `${job.title} | Careers at Prowexa Technologies` : "Job opening | Prowexa Technologies"}
        description={job ? `${job.title} (${job.employment_type}, ${job.location}). ${job.summary}`.slice(0, 160) : undefined}
        canonicalPath={`/careers/${slug}`}
      />
      <SiteHeader />

      <main className="flex-1 pb-28 lg:pb-0">
        {job === undefined ? (
          <div className="mx-auto max-w-6xl space-y-4 px-6 py-16">
            <div className="h-6 w-40 animate-pulse rounded-full bg-surface" />
            <div className="h-12 w-2/3 animate-pulse rounded-2xl bg-surface" />
            <div className="grid gap-3 sm:grid-cols-5">
              {[0, 1, 2, 3, 4].map((i) => (
                <div key={i} className="h-20 animate-pulse rounded-2xl bg-surface" />
              ))}
            </div>
            <div className="h-64 animate-pulse rounded-3xl bg-surface" />
          </div>
        ) : job === null ? (
          <div className="mx-auto max-w-2xl px-6 py-24 text-center">
            <Briefcase className="mx-auto h-10 w-10 text-brand" />
            <h1 className="mt-6 text-3xl font-bold">This opening is no longer available</h1>
            <p className="mt-3 text-muted-foreground">
              The role may have been filled or closed. Take a look at our current openings, or send us an open application.
            </p>
            <Link
              to="/careers"
              className="mt-8 inline-flex items-center gap-2 rounded-full bg-gradient-brand px-7 py-3 text-sm font-semibold text-primary-foreground shadow-glow"
            >
              See all openings <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        ) : (
          <>
            {/* Header: everything important above the fold */}
            <section className="relative overflow-hidden border-b border-border">
              <div className="absolute inset-0 bg-gradient-to-b from-purple-500/10 via-transparent to-transparent" />
              <div className="relative mx-auto max-w-6xl px-6 pb-10 pt-8 md:pt-12">
                <Link to="/careers" className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-brand">
                  <ArrowLeft className="h-4 w-4" /> All openings
                </Link>

                <div className="mt-6 flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-purple-500/10 px-3 py-1 text-xs font-semibold text-brand">{job.department}</span>
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-700">
                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> Actively hiring
                      </span>
                      <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                        <CalendarDays className="h-3.5 w-3.5" /> {postedLabel(job.created_at)}
                      </span>
                    </div>
                    <h1 className="mt-4 text-4xl font-bold tracking-tight md:text-5xl">{job.title}</h1>
                    <p className="mt-2 text-lg text-muted-foreground">Prowexa Technologies Pvt. Ltd. · {job.location}</p>
                  </div>
                  <div className="hidden gap-3 lg:flex">
                    <ShareJobButton job={job} />
                    <button
                      onClick={() => setApplyOpen(true)}
                      className="inline-flex items-center gap-2 rounded-full bg-gradient-brand px-8 py-3.5 text-sm font-semibold text-primary-foreground shadow-glow transition hover:opacity-90"
                    >
                      Apply Now <ArrowRight className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <dl className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
                  {facts.map((f) => (
                    <div key={f.label} className="rounded-2xl border border-border bg-card p-4 shadow-card">
                      <dt className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                        <f.icon className="h-3.5 w-3.5 text-brand" /> {f.label}
                      </dt>
                      <dd className="mt-1 text-sm font-semibold">{f.value}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            </section>

            <section className="mx-auto grid max-w-6xl gap-10 px-6 py-12 lg:grid-cols-[1fr_320px]">
              <div className="space-y-10">
                <div>
                  <h2 className="text-xl font-bold">Overview</h2>
                  <p className="mt-3 text-lg leading-relaxed">{job.summary}</p>
                  {job.description && <p className="mt-4 whitespace-pre-line leading-relaxed text-muted-foreground">{job.description}</p>}
                </div>

                {job.responsibilities.length > 0 && (
                  <div>
                    <h2 className="text-xl font-bold">What you will do</h2>
                    <ul className="mt-4 space-y-3">
                      {job.responsibilities.map((r) => (
                        <li key={r} className="flex gap-3">
                          <CheckCircle2 className="mt-0.5 h-5 w-5 flex-none text-brand" />
                          <span className="leading-relaxed">{r}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {job.requirements.length > 0 && (
                  <div>
                    <h2 className="text-xl font-bold">What we are looking for</h2>
                    <ul className="mt-4 space-y-3">
                      {job.requirements.map((r) => (
                        <li key={r} className="flex gap-3">
                          <CheckCircle2 className="mt-0.5 h-5 w-5 flex-none text-brand" />
                          <span className="leading-relaxed">{r}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                <div className="rounded-3xl border border-border bg-gradient-to-br from-purple-500/10 to-transparent p-6 md:p-8">
                  <h2 className="text-xl font-bold">Interested?</h2>
                  <p className="mt-2 text-muted-foreground">Applying takes about 2 minutes. Keep your resume (PDF or Word) ready.</p>
                  <div className="mt-5 flex flex-wrap gap-3">
                    <button
                      onClick={() => setApplyOpen(true)}
                      className="inline-flex items-center gap-2 rounded-full bg-gradient-brand px-8 py-3.5 text-sm font-semibold text-primary-foreground shadow-glow hover:opacity-90"
                    >
                      Apply for this role <ArrowRight className="h-4 w-4" />
                    </button>
                    <ShareJobButton job={job} />
                  </div>
                </div>
              </div>

              {/* Sidebar */}
              <aside className="space-y-6 lg:sticky lg:top-28 lg:self-start">
                <div className="rounded-3xl border border-border bg-card p-6 shadow-card">
                  <h3 className="font-bold">About Prowexa</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                    Prowexa Technologies is a software development company in Pune building custom software, web and mobile apps, AI
                    solutions and ERP/CRM systems for clients in India and abroad.
                  </p>
                  <Link to="/careers" className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-brand hover:underline">
                    Life at Prowexa <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>

                {others.length > 0 && (
                  <div className="rounded-3xl border border-border bg-card p-6 shadow-card">
                    <h3 className="font-bold">Other openings</h3>
                    <ul className="mt-3 divide-y divide-border">
                      {others.slice(0, 5).map((o) => (
                        <li key={o.id}>
                          <Link to="/careers/$slug" params={{ slug: o.slug }} className="block py-3 hover:text-brand">
                            <div className="text-sm font-semibold">{o.title}</div>
                            <div className="text-xs text-muted-foreground">
                              {o.location} · {o.employment_type}
                            </div>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </aside>
            </section>

            {/* Mobile: apply always within thumb reach */}
            <div className="fixed inset-x-0 bottom-0 z-40 flex gap-3 border-t border-border bg-background/95 p-4 backdrop-blur lg:hidden">
              <ShareJobButton job={job} compact className="inline-flex h-12 w-12 flex-none items-center justify-center rounded-full border border-border" />
              <button
                onClick={() => setApplyOpen(true)}
                className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-full bg-gradient-brand text-sm font-semibold text-primary-foreground shadow-glow"
              >
                Apply Now <ArrowRight className="h-4 w-4" />
              </button>
            </div>

            <ApplyJobModal isOpen={applyOpen} onClose={() => setApplyOpen(false)} jobs={[job, ...others]} defaultJobId={job.id} />
          </>
        )}
      </main>

      <Footer />
    </div>
  );
}

import { useEffect, useState } from "react";
import { 
  Briefcase, 
  MapPin, 
  Clock, 
  ArrowRight, 
  Sparkles, 
  Users, 
  Trophy, 
  Globe,
  Zap,
  CheckCircle2,
  ChevronDown,
  IndianRupee,
  GraduationCap,
} from "lucide-react";
import { fetchOpenJobs, type Job } from "@/lib/hiring";
import { SiteHeader } from "./site-header";
import { Footer } from "./footer";
import { SEOHead } from "./seo-head";
import { ApplyJobModal } from "./apply-job-modal";
import { ShareJobButton } from "./share-job-button";

export function CareersPage() {
  const [isApplyModalOpen, setIsApplyModalOpen] = useState(false);
  const [selectedJobId, setSelectedJobId] = useState<string>("");
  const [jobs, setJobs] = useState<Job[] | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [sharedJobId, setSharedJobId] = useState<string | null>(null);

  useEffect(() => {
    fetchOpenJobs().then((data) => {
      if (data === null) setLoadFailed(true);
      setJobs(data || []);
      // A shared link (/careers?job=<id>) opens straight to that opening.
      const shared = new URLSearchParams(window.location.search).get("job");
      if (shared && data?.some((j) => j.id === shared)) {
        setSharedJobId(shared);
        setExpanded(shared);
        requestAnimationFrame(() =>
          document.getElementById(`job-${shared}`)?.scrollIntoView({ behavior: "smooth", block: "center" }),
        );
      }
    });
  }, []);

  function openApplyModal(jobId = "") {
    setSelectedJobId(jobId);
    setIsApplyModalOpen(true);
  }

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <SEOHead
        title="Careers & Open Tech Roles | Prowexa Technologies Pune"
        description="Join Prowexa Technologies. We are hiring Senior Full Stack Engineers, UI/UX Designers, React/Flutter Developers, and AI Engineers in Pune & Remote."
        canonicalPath="/careers"
      />
      <SiteHeader />
      
      <main className="flex-1">
        {/* Careers Hero */}
        <section className="relative py-16 md:py-20 overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-b from-purple-500/10 via-transparent to-transparent opacity-50" />
          <div className="relative z-10 mx-auto max-w-7xl px-6 text-center">
            <div className="inline-flex items-center gap-2 rounded-full border border-purple-500/20 bg-purple-500/10 px-4 py-1.5 text-xs text-brand backdrop-blur-sm animate-fade-up">
              <Sparkles className="h-3.5 w-3.5" />
              Join the Prowexa Team
            </div>
            <h1 className="mt-8 text-4xl font-bold tracking-tight md:text-5xl animate-fade-up">
              Build the <span className="text-gradient-purple">Future</span> With Us
            </h1>
            <p className="mx-auto mt-6 max-w-2xl text-lg text-muted-foreground leading-relaxed animate-fade-up">
              We're looking for passionate creators, thinkers, and builders to help us transform ideas into 
              world-class digital products. Work on exciting projects with global impact.
            </p>
          </div>
        </section>

        {/* Culture Section */}
        <section className="py-12 md:py-16 bg-surface/30">
          <div className="mx-auto max-w-7xl px-6">
            <div className="grid gap-12 lg:grid-cols-2 items-center">
              <div>
                <h2 className="text-3xl font-bold md:text-4xl">Why Work at Prowexa?</h2>
                <p className="mt-4 text-muted-foreground leading-relaxed">
                  At Prowexa, we foster a culture of innovation, ownership, and continuous learning. 
                  We believe in building products that solve real problems, and we know that starts with an 
                  exceptional team.
                </p>
                <div className="mt-8 space-y-4">
                  {[
                    "Ownership & Autonomy",
                    "Modern Tech Stack (React, Next.js, AI)",
                    "Competitive Compensation",
                    "Flexible Work Environment",
                    "Fast-paced Startup Culture"
                  ].map((item) => (
                    <div key={item} className="flex items-center gap-3">
                      <CheckCircle2 className="h-5 w-5 text-purple-500" />
                      <span className="font-medium">{item}</span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-4">
                  <div className="rounded-3xl border border-border bg-card p-6 shadow-card animate-fade-up">
                    <Users className="h-8 w-8 text-brand mb-4" />
                    <h3 className="font-bold text-lg">Collaborative Team</h3>
                    <p className="text-sm text-muted-foreground mt-2">Work with the brightest minds in engineering and design.</p>
                  </div>
                  <div className="rounded-3xl border border-border bg-card p-6 shadow-card animate-fade-up">
                    <Zap className="h-8 w-8 text-brand mb-4" />
                    <h3 className="font-bold text-lg">Fast Execution</h3>
                    <p className="text-sm text-muted-foreground mt-2">We value speed and shipping quality products quickly.</p>
                  </div>
                </div>
                <div className="space-y-4 mt-8">
                  <div className="rounded-3xl border border-border bg-card p-6 shadow-card animate-fade-up">
                    <Trophy className="h-8 w-8 text-brand mb-4" />
                    <h3 className="font-bold text-lg">Impactful Projects</h3>
                    <p className="text-sm text-muted-foreground mt-2">Build products that scale and make a real difference.</p>
                  </div>
                  <div className="rounded-3xl border border-border bg-card p-6 shadow-card animate-fade-up">
                    <Globe className="h-8 w-8 text-brand mb-4" />
                    <h3 className="font-bold text-lg">Global Reach</h3>
                    <p className="text-sm text-muted-foreground mt-2">Our products are used by businesses and users worldwide.</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Job Listings */}
        <section id="openings" className="py-12 md:py-16">
          <div className="mx-auto max-w-7xl px-6">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8">
              <div>
                <h2 className="text-3xl font-bold md:text-4xl">Open Positions</h2>
                <p className="mt-2 text-muted-foreground">Find your next challenge and join our mission.</p>
              </div>
              <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
                <span className="flex h-2 w-2 rounded-full bg-green-500 animate-pulse" />
                {jobs && jobs.length > 0 ? `${jobs.length} open ${jobs.length === 1 ? "role" : "roles"}` : "Open applications welcome"}
              </div>
            </div>

            {jobs === null ? (
              <div className="grid gap-4">
                {[0, 1, 2].map((i) => (
                  <div key={i} className="h-36 animate-pulse rounded-3xl border border-border bg-surface" />
                ))}
              </div>
            ) : jobs.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-border bg-card p-10 text-center">
                <Briefcase className="mx-auto h-8 w-8 text-brand" />
                <h3 className="mt-4 text-xl font-bold">
                  {loadFailed ? "Openings could not be loaded right now" : "No open positions right now"}
                </h3>
                <p className="mt-2 text-sm text-muted-foreground">
                  We are always happy to meet talented people. Send us an open application below.
                </p>
              </div>
            ) : (
              <div className="grid gap-4">
                {jobs.map((job) => {
                  const isOpen = expanded === job.id;
                  const hasDetails = Boolean(job.description || job.responsibilities.length || job.requirements.length);
                  return (
                    <article
                      key={job.id}
                      id={`job-${job.id}`}
                      className={`group relative scroll-mt-28 overflow-hidden rounded-3xl border bg-card p-6 md:p-8 shadow-card hover:border-purple-500/50 transition-all duration-300 ${
                        sharedJobId === job.id ? "border-brand ring-2 ring-brand/30" : "border-border"
                      }`}
                    >
                      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                        <div className="flex-1">
                          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 mb-3">
                            <span className="rounded-full bg-purple-500/10 px-3 py-1 text-xs font-semibold text-brand">
                              {job.department}
                            </span>
                            <span className="flex items-center gap-1.5 text-xs text-muted-foreground font-medium">
                              <MapPin className="h-3 w-3" />
                              {job.location}
                            </span>
                            <span className="flex items-center gap-1.5 text-xs text-muted-foreground font-medium">
                              <Clock className="h-3 w-3" />
                              {job.employment_type}
                            </span>
                            {job.experience && (
                              <span className="flex items-center gap-1.5 text-xs text-muted-foreground font-medium">
                                <GraduationCap className="h-3 w-3" />
                                {job.experience}
                              </span>
                            )}
                            {job.salary_range && (
                              <span className="flex items-center gap-1.5 text-xs text-muted-foreground font-medium">
                                <IndianRupee className="h-3 w-3" />
                                {job.salary_range}
                              </span>
                            )}
                          </div>
                          <h3 className="text-2xl font-bold group-hover:text-brand transition-colors">{job.title}</h3>
                          <p className="mt-3 text-muted-foreground leading-relaxed max-w-2xl">{job.summary}</p>
                        </div>
                        <div className="flex flex-wrap gap-3 md:flex-col md:items-stretch">
                          <button
                            onClick={() => openApplyModal(job.id)}
                            className="inline-flex items-center justify-center gap-2 rounded-full bg-gradient-brand px-8 py-3.5 text-sm font-semibold text-primary-foreground shadow-glow hover:opacity-90 transition-all duration-300 whitespace-nowrap"
                          >
                            Apply Now <ArrowRight className="h-4 w-4" />
                          </button>
                          <ShareJobButton job={job} />
                          {hasDetails && (
                            <button
                              onClick={() => setExpanded(isOpen ? null : job.id)}
                              aria-expanded={isOpen}
                              className="inline-flex items-center justify-center gap-1.5 rounded-full border border-border px-6 py-3 text-sm font-semibold hover:border-brand transition"
                            >
                              {isOpen ? "Hide details" : "View details"}
                              <ChevronDown className={`h-4 w-4 transition-transform ${isOpen ? "rotate-180" : ""}`} />
                            </button>
                          )}
                        </div>
                      </div>

                      {isOpen && (
                        <div className="mt-6 grid gap-8 border-t border-border pt-6 md:grid-cols-2">
                          {job.description && (
                            <div className="md:col-span-2">
                              <h4 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">About the role</h4>
                              <p className="mt-2 whitespace-pre-line text-sm leading-relaxed">{job.description}</p>
                            </div>
                          )}
                          {job.responsibilities.length > 0 && (
                            <div>
                              <h4 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">What you will do</h4>
                              <ul className="mt-3 space-y-2 text-sm">
                                {job.responsibilities.map((r) => (
                                  <li key={r} className="flex gap-2">
                                    <CheckCircle2 className="mt-0.5 h-4 w-4 flex-none text-brand" />
                                    {r}
                                  </li>
                                ))}
                              </ul>
                            </div>
                          )}
                          {job.requirements.length > 0 && (
                            <div>
                              <h4 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">What we are looking for</h4>
                              <ul className="mt-3 space-y-2 text-sm">
                                {job.requirements.map((r) => (
                                  <li key={r} className="flex gap-2">
                                    <CheckCircle2 className="mt-0.5 h-4 w-4 flex-none text-brand" />
                                    {r}
                                  </li>
                                ))}
                              </ul>
                            </div>
                          )}
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            )}

            <div className="mt-12 text-center rounded-2xl bg-gradient-to-br from-purple-500/10 to-transparent border border-purple-500/10 p-8 shadow-glow">
              <h3 className="text-2xl font-bold">Don't see a perfect fit?</h3>
              <p className="mt-4 text-muted-foreground">
                We're always looking for talented individuals. Submit an open application and tell us 
                how you can make an impact at Prowexa.
              </p>
              <button 
                onClick={() => openApplyModal("")}
                className="mt-8 inline-flex items-center gap-2 rounded-full bg-gradient-brand px-8 py-3.5 text-sm font-semibold text-primary-foreground shadow-glow hover:opacity-90 transition"
              >
                Send Open Application <Briefcase className="h-4 w-4 ml-1" />
              </button>
            </div>
          </div>
        </section>
      </main>

      <ApplyJobModal
        isOpen={isApplyModalOpen}
        onClose={() => setIsApplyModalOpen(false)}
        jobs={jobs || []}
        defaultJobId={selectedJobId}
      />

      <Footer />
    </div>
  );
}

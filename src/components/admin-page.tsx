import { useState, useEffect, type FormEvent } from "react";
import { SiteHeader } from "./site-header";
import { Footer } from "./footer";
import { SEOHead } from "./seo-head";
import { toast } from "sonner";
import { triggerEmailNotification } from "@/lib/email-service";
import { requestAdminOTP, verifyAdminOTP, getAdminSession, logoutAdmin } from "@/lib/admin-auth";
import { fetchAllLeadsAdmin, type LeadRecord } from "@/lib/leads";
import { fetchApplicationsAdmin, fetchJobsAdmin, type Application, type Job } from "@/lib/hiring";
import { LeadsPanel } from "./admin/leads-panel";
import { ApplicationsPanel } from "./admin/applications-panel";
import { JobsPanel } from "./admin/jobs-panel";
import { EmailSettingsPanel } from "./admin/email-settings-panel";
import { BlogAgentPanel } from "./admin/blog-agent-panel";
import {
  fetchAllCaseStudiesAdmin,
  saveCaseStudy,
  deleteCaseStudy,
  type CaseStudyData,
} from "@/lib/case-studies";
import {
  fetchAllTestimonialsAdmin,
  updateTestimonialStatus,
  deleteTestimonial,
  type TestimonialData,
} from "@/lib/testimonials";
import {
  fetchAllBlogsAdmin,
  updateBlogStatus,
  deleteBlog,
  type BlogData,
} from "@/lib/blogs";
import {
  ShieldCheck,
  Lock,
  Layers,
  Star,
  FileText,
  Inbox,
  Briefcase,
  Plus,
  Trash2,
  Check,
  Eye,
  CheckCircle2,
  Clock,
  Building2,
  Sparkles,
  RefreshCw,
  LogOut,
  ChevronRight,
  ExternalLink,
  Phone,
  Mail,
  User,
  X,
  Settings,
  Send,
  Sliders,
  KeyRound,
  ArrowRight,
  Megaphone,
} from "lucide-react";

export function AdminPage() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [adminEmailInput, setAdminEmailInput] = useState("");
  const [otpInput, setOtpInput] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [sendingOtp, setSendingOtp] = useState(false);
  const [activeTab, setActiveTab] = useState<"leads" | "applications" | "openings" | "casestudies" | "testimonials" | "blogs" | "blog_agent" | "email_settings">(() =>
    // Links in blog agent emails open this tab directly.
    typeof window !== "undefined" && new URLSearchParams(window.location.search).get("tab") === "blog_agent" ? "blog_agent" : "applications",
  );

  // Data states
  const [leads, setLeads] = useState<LeadRecord[]>([]);
  const [caseStudies, setCaseStudies] = useState<CaseStudyData[]>([]);
  const [testimonials, setTestimonials] = useState<TestimonialData[]>([]);
  const [blogs, setBlogs] = useState<BlogData[]>([]);
  const [loading, setLoading] = useState(false);

  // Email Settings State
  const [applications, setApplications] = useState<Application[]>([]);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [focusJobId, setFocusJobId] = useState("");

  // Case Study Upload Form State
  const [showCaseStudyForm, setShowCaseStudyForm] = useState(false);
  const [editingCaseStudy, setEditingCaseStudy] = useState<CaseStudyData | null>(null);
  const [csForm, setCsForm] = useState({
    title: "",
    client: "",
    industry: "",
    summary: "",
    challenge: "",
    solution: "",
    resultsStr: "",
    techStackStr: "",
    metricKey1: "",
    metricVal1: "",
    metricKey2: "",
    metricVal2: "",
    metricKey3: "",
    metricVal3: "",
    cover_image: "",
    is_published: true,
  });

  useEffect(() => {
    getAdminSession().then((session) => {
      if (session.authenticated) {
        setIsAuthenticated(true);
        loadAdminData();
      }
    });
  }, []);

  async function loadAdminData() {
    setLoading(true);
    try {
      const [leadsData, appData, jobData, csData, tData, bData] = await Promise.all([
        fetchAllLeadsAdmin(),
        fetchApplicationsAdmin(),
        fetchJobsAdmin(),
        fetchAllCaseStudiesAdmin(),
        fetchAllTestimonialsAdmin(),
        fetchAllBlogsAdmin(),
      ]);
      setLeads(leadsData);
      setApplications(appData);
      setJobs(jobData);
      setCaseStudies(csData);
      setTestimonials(tData);
      setBlogs(bData);
    } finally {
      setLoading(false);
    }
  }

  async function handleRequestOTP(e?: FormEvent) {
    if (e) e.preventDefault();
    setSendingOtp(true);
    try {
      const res = await requestAdminOTP(adminEmailInput);
      if (res.success) {
        setOtpSent(true);
        toast.success(res.message);
      } else {
        toast.error(res.message);
      }
    } finally {
      setSendingOtp(false);
    }
  }

  async function handleVerifyOTP(e: FormEvent) {
    e.preventDefault();
    const res = await verifyAdminOTP(adminEmailInput, otpInput);
    if (res.success) {
      setIsAuthenticated(true);
      toast.success(res.message);
      loadAdminData();
    } else {
      toast.error(res.message);
    }
  }

  async function handleLogout() {
    await logoutAdmin();
    setIsAuthenticated(false);
    toast.info("Logged out of Admin Portal");
  }

  // Testimonial status actions
  async function handleTestimonialApprove(id: string, currentStatus: boolean) {
    const newStatus = !currentStatus;
    const result = await updateTestimonialStatus(id, newStatus);
    if (!result.success) {
      toast.error(result.error || "Action failed. Please try again.");
      return;
    }
    setTestimonials(testimonials.map((t) => (t.id === id ? { ...t, is_published: newStatus } : t)));
    toast.success(newStatus ? "Testimonial Approved & Published!" : "Testimonial unpublished");
    if (newStatus) {
      const target = testimonials.find((t) => t.id === id);
      if (target) {
        triggerEmailNotification({
          type: "testimonial_approved",
          recipientEmail: "connect@prowexa.com",
          recipientName: target.name,
        });
      }
    }
  }

  async function handleTestimonialDelete(id: string) {
    const result = await deleteTestimonial(id);
    if (!result.success) {
      toast.error(result.error || "Action failed. Please try again.");
      return;
    }
    setTestimonials(testimonials.filter((t) => t.id !== id));
    toast.success("Testimonial deleted");
  }

  // Blog status actions
  async function handleBlogApprove(id: string, currentStatus: boolean) {
    const newStatus = !currentStatus;
    const result = await updateBlogStatus(id, newStatus);
    if (!result.success) {
      toast.error(result.error || "Action failed. Please try again.");
      return;
    }
    setBlogs(blogs.map((b) => (b.id === id ? { ...b, is_published: newStatus } : b)));
    toast.success(newStatus ? "Blog Approved & Published!" : "Blog unpublished");
    if (newStatus) {
      const target = blogs.find((b) => b.id === id);
      if (target) {
        triggerEmailNotification({
          type: "blog_approved",
          recipientEmail: "connect@prowexa.com",
          recipientName: target.author,
          details: { title: target.title, slug: target.slug },
        });
      }
    }
  }

  async function handleBlogDelete(id: string) {
    const result = await deleteBlog(id);
    if (!result.success) {
      toast.error(result.error || "Action failed. Please try again.");
      return;
    }
    setBlogs(blogs.filter((b) => b.id !== id));
    toast.success("Blog deleted");
  }

  // Case Study Actions
  function openNewCaseStudy() {
    setEditingCaseStudy(null);
    setCsForm({
      title: "",
      client: "",
      industry: "",
      summary: "",
      challenge: "",
      solution: "",
      resultsStr: "",
      techStackStr: "",
      metricKey1: "",
      metricVal1: "",
      metricKey2: "",
      metricVal2: "",
      metricKey3: "",
      metricVal3: "",
      cover_image: "/assets/hero-bg.webp",
      is_published: false,
    });
    setShowCaseStudyForm(true);
  }

  function openEditCaseStudy(cs: CaseStudyData) {
    const metricEntries = Object.entries(cs.metrics || {});
    setEditingCaseStudy(cs);
    setCsForm({
      title: cs.title,
      client: cs.client,
      industry: cs.industry,
      summary: cs.summary,
      challenge: cs.challenge,
      solution: cs.solution,
      resultsStr: (cs.results || []).join("\n"),
      techStackStr: (cs.tech_stack || []).join(", "),
      metricKey1: metricEntries[0]?.[0] || "",
      metricVal1: String(metricEntries[0]?.[1] ?? ""),
      metricKey2: metricEntries[1]?.[0] || "",
      metricVal2: String(metricEntries[1]?.[1] ?? ""),
      metricKey3: metricEntries[2]?.[0] || "",
      metricVal3: String(metricEntries[2]?.[1] ?? ""),
      cover_image: cs.cover_image || "",
      is_published: cs.is_published !== false,
    });
    setShowCaseStudyForm(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function toggleCaseStudyPublished(cs: CaseStudyData) {
    const result = await saveCaseStudy({ ...cs, is_published: !cs.is_published });
    if (!result.success) {
      toast.error(result.error || "Action failed. Please try again.");
      return;
    }
    toast.success(cs.is_published ? "Case study moved to drafts" : "Case study is live on the website");
    loadAdminData();
  }

  async function handleCaseStudySave(e: FormEvent) {
    e.preventDefault();
    const results = csForm.resultsStr
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean);
    const tech_stack = csForm.techStackStr
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    const metrics: Record<string, string> = {};
    if (csForm.metricKey1 && csForm.metricVal1) metrics[csForm.metricKey1] = csForm.metricVal1;
    if (csForm.metricKey2 && csForm.metricVal2) metrics[csForm.metricKey2] = csForm.metricVal2;
    if (csForm.metricKey3 && csForm.metricVal3) metrics[csForm.metricKey3] = csForm.metricVal3;

    const payload: CaseStudyData = {
      id: editingCaseStudy?.id,
      title: csForm.title,
      slug: editingCaseStudy?.slug || csForm.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, ""),
      client: csForm.client,
      industry: csForm.industry,
      summary: csForm.summary,
      challenge: csForm.challenge,
      solution: csForm.solution,
      results,
      tech_stack,
      metrics,
      cover_image: csForm.cover_image || undefined,
      is_published: csForm.is_published,
    };

    const result = await saveCaseStudy(payload);

    if (!result.success) {

      toast.error(result.error || "Action failed. Please try again.");

      return;

    }
    toast.success(csForm.is_published ? "Case study saved and live on the website" : "Case study saved as draft");
    setShowCaseStudyForm(false);
    loadAdminData();
  }

  async function handleCaseStudyDelete(id: string) {
    const result = await deleteCaseStudy(id);
    if (!result.success) {
      toast.error(result.error || "Action failed. Please try again.");
      return;
    }
    setCaseStudies(caseStudies.filter((cs) => cs.id !== id));
    toast.success("Case Study removed");
  }

  const contactLeads = leads;
  const jobApplications = applications;
  const openJobs = jobs.filter((j) => j.is_open);

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <SEOHead
        title="Admin Management Portal | Prowexa Technologies"
        description="Prowexa Technologies Admin Portal for managing leads, job applications, case studies, testimonials, and blog approvals."
        canonicalPath="/admin"
      />
      <SiteHeader />

      <main className="flex-1 py-12">
        {!isAuthenticated ? (
          /* Email OTP Authentication Screen */
          <div className="mx-auto max-w-md px-6 py-12 animate-fade-up">
            <div className="overflow-hidden rounded-3xl border border-border bg-card p-8 shadow-glow text-center">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-brand text-primary-foreground shadow-glow">
                <ShieldCheck className="h-8 w-8" />
              </div>
              <h1 className="mt-6 text-2xl font-bold">Executive Admin Login</h1>
              <p className="mt-2 text-xs text-muted-foreground">
                Secure Email OTP Authentication for Prowexa Management Portal.
              </p>

              {!otpSent ? (
                /* Step 1: Request OTP Form */
                <form onSubmit={handleRequestOTP} className="mt-6 space-y-4 text-left">
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1">
                      Authorized Admin Email *
                    </label>
                    <input
                      type="email"
                      required
                      placeholder="e.g. connect@prowexa.com"
                      value={adminEmailInput}
                      onChange={(e) => setAdminEmailInput(e.target.value)}
                      className="w-full rounded-xl border border-border bg-surface px-4 py-3 text-sm outline-none focus:border-brand transition"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={sendingOtp}
                    className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-brand px-6 py-3 text-sm font-semibold text-primary-foreground shadow-glow hover:opacity-90 transition disabled:opacity-50"
                  >
                    {sendingOtp ? (
                      <>
                        <RefreshCw className="h-4 w-4 animate-spin" /> Sending Security Code...
                      </>
                    ) : (
                      <>
                        <Send className="h-4 w-4" /> Send Verification OTP
                      </>
                    )}
                  </button>
                </form>
              ) : (
                /* Step 2: Verify OTP Form */
                <form onSubmit={handleVerifyOTP} className="mt-6 space-y-4 text-left">
                  <div className="rounded-xl bg-purple-500/10 border border-purple-500/20 p-3 text-center text-xs text-brand">
                    Security OTP sent to <strong>{adminEmailInput}</strong>.<br />Check your email inbox.
                  </div>

                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1">
                      6-Digit Verification Code *
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={6}
                      placeholder="Enter 6-digit OTP"
                      value={otpInput}
                      onChange={(e) => setOtpInput(e.target.value)}
                      className="w-full rounded-xl border border-border bg-surface px-4 py-3 text-lg font-mono font-bold tracking-widest text-center outline-none focus:border-brand transition"
                    />
                  </div>

                  <button
                    type="submit"
                    className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-brand px-6 py-3 text-sm font-semibold text-primary-foreground shadow-glow hover:opacity-90 transition"
                  >
                    <KeyRound className="h-4 w-4" /> Verify & Unlock Dashboard
                  </button>

                  <div className="flex items-center justify-between text-xs pt-2">
                    <button
                      type="button"
                      onClick={() => {
                        setOtpSent(false);
                        setOtpInput("");
                      }}
                      className="text-muted-foreground hover:text-foreground underline flex items-center gap-1"
                    >
                      ← Change Admin Email
                    </button>
                    <button
                      type="button"
                      disabled={sendingOtp}
                      onClick={() => handleRequestOTP()}
                      className="text-brand font-semibold hover:underline disabled:opacity-50 flex items-center gap-1"
                    >
                      {sendingOtp ? "Sending OTP..." : "Resend OTP Code"}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        ) : (
          /* Admin Dashboard Interface */
          <div className="mx-auto max-w-7xl px-6">
            {/* Header & Quick Stats */}
            <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between border-b border-border pb-8">
              <div>
                <div className="flex items-center gap-2">
                  <span className="rounded-full bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-600 border border-emerald-500/20">
                    Admin Authenticated
                  </span>
                  <span className="text-xs text-muted-foreground">Prowexa Control System</span>
                </div>
                <h1 className="mt-2 text-3xl font-bold tracking-tight">Executive Management Portal</h1>
              </div>

              <div className="flex items-center gap-3">
                <button
                  onClick={loadAdminData}
                  disabled={loading}
                  className="inline-flex items-center gap-2 rounded-xl border border-border bg-card px-4 py-2 text-xs font-semibold hover:border-brand transition disabled:opacity-50"
                >
                  <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
                  Refresh
                </button>
                <button
                  onClick={handleLogout}
                  className="inline-flex items-center gap-2 rounded-xl border border-border bg-card px-4 py-2 text-xs font-semibold text-rose-400 hover:border-rose-500/50 transition"
                >
                  <LogOut className="h-4 w-4" />
                  Logout
                </button>
              </div>
            </div>

            {/* Quick Metrics Bar */}
            <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
              <div className="rounded-2xl border border-border bg-card p-5 shadow-card">
                <div className="flex items-center justify-between text-muted-foreground">
                  <span className="text-xs uppercase tracking-wider font-semibold">Contact Leads</span>
                  <Inbox className="h-5 w-5 text-brand" />
                </div>
                <div className="mt-2 text-3xl font-bold">{contactLeads.length}</div>
                <p className="mt-1 text-xs text-emerald-600">
                  {contactLeads.filter((l) => l.status === "new").length} New Leads
                </p>
              </div>

              <div className="rounded-2xl border border-border bg-card p-5 shadow-card">
                <div className="flex items-center justify-between text-muted-foreground">
                  <span className="text-xs uppercase tracking-wider font-semibold">Job Applicants</span>
                  <Briefcase className="h-5 w-5 text-brand" />
                </div>
                <div className="mt-2 text-3xl font-bold">{jobApplications.length}</div>
                <p className="mt-1 text-xs text-brand">
                  {jobApplications.filter((l) => l.status === "new").length} New Candidates
                </p>
              </div>

              <div className="rounded-2xl border border-border bg-card p-5 shadow-card">
                <div className="flex items-center justify-between text-muted-foreground">
                  <span className="text-xs uppercase tracking-wider font-semibold">Case Studies</span>
                  <Layers className="h-5 w-5 text-brand" />
                </div>
                <div className="mt-2 text-3xl font-bold">{caseStudies.length}</div>
                <p className="mt-1 text-xs text-muted-foreground">Active Case Portfolio</p>
              </div>

              <div className="rounded-2xl border border-border bg-card p-5 shadow-card">
                <div className="flex items-center justify-between text-muted-foreground">
                  <span className="text-xs uppercase tracking-wider font-semibold">Testimonials</span>
                  <Star className="h-5 w-5 text-amber-500 fill-amber-400" />
                </div>
                <div className="mt-2 text-3xl font-bold">{testimonials.length}</div>
                <p className="mt-1 text-xs text-amber-500">
                  {testimonials.filter((t) => !t.is_published).length} Pending Approval
                </p>
              </div>

              <div className="rounded-2xl border border-border bg-card p-5 shadow-card">
                <div className="flex items-center justify-between text-muted-foreground">
                  <span className="text-xs uppercase tracking-wider font-semibold">Blog Posts</span>
                  <FileText className="h-5 w-5 text-brand" />
                </div>
                <div className="mt-2 text-3xl font-bold">{blogs.length}</div>
                <p className="mt-1 text-xs text-amber-500">
                  {blogs.filter((b) => !b.is_published).length} Pending Review
                </p>
              </div>
            </div>

            {/* Navigation Tabs */}
            <div className="mt-10 flex border-b border-border overflow-x-auto">
              {[
                { id: "leads", label: `Leads & Inquiries (${contactLeads.length})`, icon: Inbox },
                { id: "applications", label: `Job Applications (${jobApplications.length})`, icon: Briefcase },
                { id: "openings", label: `Openings (${openJobs.length} live)`, icon: Megaphone },
                { id: "casestudies", label: `Case Studies (${caseStudies.length})`, icon: Layers },
                { id: "testimonials", label: `Testimonials (${testimonials.length})`, icon: Star },
                { id: "blogs", label: `Blogs (${blogs.length})`, icon: FileText },
                { id: "blog_agent", label: "Blog Agent", icon: Sparkles },
                { id: "email_settings", label: `Email Settings`, icon: Settings },
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => {
                    setFocusJobId("");
                    setActiveTab(tab.id as any);
                  }}
                  className={`flex items-center gap-2 px-6 py-4 text-sm font-semibold border-b-2 transition whitespace-nowrap ${
                    activeTab === tab.id
                      ? "border-brand text-brand bg-surface/50"
                      : "border-transparent text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <tab.icon className="h-4 w-4" />
                  {tab.label}
                </button>
              ))}
            </div>

            {activeTab === "leads" && <LeadsPanel leads={leads} onChange={loadAdminData} />}

            {activeTab === "applications" && (
              <ApplicationsPanel key={focusJobId} applications={applications} jobs={jobs} onChange={loadAdminData} initialJobId={focusJobId || undefined} />
            )}

            {activeTab === "openings" && (
              <JobsPanel
                jobs={jobs}
                onChange={loadAdminData}
                onViewApplications={(jobId) => {
                  setFocusJobId(jobId);
                  setActiveTab("applications");
                }}
              />
            )}

            {/* TAB CONTENT 3: CASE STUDIES MANAGER */}
            {activeTab === "casestudies" && (
              <div className="mt-8 space-y-6 animate-fade-in">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-xl font-bold">Case Studies Manager</h2>
                    <p className="text-xs text-muted-foreground">Upload and manage technical portfolio case studies</p>
                  </div>
                  <button
                    onClick={openNewCaseStudy}
                    className="inline-flex items-center gap-2 rounded-xl bg-gradient-brand px-5 py-2.5 text-sm font-semibold text-primary-foreground shadow-glow hover:opacity-90 transition"
                  >
                    <Plus className="h-4 w-4" />
                    Upload Case Study
                  </button>
                </div>

                {/* Case Study Creation / Edit Form Modal */}
                {showCaseStudyForm && (
                  <div className="rounded-3xl border border-border bg-card p-6 md:p-8 shadow-glow animate-fade-up">
                    <div className="flex items-center justify-between border-b border-border pb-4">
                      <h3 className="text-lg font-bold">{editingCaseStudy ? "Edit Case Study" : "New Case Study"}</h3>
                      <button onClick={() => setShowCaseStudyForm(false)} className="text-muted-foreground hover:text-foreground">
                        <X className="h-5 w-5" />
                      </button>
                    </div>

                    <form onSubmit={handleCaseStudySave} className="mt-6 space-y-4">
                      <div className="grid gap-4 sm:grid-cols-2">
                        <div>
                          <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1">
                            Case Study Title *
                          </label>
                          <input
                            type="text"
                            required
                            placeholder="FinTech Microservices Platform"
                            value={csForm.title}
                            onChange={(e) => setCsForm({ ...csForm, title: e.target.value })}
                            className="w-full rounded-xl border border-border bg-surface px-4 py-2.5 text-sm outline-none focus:border-brand transition"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1">
                            Client Name *
                          </label>
                          <input
                            type="text"
                            required
                            placeholder="CapitalVibe Inc."
                            value={csForm.client}
                            onChange={(e) => setCsForm({ ...csForm, client: e.target.value })}
                            className="w-full rounded-xl border border-border bg-surface px-4 py-2.5 text-sm outline-none focus:border-brand transition"
                          />
                        </div>
                      </div>

                      <div className="grid gap-4 sm:grid-cols-2">
                        <div>
                          <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1">
                            Industry / Sector *
                          </label>
                          <input
                            type="text"
                            required
                            placeholder="Financial Services / AI"
                            value={csForm.industry}
                            onChange={(e) => setCsForm({ ...csForm, industry: e.target.value })}
                            className="w-full rounded-xl border border-border bg-surface px-4 py-2.5 text-sm outline-none focus:border-brand transition"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1">
                            Cover Image Path / URL
                          </label>
                          <input
                            type="text"
                            placeholder="/assets/hero-bg.webp"
                            value={csForm.cover_image}
                            onChange={(e) => setCsForm({ ...csForm, cover_image: e.target.value })}
                            className="w-full rounded-xl border border-border bg-surface px-4 py-2.5 text-sm outline-none focus:border-brand transition"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1">
                          Executive Summary *
                        </label>
                        <textarea
                          rows={2}
                          required
                          placeholder="Brief 2-line overview of the client project and outcome..."
                          value={csForm.summary}
                          onChange={(e) => setCsForm({ ...csForm, summary: e.target.value })}
                          className="w-full rounded-xl border border-border bg-surface px-4 py-2.5 text-sm outline-none focus:border-brand transition resize-none"
                        />
                      </div>

                      <div className="grid gap-4 sm:grid-cols-2">
                        <div>
                          <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1">
                            The Challenge *
                          </label>
                          <textarea
                            rows={3}
                            required
                            placeholder="Describe legacy bottlenecks, scaling pain points..."
                            value={csForm.challenge}
                            onChange={(e) => setCsForm({ ...csForm, challenge: e.target.value })}
                            className="w-full rounded-xl border border-border bg-surface px-4 py-2.5 text-sm outline-none focus:border-brand transition resize-none"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1">
                            The Solution *
                          </label>
                          <textarea
                            rows={3}
                            required
                            placeholder="Describe Prowexa's engineering solution & architecture..."
                            value={csForm.solution}
                            onChange={(e) => setCsForm({ ...csForm, solution: e.target.value })}
                            className="w-full rounded-xl border border-border bg-surface px-4 py-2.5 text-sm outline-none focus:border-brand transition resize-none"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1">
                          Key Results (One outcome per line) *
                        </label>
                        <textarea
                          rows={3}
                          required
                          placeholder="Only real, verifiable outcomes. One per line."
                          value={csForm.resultsStr}
                          onChange={(e) => setCsForm({ ...csForm, resultsStr: e.target.value })}
                          className="w-full rounded-xl border border-border bg-surface px-4 py-2.5 text-sm outline-none focus:border-brand transition resize-none"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1">
                          Tech Stack (Comma-separated)
                        </label>
                        <input
                          type="text"
                          placeholder="Node.js, React, PostgreSQL, Docker, Kubernetes"
                          value={csForm.techStackStr}
                          onChange={(e) => setCsForm({ ...csForm, techStackStr: e.target.value })}
                          className="w-full rounded-xl border border-border bg-surface px-4 py-2.5 text-sm outline-none focus:border-brand transition"
                        />
                      </div>

                      <label className="flex items-center gap-2 text-sm">
                        <input
                          type="checkbox"
                          checked={csForm.is_published}
                          onChange={(e) => setCsForm({ ...csForm, is_published: e.target.checked })}
                          className="h-4 w-4"
                        />
                        Publish on the website (leave unticked to keep as a draft)
                      </label>

                      <div className="flex justify-end gap-3 pt-4 border-t border-border">
                        <button
                          type="button"
                          onClick={() => setShowCaseStudyForm(false)}
                          className="rounded-xl border border-border px-5 py-2.5 text-sm font-semibold text-muted-foreground hover:text-foreground transition"
                        >
                          Cancel
                        </button>
                        <button
                          type="submit"
                          className="rounded-xl bg-gradient-brand px-6 py-2.5 text-sm font-semibold text-primary-foreground shadow-glow hover:opacity-90 transition"
                        >
                          {csForm.is_published ? "Save & Publish" : "Save Draft"}
                        </button>
                      </div>
                    </form>
                  </div>
                )}

                {/* Case Studies Table */}
                <div className="overflow-x-auto rounded-2xl border border-border bg-card shadow-card">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-surface/80 text-xs uppercase tracking-wider text-muted-foreground border-b border-border">
                      <tr>
                        <th className="px-6 py-4">Title / Client</th>
                        <th className="px-6 py-4">Industry</th>
                        <th className="px-6 py-4">Tech Stack</th>
                        <th className="px-6 py-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {caseStudies.map((cs) => (
                        <tr key={cs.id} className="hover:bg-surface/30 transition">
                          <td className="px-6 py-4">
                            <div className="flex items-center gap-2 font-semibold text-foreground">
                              {cs.title}
                              <span
                                className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                                  cs.is_published ? "bg-emerald-500/10 text-emerald-600" : "bg-amber-500/10 text-amber-600"
                                }`}
                              >
                                {cs.is_published ? "Live" : "Draft"}
                              </span>
                            </div>
                            <div className="text-xs text-brand">{cs.client}</div>
                          </td>
                          <td className="px-6 py-4 text-xs text-muted-foreground">{cs.industry}</td>
                          <td className="px-6 py-4">
                            <div className="flex flex-wrap gap-1">
                              {cs.tech_stack?.slice(0, 4).map((tech) => (
                                <span key={tech} className="rounded-md bg-surface px-2 py-0.5 text-[10px] font-semibold">
                                  {tech}
                                </span>
                              ))}
                            </div>
                          </td>
                          <td className="px-6 py-4 text-right whitespace-nowrap">
                            <button
                              onClick={() => toggleCaseStudyPublished(cs)}
                              className={`mr-2 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                                cs.is_published
                                  ? "border border-border text-muted-foreground hover:text-foreground"
                                  : "bg-gradient-brand text-primary-foreground"
                              }`}
                            >
                              {cs.is_published ? "Unpublish" : "Publish"}
                            </button>
                            <button
                              onClick={() => openEditCaseStudy(cs)}
                              className="mr-1 rounded-lg border border-border px-3 py-1.5 text-xs font-semibold hover:border-brand transition"
                            >
                              Edit
                            </button>
                            <button
                              onClick={() => handleCaseStudyDelete(cs.id!)}
                              className="p-1.5 text-muted-foreground hover:text-rose-400 transition"
                              title="Delete Case Study"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* TAB CONTENT 4: TESTIMONIALS MANAGER */}
            {activeTab === "testimonials" && (
              <div className="mt-8 space-y-4 animate-fade-in">
                <div className="flex items-center justify-between">
                  <h2 className="text-xl font-bold">Testimonials Approvals</h2>
                  <span className="text-xs text-muted-foreground">Approve submitted client & academy reviews</span>
                </div>

                <div className="grid gap-4 md:grid-cols-2">
                  {testimonials.map((t) => (
                    <div key={t.id} className="rounded-2xl border border-border bg-card p-5 shadow-card flex flex-col justify-between">
                      <div>
                        <div className="flex items-center justify-between">
                          <span
                            className={`rounded-full px-3 py-1 text-xs font-semibold ${
                              t.type === "client"
                                ? "bg-brand/10 text-brand border border-brand/20"
                                : "bg-purple-500/10 text-brand border border-purple-500/20"
                            }`}
                          >
                            {t.type === "client" ? "Client Review" : "Academy Student"}
                          </span>
                          <span
                            className={`text-xs font-semibold px-2.5 py-0.5 rounded-full ${
                              t.is_published ? "bg-emerald-500/10 text-emerald-600" : "bg-amber-500/10 text-amber-500"
                            }`}
                          >
                            {t.is_published ? "Published Live" : "Pending Approval"}
                          </span>
                        </div>
                        <p className="mt-4 text-sm italic text-foreground">"{t.quote}"</p>
                        <div className="mt-4 border-t border-border pt-3 flex items-center justify-between text-xs text-muted-foreground">
                          <div>
                            <span className="font-semibold text-foreground">{t.name}</span> — {t.role}
                          </div>
                          <div className="flex items-center text-amber-500">
                            <Star className="h-3.5 w-3.5 fill-current" />
                            <span className="ml-1 font-bold">{t.rating || 5}</span>
                          </div>
                        </div>
                      </div>

                      <div className="mt-5 flex items-center justify-end gap-2 border-t border-border pt-3">
                        <button
                          onClick={() => handleTestimonialApprove(t.id!, t.is_published!)}
                          className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                            t.is_published
                              ? "border border-border text-muted-foreground hover:bg-surface"
                              : "bg-emerald-500 text-slate-950 font-bold hover:bg-emerald-400 shadow-glow"
                          }`}
                        >
                          <Check className="h-3.5 w-3.5" />
                          {t.is_published ? "Unpublish" : "Approve & Publish"}
                        </button>
                        <button
                          onClick={() => handleTestimonialDelete(t.id!)}
                          className="p-1.5 text-muted-foreground hover:text-rose-400 transition"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* TAB CONTENT 5: BLOGS MANAGER */}
            {activeTab === "blogs" && (
              <div className="mt-8 space-y-4 animate-fade-in">
                <div className="flex items-center justify-between">
                  <h2 className="text-xl font-bold">Blog Submissions & Approvals</h2>
                  <span className="text-xs text-muted-foreground">Review & publish submitted blog drafts</span>
                </div>

                <div className="grid gap-4 md:grid-cols-2">
                  {blogs.map((b) => (
                    <div key={b.id} className="rounded-2xl border border-border bg-card p-5 shadow-card flex flex-col justify-between">
                      <div>
                        <div className="flex items-center justify-between">
                          <span className="text-xs text-brand font-semibold">{b.author}</span>
                          <span
                            className={`text-xs font-semibold px-2.5 py-0.5 rounded-full ${
                              b.is_published ? "bg-emerald-500/10 text-emerald-600" : "bg-amber-500/10 text-amber-500"
                            }`}
                          >
                            {b.is_published ? "Published Live" : "Pending Review"}
                          </span>
                        </div>
                        <h3 className="mt-3 text-base font-bold">{b.title}</h3>
                        <p className="mt-2 text-xs text-muted-foreground line-clamp-2">{b.description}</p>
                      </div>

                      <div className="mt-5 flex items-center justify-end gap-2 border-t border-border pt-3">
                        <button
                          onClick={() => handleBlogApprove(b.id!, b.is_published!)}
                          className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                            b.is_published
                              ? "border border-border text-muted-foreground hover:bg-surface"
                              : "bg-emerald-500 text-slate-950 font-bold hover:bg-emerald-400 shadow-glow"
                          }`}
                        >
                          <Check className="h-3.5 w-3.5" />
                          {b.is_published ? "Unpublish" : "Approve & Publish"}
                        </button>
                        <button
                          onClick={() => handleBlogDelete(b.id!)}
                          className="p-1.5 text-muted-foreground hover:text-rose-400 transition"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {activeTab === "blog_agent" && <BlogAgentPanel onPublished={loadAdminData} />}

            {activeTab === "email_settings" && <EmailSettingsPanel />}
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}

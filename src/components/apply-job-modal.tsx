import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { toast } from "sonner";
import { X, Send, Briefcase, CheckCircle2, Loader2, Upload, FileText } from "lucide-react";
import { fileToBase64, submitApplication, type Job } from "@/lib/hiring";
import { trackContactFormSubmit } from "@/lib/gtag";

interface ApplyJobModalProps {
  isOpen: boolean;
  onClose: () => void;
  jobs: Job[];
  /** "" means an open application not tied to a listed role. */
  defaultJobId?: string;
}

const MAX_RESUME_MB = 2;
const ACCEPTED = ".pdf,.doc,.docx";

const emptyForm = {
  jobId: "",
  name: "",
  email: "",
  phone: "",
  experience: "1-3 years",
  currentCompany: "",
  currentLocation: "",
  noticePeriod: "Immediate",
  expectedCtc: "",
  portfolioUrl: "",
  coverNote: "",
  website: "",
};

const inputClass =
  "w-full rounded-xl border border-border bg-surface px-4 py-2.5 text-sm outline-none focus:border-brand transition";

function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-semibold uppercase tracking-wider text-muted-foreground">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-[11px] text-muted-foreground">{hint}</span>}
    </label>
  );
}

export function ApplyJobModal({ isOpen, onClose, jobs, defaultJobId = "" }: ApplyJobModalProps) {
  const [form, setForm] = useState(emptyForm);
  const [resume, setResume] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) setForm((f) => ({ ...f, jobId: defaultJobId }));
  }, [isOpen, defaultJobId]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const selectedJob = jobs.find((j) => j.id === form.jobId);
  const roleTitle = selectedJob?.title || "Open Application";
  const set = (key: keyof typeof emptyForm) => (e: { target: { value: string } }) =>
    setForm({ ...form, [key]: e.target.value });

  function pickFile(file: File | undefined) {
    if (!file) return;
    const ext = file.name.split(".").pop()?.toLowerCase();
    if (!["pdf", "doc", "docx"].includes(ext || "")) {
      toast.error("Please upload your resume as a PDF, DOC or DOCX file.");
      return;
    }
    if (file.size > MAX_RESUME_MB * 1024 * 1024) {
      toast.error(`Resume must be ${MAX_RESUME_MB} MB or smaller.`);
      return;
    }
    setResume(file);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!resume) {
      toast.error("Please attach your resume.");
      return;
    }
    setLoading(true);
    try {
      const result = await submitApplication({
        job_id: form.jobId || undefined,
        job_title: roleTitle,
        name: form.name,
        email: form.email,
        phone: form.phone,
        experience: form.experience,
        current_company: form.currentCompany,
        current_location: form.currentLocation,
        notice_period: form.noticePeriod,
        expected_ctc: form.expectedCtc,
        portfolio_url: form.portfolioUrl,
        cover_note: form.coverNote,
        resume: { name: resume.name, data: await fileToBase64(resume) },
        website: form.website,
      });
      if (!result.success) {
        toast.error(`${result.error || "Could not submit your application."} You can also email hr@prowexa.com.`);
        return;
      }
      trackContactFormSubmit(`job-application: ${roleTitle}`);
      setSubmitted(true);
    } catch {
      toast.error("Could not read the resume file. Please try another file.");
    } finally {
      setLoading(false);
    }
  }

  function handleClose() {
    if (submitted) {
      setSubmitted(false);
      setForm(emptyForm);
      setResume(null);
    }
    onClose();
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-background/80 p-4 backdrop-blur-md animate-fade-in sm:items-center"
      role="dialog"
      aria-modal="true"
      aria-labelledby="apply-title"
    >
      <div className="relative my-8 w-full max-w-2xl rounded-3xl border border-border bg-card p-6 shadow-glow md:p-8">
        <button
          onClick={handleClose}
          className="absolute right-5 top-5 flex h-9 w-9 items-center justify-center rounded-full bg-surface text-muted-foreground transition hover:text-foreground"
          aria-label="Close dialog"
        >
          <X className="h-5 w-5" />
        </button>

        {submitted ? (
          <div className="py-8 text-center animate-fade-up">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-600">
              <CheckCircle2 className="h-10 w-10" />
            </div>
            <h3 className="mt-4 text-2xl font-bold">Application submitted</h3>
            <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
              Thank you, <span className="font-semibold text-foreground">{form.name}</span>. We have received your
              application for <span className="font-semibold text-brand">{roleTitle}</span> and sent a confirmation to{" "}
              <span className="font-semibold text-foreground">{form.email}</span>. Our hiring team will contact you if
              your profile matches.
            </p>
            <button
              onClick={handleClose}
              className="mt-6 inline-flex items-center gap-2 rounded-full bg-gradient-brand px-6 py-2.5 text-sm font-semibold text-primary-foreground shadow-glow transition hover:opacity-90"
            >
              Done
            </button>
          </div>
        ) : (
          <div>
            <div className="flex items-center gap-3 pr-10">
              <span className="flex h-10 w-10 flex-none items-center justify-center rounded-2xl bg-gradient-brand text-primary-foreground shadow-glow">
                <Briefcase className="h-5 w-5" />
              </span>
              <div>
                <h3 id="apply-title" className="text-xl font-bold">
                  Apply: {roleTitle}
                </h3>
                <p className="text-xs text-muted-foreground">Fields marked * are required. It takes about 2 minutes.</p>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              {/* Honeypot for bots, hidden from people and screen readers */}
              <input
                type="text"
                tabIndex={-1}
                autoComplete="off"
                value={form.website}
                onChange={set("website")}
                className="hidden"
                aria-hidden="true"
              />

              <Field label="Position *">
                <select value={form.jobId} onChange={set("jobId")} className={inputClass}>
                  {jobs.map((job) => (
                    <option key={job.id} value={job.id}>
                      {job.title} ({job.location})
                    </option>
                  ))}
                  <option value="">Open application / other role</option>
                </select>
              </Field>

              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Full name *">
                  <input required autoComplete="name" placeholder="e.g. Rahul Sharma" value={form.name} onChange={set("name")} className={inputClass} />
                </Field>
                <Field label="Email *">
                  <input required type="email" autoComplete="email" placeholder="rahul@example.com" value={form.email} onChange={set("email")} className={inputClass} />
                </Field>
                <Field label="Phone / WhatsApp *">
                  <input required type="tel" autoComplete="tel" placeholder="+91 98765 43210" value={form.phone} onChange={set("phone")} className={inputClass} />
                </Field>
                <Field label="Total experience *">
                  <select value={form.experience} onChange={set("experience")} className={inputClass}>
                    <option value="Fresher">Fresher / student</option>
                    <option value="Less than 1 year">Less than 1 year</option>
                    <option value="1-3 years">1 - 3 years</option>
                    <option value="3-5 years">3 - 5 years</option>
                    <option value="5-8 years">5 - 8 years</option>
                    <option value="8+ years">8+ years</option>
                  </select>
                </Field>
                <Field label="Current company">
                  <input placeholder="Leave blank if not working" value={form.currentCompany} onChange={set("currentCompany")} className={inputClass} />
                </Field>
                <Field label="Current location *">
                  <input required placeholder="e.g. Pune" value={form.currentLocation} onChange={set("currentLocation")} className={inputClass} />
                </Field>
                <Field label="Notice period *">
                  <select value={form.noticePeriod} onChange={set("noticePeriod")} className={inputClass}>
                    <option>Immediate</option>
                    <option>15 days</option>
                    <option>30 days</option>
                    <option>60 days</option>
                    <option>90 days</option>
                  </select>
                </Field>
                <Field label="Expected CTC (per year)">
                  <input placeholder="e.g. 6 LPA" value={form.expectedCtc} onChange={set("expectedCtc")} className={inputClass} />
                </Field>
              </div>

              <Field label="LinkedIn / GitHub / portfolio URL">
                <input type="url" placeholder="https://linkedin.com/in/username" value={form.portfolioUrl} onChange={set("portfolioUrl")} className={inputClass} />
              </Field>

              <Field label="Resume *" hint={`PDF, DOC or DOCX, up to ${MAX_RESUME_MB} MB`}>
                <div
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault();
                    pickFile(e.dataTransfer.files?.[0]);
                  }}
                  className="flex items-center gap-3 rounded-xl border border-dashed border-border bg-surface px-4 py-3"
                >
                  {resume ? <FileText className="h-5 w-5 flex-none text-brand" /> : <Upload className="h-5 w-5 flex-none text-muted-foreground" />}
                  <span className="min-w-0 flex-1 truncate text-sm">
                    {resume ? `${resume.name} (${(resume.size / 1024).toFixed(0)} KB)` : "Drag your resume here or choose a file"}
                  </span>
                  <button
                    type="button"
                    onClick={() => fileInput.current?.click()}
                    className="rounded-full border border-border bg-card px-4 py-1.5 text-xs font-semibold transition hover:border-brand"
                  >
                    {resume ? "Change" : "Choose file"}
                  </button>
                  <input
                    ref={fileInput}
                    type="file"
                    accept={ACCEPTED}
                    className="hidden"
                    onChange={(e) => pickFile(e.target.files?.[0])}
                  />
                </div>
              </Field>

              <Field label="Cover note">
                <textarea
                  rows={3}
                  placeholder="Tell us about your skills, key projects and why you want to join Prowexa"
                  value={form.coverNote}
                  onChange={set("coverNote")}
                  className={`${inputClass} resize-none`}
                />
              </Field>

              <button
                type="submit"
                disabled={loading}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-brand px-6 py-3 text-sm font-semibold text-primary-foreground shadow-glow transition hover:opacity-90 disabled:opacity-50"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" /> Submitting...
                  </>
                ) : (
                  <>
                    <Send className="h-4 w-4" /> Submit application
                  </>
                )}
              </button>
              <p className="text-center text-[11px] text-muted-foreground">
                Your details are used only for hiring at Prowexa Technologies.
              </p>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}

import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { ExternalLink, Eye, EyeOff, Loader2, MapPin, Pencil, Plus, Trash2, Users } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { deleteJob, saveJob, setJobOpen, type Job } from "@/lib/hiring";
import { Field, Pill, formatDate, inputClass } from "./shared";
import { ShareJobButton } from "../share-job-button";

const emptyJob = {
  id: "",
  title: "",
  department: "Engineering",
  location: "Pune",
  employment_type: "Full-time",
  experience: "",
  salary_range: "",
  summary: "",
  description: "",
  responsibilities: "",
  requirements: "",
  is_open: true,
  sort_order: 0,
};
type JobForm = typeof emptyJob;

function toForm(job: Job): JobForm {
  return {
    id: job.id,
    title: job.title,
    department: job.department,
    location: job.location,
    employment_type: job.employment_type,
    experience: job.experience || "",
    salary_range: job.salary_range || "",
    summary: job.summary,
    description: job.description || "",
    responsibilities: job.responsibilities.join("\n"),
    requirements: job.requirements.join("\n"),
    is_open: job.is_open !== false,
    sort_order: job.sort_order || 0,
  };
}

export function JobsPanel({ jobs, onChange, onViewApplications }: { jobs: Job[]; onChange: () => void; onViewApplications: (jobId: string) => void }) {
  const [form, setForm] = useState<JobForm | null>(null);
  const [saving, setSaving] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!form) return;
    setSaving(true);
    const result = await saveJob({ ...form, id: form.id || undefined, experience: form.experience || null, salary_range: form.salary_range || null });
    setSaving(false);
    if (!result.success) {
      toast.error(result.error || "Could not save the opening.");
      return;
    }
    toast.success(form.id ? "Opening updated" : "Opening published");
    setForm(null);
    onChange();
  }

  async function toggle(job: Job) {
    const result = await setJobOpen(job.id, !job.is_open);
    if (!result.success) return toast.error(result.error || "Could not update.");
    toast.success(job.is_open ? "Opening closed: hidden from the careers page" : "Opening is live on the careers page");
    onChange();
  }

  async function remove(job: Job) {
    const msg = job.application_count
      ? `Delete "${job.title}"? Its ${job.application_count} application(s) are kept. Tip: "Close" hides it without deleting.`
      : `Delete "${job.title}"?`;
    if (!window.confirm(msg)) return;
    const result = await deleteJob(job.id);
    if (!result.success) return toast.error(result.error || "Could not delete.");
    toast.success("Opening deleted");
    onChange();
  }

  const set = (key: keyof JobForm) => (e: { target: { value: string } }) => form && setForm({ ...form, [key]: e.target.value });

  return (
    <div className="mt-8 space-y-5 animate-fade-in">
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div>
          <h2 className="text-xl font-bold">Job openings</h2>
          <p className="text-xs text-muted-foreground">Open roles appear on the careers page immediately. Closed roles are hidden but keep their applications.</p>
        </div>
        <button
          onClick={() => setForm({ ...emptyJob })}
          className="inline-flex items-center gap-2 self-start rounded-full bg-gradient-brand px-5 py-2.5 text-sm font-semibold text-primary-foreground shadow-glow hover:opacity-90"
        >
          <Plus className="h-4 w-4" /> New opening
        </button>
      </div>

      <div className="grid gap-4">
        {jobs.map((job) => (
          <div key={job.id} className={`rounded-2xl border bg-card p-5 shadow-card ${job.is_open ? "border-border" : "border-dashed border-border opacity-75"}`}>
            <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Pill
                    label={job.is_open ? "Live" : "Closed"}
                    tone={job.is_open ? "bg-emerald-500/10 text-emerald-700 border-emerald-500/20" : "bg-zinc-500/10 text-zinc-600 border-zinc-500/20"}
                  />
                  <span className="text-xs text-muted-foreground">{job.department}</span>
                  <span className="flex items-center gap-1 text-xs text-muted-foreground">
                    <MapPin className="h-3 w-3" /> {job.location}
                  </span>
                  <span className="text-xs text-muted-foreground">{job.employment_type}</span>
                  {job.experience && <span className="text-xs text-muted-foreground">{job.experience}</span>}
                </div>
                <h3 className="mt-2 text-lg font-bold">{job.title}</h3>
                <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{job.summary}</p>
                <p className="mt-2 text-[11px] text-muted-foreground">Posted {formatDate(job.created_at)}</p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={() => onViewApplications(job.id)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-xs font-semibold hover:border-brand"
                >
                  <Users className="h-3.5 w-3.5" /> {job.application_count || 0} applications
                  {job.new_count ? <span className="rounded-full bg-sky-500/15 px-1.5 text-sky-700">{job.new_count} new</span> : null}
                </button>
                {job.is_open && job.slug && (
                  <a
                    href={`/careers/${job.slug}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-xs font-semibold hover:border-brand"
                  >
                    <ExternalLink className="h-3.5 w-3.5" /> View page
                  </a>
                )}
                {job.is_open && job.slug && (
                  <ShareJobButton
                    job={job}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-xs font-semibold hover:border-brand"
                  />
                )}
                <button onClick={() => setForm(toForm(job))} className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-xs font-semibold hover:border-brand">
                  <Pencil className="h-3.5 w-3.5" /> Edit
                </button>
                <button onClick={() => toggle(job)} className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-xs font-semibold hover:border-brand">
                  {job.is_open ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                  {job.is_open ? "Close" : "Reopen"}
                </button>
                <button onClick={() => remove(job)} className="p-2 text-muted-foreground hover:text-rose-600" title="Delete opening">
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        ))}
        {jobs.length === 0 && (
          <div className="rounded-2xl border border-dashed border-border p-10 text-center text-sm text-muted-foreground">
            No openings yet. Click "New opening" to post your first role.
          </div>
        )}
      </div>

      <Dialog open={form !== null} onOpenChange={(o) => !o && setForm(null)}>
        <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>{form?.id ? "Edit opening" : "New opening"}</DialogTitle>
            <DialogDescription>Everything here is shown on the careers page.</DialogDescription>
          </DialogHeader>
          {form && (
            <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
              <Field label="Job title *" className="sm:col-span-2">
                <input required value={form.title} onChange={set("title")} placeholder="e.g. React Developer" className={inputClass} />
              </Field>
              <Field label="Department">
                <input value={form.department} onChange={set("department")} list="departments" className={inputClass} />
                <datalist id="departments">
                  {["Engineering", "Design", "Sales", "Marketing", "Operations", "HR", "Academy"].map((d) => (
                    <option key={d} value={d} />
                  ))}
                </datalist>
              </Field>
              <Field label="Location">
                <input value={form.location} onChange={set("location")} placeholder="Pune / Remote / Hybrid" className={inputClass} />
              </Field>
              <Field label="Employment type">
                <select value={form.employment_type} onChange={set("employment_type")} className={inputClass}>
                  {["Full-time", "Part-time", "Internship", "Contract", "Freelance"].map((t) => (
                    <option key={t}>{t}</option>
                  ))}
                </select>
              </Field>
              <Field label="Experience required">
                <input value={form.experience} onChange={set("experience")} placeholder="e.g. 2-4 years" className={inputClass} />
              </Field>
              <Field label="Salary range (optional)" hint="Shown publicly. Leave blank to hide.">
                <input value={form.salary_range} onChange={set("salary_range")} placeholder="e.g. 6-10 LPA" className={inputClass} />
              </Field>
              <Field label="Display order" hint="Lower numbers appear first.">
                <input type="number" value={form.sort_order} onChange={(e) => setForm({ ...form, sort_order: Number(e.target.value) })} className={inputClass} />
              </Field>
              <Field label="Short summary *" className="sm:col-span-2" hint="One or two lines shown on the job card.">
                <textarea required rows={2} value={form.summary} onChange={set("summary")} className={`${inputClass} resize-none`} />
              </Field>
              <Field label="About the role" className="sm:col-span-2">
                <textarea rows={4} value={form.description} onChange={set("description")} className={`${inputClass} resize-y`} />
              </Field>
              <Field label="Responsibilities" hint="One per line." >
                <textarea rows={6} value={form.responsibilities} onChange={set("responsibilities")} placeholder={"Build React features\nWrite tests\nReview code"} className={`${inputClass} resize-y`} />
              </Field>
              <Field label="Requirements" hint="One per line.">
                <textarea rows={6} value={form.requirements} onChange={set("requirements")} placeholder={"2+ years with React\nGood English communication"} className={`${inputClass} resize-y`} />
              </Field>
              <label className="flex items-center gap-2 text-sm sm:col-span-2">
                <input type="checkbox" checked={form.is_open} onChange={(e) => setForm({ ...form, is_open: e.target.checked })} className="h-4 w-4" />
                Show on the careers page (live)
              </label>
              <div className="flex justify-end gap-2 border-t border-border pt-4 sm:col-span-2">
                <button type="button" onClick={() => setForm(null)} className="rounded-full border border-border px-5 py-2.5 text-sm font-semibold">
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 rounded-full bg-gradient-brand px-6 py-2.5 text-sm font-semibold text-primary-foreground shadow-glow disabled:opacity-50"
                >
                  {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                  {form.id ? "Save changes" : "Publish opening"}
                </button>
              </div>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

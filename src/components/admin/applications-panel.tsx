import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import {
  Briefcase,
  CalendarClock,
  Download,
  ExternalLink,
  FileText,
  Mail,
  MapPin,
  Phone,
  Search,
  Send,
  Trash2,
} from "lucide-react";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import {
  APPLICATION_STATUSES,
  deleteApplication,
  fetchApplication,
  resumeUrl,
  updateApplication,
  type Application,
  type ApplicationStatus,
  type Job,
} from "@/lib/hiring";
import { CANDIDATE_TEMPLATES } from "@/lib/email-templates";
import { EmailComposer } from "./email-composer";
import { Pill, Stars, Timeline, downloadCsv, formatDate, inputClass, timeAgo } from "./shared";

const STATUS = Object.fromEntries(APPLICATION_STATUSES.map((s) => [s.value, s]));
const STATUS_LABELS = Object.fromEntries(APPLICATION_STATUSES.map((s) => [s.value, s.label]));

function StatusPill({ status }: { status: ApplicationStatus }) {
  const s = STATUS[status] || STATUS.new;
  return <Pill label={s.label} tone={s.tone} />;
}

interface Props {
  applications: Application[];
  jobs: Job[];
  onChange: () => void;
  /** Pre-select a role (from "View applications" on an opening). */
  initialJobId?: string;
}

export function ApplicationsPanel({ applications, jobs, onChange, initialJobId }: Props) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>(initialJobId ? "all" : "active");
  const [jobFilter, setJobFilter] = useState<string>(initialJobId || "all");
  const [openId, setOpenId] = useState<string | null>(null);

  const counts = useMemo(() => {
    const c: Record<string, number> = {};
    for (const a of applications) c[a.status] = (c[a.status] || 0) + 1;
    return c;
  }, [applications]);

  const filtered = applications.filter((a) => {
    if (statusFilter === "active" && ["rejected", "withdrawn", "hired"].includes(a.status)) return false;
    if (statusFilter !== "active" && statusFilter !== "all" && a.status !== statusFilter) return false;
    if (jobFilter === "none" && a.job_id !== null) return false;
    if (jobFilter !== "all" && jobFilter !== "none" && a.job_id !== jobFilter) return false;
    const q = search.trim().toLowerCase();
    if (q && ![a.name, a.email, a.phone, a.job_title, a.current_company, a.current_location].some((v) => v?.toLowerCase().includes(q)))
      return false;
    return true;
  });

  function exportCsv() {
    downloadCsv(`prowexa-applications-${new Date().toISOString().slice(0, 10)}.csv`, [
      ["Applied on", "Name", "Email", "Phone", "Role", "Status", "Experience", "Current company", "Location", "Notice period", "Expected CTC", "Portfolio", "Rating", "Interview", "Notes"],
      ...filtered.map((a) => [
        formatDate(a.created_at),
        a.name,
        a.email,
        a.phone,
        a.job_title,
        STATUS_LABELS[a.status],
        a.experience,
        a.current_company,
        a.current_location,
        a.notice_period,
        a.expected_ctc,
        a.portfolio_url,
        a.rating,
        formatDate(a.interview_at, true),
        a.notes,
      ]),
    ]);
  }

  const filterChips: { value: string; label: string; count: number }[] = [
    { value: "active", label: "In progress", count: applications.filter((a) => !["rejected", "withdrawn", "hired"].includes(a.status)).length },
    { value: "all", label: "All", count: applications.length },
    ...APPLICATION_STATUSES.map((s) => ({ value: s.value, label: s.label, count: counts[s.value] || 0 })),
  ];

  return (
    <div className="mt-8 space-y-5 animate-fade-in">
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div>
          <h2 className="text-xl font-bold">Job applications</h2>
          <p className="text-xs text-muted-foreground">Click a candidate to see full details, the resume, notes, and to send emails.</p>
        </div>
        <button
          onClick={exportCsv}
          className="inline-flex items-center gap-2 self-start rounded-xl border border-border bg-card px-4 py-2 text-xs font-semibold transition hover:border-brand"
        >
          <Download className="h-4 w-4" /> Export CSV ({filtered.length})
        </button>
      </div>

      <div className="flex flex-wrap gap-2">
        {filterChips.map((c) => (
          <button
            key={c.value}
            onClick={() => setStatusFilter(c.value)}
            className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
              statusFilter === c.value ? "border-brand bg-brand/10 text-brand" : "border-border bg-card hover:border-brand"
            }`}
          >
            {c.label} <span className="ml-1 opacity-70">{c.count}</span>
          </button>
        ))}
      </div>

      <div className="grid gap-3 sm:grid-cols-[1fr_260px]">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, email, phone, company, location"
            className={`${inputClass} pl-9`}
          />
        </div>
        <select value={jobFilter} onChange={(e) => setJobFilter(e.target.value)} className={inputClass}>
          <option value="all">All roles</option>
          <option value="none">Open applications (no listed role)</option>
          {jobs.map((j) => (
            <option key={j.id} value={j.id}>
              {j.title}
              {j.is_open === false ? " (closed)" : ""}
            </option>
          ))}
        </select>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-border bg-card shadow-card">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-border bg-surface/80 text-xs uppercase tracking-wider text-muted-foreground">
            <tr>
              <th className="px-5 py-3">Candidate</th>
              <th className="px-5 py-3">Role</th>
              <th className="px-5 py-3">Experience</th>
              <th className="px-5 py-3">Status</th>
              <th className="px-5 py-3">Applied</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {filtered.map((a) => (
              <tr key={a.id} onClick={() => setOpenId(a.id)} className="cursor-pointer transition hover:bg-surface/40">
                <td className="px-5 py-3.5">
                  <div className="flex items-center gap-2 font-semibold">
                    {a.name}
                    {a.resume_filename && <FileText className="h-3.5 w-3.5 text-brand" aria-label="Resume attached" />}
                  </div>
                  <div className="text-xs text-muted-foreground">{a.email}</div>
                  {a.phone && <div className="text-xs text-muted-foreground">{a.phone}</div>}
                </td>
                <td className="px-5 py-3.5">
                  <div className="font-medium">{a.job_title}</div>
                  {a.current_location && <div className="text-xs text-muted-foreground">{a.current_location}</div>}
                </td>
                <td className="px-5 py-3.5 text-xs">
                  <div>{a.experience || "—"}</div>
                  {a.notice_period && <div className="text-muted-foreground">Notice: {a.notice_period}</div>}
                </td>
                <td className="px-5 py-3.5">
                  <StatusPill status={a.status} />
                  {a.status === "interview" && a.interview_at && (
                    <div className="mt-1 text-[11px] text-muted-foreground">{formatDate(a.interview_at, true)}</div>
                  )}
                  {a.rating ? <div className="mt-1"><Stars value={a.rating} /></div> : null}
                </td>
                <td className="whitespace-nowrap px-5 py-3.5 text-xs text-muted-foreground">{timeAgo(a.created_at)}</td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={5} className="px-5 py-12 text-center text-sm text-muted-foreground">
                  No applications match these filters.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <ApplicationDrawer id={openId} onClose={() => setOpenId(null)} onChange={onChange} />
    </div>
  );
}

function ApplicationDrawer({ id, onClose, onChange }: { id: string | null; onClose: () => void; onChange: () => void }) {
  const [app, setApp] = useState<Application | null>(null);
  const [notes, setNotes] = useState("");
  const [composer, setComposer] = useState<string | null>(null);

  async function load(appId: string) {
    const result = await fetchApplication(appId);
    if (!result.success || !result.data) {
      toast.error(result.error || "Could not load the application.");
      return;
    }
    setApp(result.data);
    setNotes(result.data.notes || "");
  }

  useEffect(() => {
    setApp(null);
    if (id) load(id);
  }, [id]);

  async function patch(update: Parameters<typeof updateApplication>[1], message?: string) {
    if (!app) return;
    const result = await updateApplication(app.id, update);
    if (!result.success) {
      toast.error(result.error || "Could not save.");
      return;
    }
    if (message) toast.success(message);
    await load(app.id);
    onChange();
  }

  async function remove() {
    if (!app || !window.confirm(`Delete ${app.name}'s application permanently? This also deletes the resume.`)) return;
    const result = await deleteApplication(app.id);
    if (!result.success) {
      toast.error(result.error || "Could not delete.");
      return;
    }
    toast.success("Application deleted");
    onClose();
    onChange();
  }

  const detailRows: [string, string | null][] = app
    ? [
        ["Experience", app.experience],
        ["Current company", app.current_company],
        ["Location", app.current_location],
        ["Notice period", app.notice_period],
        ["Expected CTC", app.expected_ctc],
        ["Applied on", formatDate(app.created_at, true)],
      ]
    : [];

  return (
    <Sheet open={Boolean(id)} onOpenChange={(o) => !o && onClose()}>
      <SheetContent className="w-full overflow-y-auto sm:max-w-2xl">
        {!app ? (
          <div className="space-y-3 pt-10">
            <SheetTitle className="sr-only">Loading application</SheetTitle>
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="h-10 animate-pulse rounded-xl bg-surface" />
            ))}
          </div>
        ) : (
          <div className="space-y-6">
            <SheetHeader className="space-y-1 text-left">
              <div className="flex items-center gap-2">
                <StatusPill status={app.status} />
                <span className="flex items-center gap-1 text-xs text-muted-foreground">
                  <Briefcase className="h-3 w-3" /> {app.job_title}
                </span>
              </div>
              <SheetTitle className="text-2xl">{app.name}</SheetTitle>
              <SheetDescription asChild>
                <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
                  <a href={`mailto:${app.email}`} className="flex items-center gap-1 hover:text-brand">
                    <Mail className="h-3.5 w-3.5" /> {app.email}
                  </a>
                  {app.phone && (
                    <a href={`tel:${app.phone.replace(/\s/g, "")}`} className="flex items-center gap-1 hover:text-brand">
                      <Phone className="h-3.5 w-3.5" /> {app.phone}
                    </a>
                  )}
                  {app.phone && (
                    <a
                      href={`https://wa.me/${app.phone.replace(/\D/g, "").replace(/^(\d{10})$/, "91$1")}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-1 text-emerald-600 hover:underline"
                    >
                      WhatsApp
                    </a>
                  )}
                </div>
              </SheetDescription>
            </SheetHeader>

            {/* Quick actions */}
            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => setComposer("interview")}
                className="inline-flex items-center gap-1.5 rounded-full bg-gradient-brand px-4 py-2 text-xs font-semibold text-primary-foreground shadow-glow hover:opacity-90"
              >
                <CalendarClock className="h-3.5 w-3.5" /> Schedule interview
              </button>
              <button onClick={() => setComposer("shortlisted")} className="rounded-full border border-border px-4 py-2 text-xs font-semibold hover:border-brand">
                Shortlist
              </button>
              <button onClick={() => setComposer("offered")} className="rounded-full border border-emerald-500/40 px-4 py-2 text-xs font-semibold text-emerald-700 hover:bg-emerald-500/10">
                Select / offer
              </button>
              <button onClick={() => setComposer("rejected")} className="rounded-full border border-rose-500/40 px-4 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-500/10">
                Reject
              </button>
              <button onClick={() => setComposer("custom")} className="inline-flex items-center gap-1.5 rounded-full border border-border px-4 py-2 text-xs font-semibold hover:border-brand">
                <Send className="h-3.5 w-3.5" /> Custom email
              </button>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="mb-1 block text-xs font-semibold uppercase tracking-wider text-muted-foreground">Status</span>
                <select
                  value={app.status}
                  onChange={(e) => patch({ status: e.target.value as ApplicationStatus }, "Status updated")}
                  className={inputClass}
                >
                  {APPLICATION_STATUSES.map((s) => (
                    <option key={s.value} value={s.value}>
                      {s.label}
                    </option>
                  ))}
                </select>
                <span className="mt-1 block text-[11px] text-muted-foreground">Changing it here does not email the candidate.</span>
              </label>
              <div>
                <span className="mb-1 block text-xs font-semibold uppercase tracking-wider text-muted-foreground">Rating</span>
                <div className="flex h-[42px] items-center">
                  <Stars value={app.rating} onChange={(rating) => patch({ rating })} />
                </div>
              </div>
            </div>

            {app.interview_at && (
              <div className="flex items-start gap-3 rounded-xl border border-amber-500/30 bg-amber-500/5 p-4 text-sm">
                <CalendarClock className="mt-0.5 h-4 w-4 flex-none text-amber-600" />
                <div>
                  <div className="font-semibold">Interview: {formatDate(app.interview_at, true)}</div>
                  <div className="text-muted-foreground">
                    {app.interview_mode}
                    {app.interview_location ? ` · ${app.interview_location}` : ""}
                  </div>
                </div>
              </div>
            )}

            {/* Resume */}
            <div className="rounded-xl border border-border p-4">
              <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Resume & links</div>
              <div className="flex flex-wrap gap-2">
                {app.resume_filename ? (
                  <>
                    <a
                      href={resumeUrl(app.id)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-2 text-xs font-semibold hover:border-brand"
                    >
                      <FileText className="h-3.5 w-3.5 text-brand" /> {app.resume_filename}
                      {app.resume_size ? <span className="text-muted-foreground">({Math.round(app.resume_size / 1024)} KB)</span> : null}
                    </a>
                    <a
                      href={resumeUrl(app.id, true)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-2 text-xs font-semibold hover:border-brand"
                    >
                      <Download className="h-3.5 w-3.5" /> Download
                    </a>
                  </>
                ) : (
                  <span className="text-xs text-muted-foreground">No resume uploaded.</span>
                )}
                {app.portfolio_url && (
                  <a
                    href={app.portfolio_url}
                    target="_blank"
                    rel="noopener noreferrer nofollow"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-2 text-xs font-semibold text-brand hover:underline"
                  >
                    Portfolio / profile <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}
              </div>
            </div>

            {/* Details */}
            <dl className="grid gap-x-6 gap-y-3 rounded-xl border border-border p-4 sm:grid-cols-2">
              {detailRows.map(([k, v]) => (
                <div key={k}>
                  <dt className="text-xs text-muted-foreground">{k}</dt>
                  <dd className="text-sm font-medium">
                    {k === "Location" && v ? (
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3 w-3" /> {v}
                      </span>
                    ) : (
                      v || "—"
                    )}
                  </dd>
                </div>
              ))}
            </dl>

            {app.cover_note && (
              <div>
                <div className="mb-1 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Cover note</div>
                <p className="whitespace-pre-line rounded-xl border border-border bg-surface/50 p-4 text-sm leading-relaxed">{app.cover_note}</p>
              </div>
            )}

            <div>
              <div className="mb-1 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Internal notes (only admins see these)</div>
              <textarea
                rows={4}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Interview feedback, salary discussion, red flags..."
                className={`${inputClass} resize-y`}
              />
              {notes !== (app.notes || "") && (
                <button
                  onClick={() => patch({ notes }, "Notes saved")}
                  className="mt-2 rounded-full bg-gradient-brand px-4 py-1.5 text-xs font-semibold text-primary-foreground"
                >
                  Save notes
                </button>
              )}
            </div>

            <div>
              <div className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Activity & emails</div>
              <Timeline entries={app.activity || []} />
            </div>

            <div className="border-t border-border pt-4">
              <button onClick={remove} className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-600 hover:underline">
                <Trash2 className="h-3.5 w-3.5" /> Delete application
              </button>
            </div>

            <EmailComposer
              open={composer !== null}
              onOpenChange={(o) => !o && setComposer(null)}
              entity="application"
              record={{ id: app.id, name: app.name, email: app.email, role: app.job_title }}
              templates={CANDIDATE_TEMPLATES}
              initialTemplate={composer || undefined}
              statusLabels={STATUS_LABELS}
              onSent={() => {
                load(app.id);
                onChange();
              }}
            />
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}

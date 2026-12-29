import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { Building2, Download, Mail, Phone, Search, Send, Trash2, Wallet } from "lucide-react";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { deleteLead, updateLead, LEAD_STATUSES, type LeadRecord, type LeadStatus } from "@/lib/leads";
import { fetchActivity, type ActivityEntry } from "@/lib/hiring";
import { LEAD_TEMPLATES } from "@/lib/email-templates";
import { EmailComposer } from "./email-composer";
import { Pill, Timeline, downloadCsv, formatDate, inputClass, timeAgo } from "./shared";

const STATUS = Object.fromEntries(LEAD_STATUSES.map((s) => [s.value, s]));
const STATUS_LABELS = Object.fromEntries(LEAD_STATUSES.map((s) => [s.value, s.label]));

const SERVICE_LABELS: Record<string, string> = {
  "custom-software": "Custom Software",
  "web-development": "Web Development",
  "mobile-app": "Mobile App",
  "ai-solutions": "AI / ML",
  "cloud-devops": "Cloud & DevOps",
  "it-consulting": "IT Consulting",
  academy: "Academy",
  other: "Other",
};

export function serviceLabel(service: string) {
  if (service?.startsWith("academy-enquiry:")) return `Academy: ${service.slice(16).trim()}`;
  return SERVICE_LABELS[service] || service;
}

function StatusPill({ status }: { status: LeadStatus }) {
  const s = STATUS[status] || STATUS.new;
  return <Pill label={s.label} tone={s.tone} />;
}

export function LeadsPanel({ leads, onChange }: { leads: LeadRecord[]; onChange: () => void }) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("open");
  const [typeFilter, setTypeFilter] = useState<"all" | "project" | "academy">("all");
  const [openId, setOpenId] = useState<string | null>(null);

  const counts = useMemo(() => {
    const c: Record<string, number> = {};
    for (const l of leads) c[l.status] = (c[l.status] || 0) + 1;
    return c;
  }, [leads]);

  const isClosed = (s: string) => ["won", "lost", "archived"].includes(s);
  const filtered = leads.filter((l) => {
    if (statusFilter === "open" && isClosed(l.status)) return false;
    if (!["open", "all"].includes(statusFilter) && l.status !== statusFilter) return false;
    const academy = l.service?.startsWith("academy");
    if (typeFilter === "academy" && !academy) return false;
    if (typeFilter === "project" && academy) return false;
    const q = search.trim().toLowerCase();
    if (q && ![l.name, l.email, l.phone, l.company, l.message].some((v) => v?.toLowerCase().includes(q))) return false;
    return true;
  });

  const lead = leads.find((l) => l.id === openId) || null;

  function exportCsv() {
    downloadCsv(`prowexa-leads-${new Date().toISOString().slice(0, 10)}.csv`, [
      ["Received", "Name", "Email", "Phone", "Company / details", "Service", "Budget", "Status", "Message", "Notes", "Came from"],
      ...filtered.map((l) => [formatDate(l.created_at), l.name, l.email, l.phone, l.company, serviceLabel(l.service), l.budget, STATUS_LABELS[l.status], l.message, l.notes, l.source]),
    ]);
  }

  return (
    <div className="mt-8 space-y-5 animate-fade-in">
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div>
          <h2 className="text-xl font-bold">Leads & inquiries</h2>
          <p className="text-xs text-muted-foreground">Contact form and academy enquiries. Click a row to reply, add notes and track the deal.</p>
        </div>
        <button onClick={exportCsv} className="inline-flex items-center gap-2 self-start rounded-xl border border-border bg-card px-4 py-2 text-xs font-semibold transition hover:border-brand">
          <Download className="h-4 w-4" /> Export CSV ({filtered.length})
        </button>
      </div>

      <div className="flex flex-wrap gap-2">
        {[
          { value: "open", label: "Open", count: leads.filter((l) => !isClosed(l.status)).length },
          { value: "all", label: "All", count: leads.length },
          ...LEAD_STATUSES.map((s) => ({ value: s.value, label: s.label, count: counts[s.value] || 0 })),
        ].map((c) => (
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

      <div className="grid gap-3 sm:grid-cols-[1fr_220px]">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search name, email, phone, company, message" className={`${inputClass} pl-9`} />
        </div>
        <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value as typeof typeFilter)} className={inputClass}>
          <option value="all">All inquiry types</option>
          <option value="project">Project inquiries</option>
          <option value="academy">Academy enquiries</option>
        </select>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-border bg-card shadow-card">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-border bg-surface/80 text-xs uppercase tracking-wider text-muted-foreground">
            <tr>
              <th className="px-5 py-3">Contact</th>
              <th className="px-5 py-3">Interest</th>
              <th className="px-5 py-3">Message</th>
              <th className="px-5 py-3">Status</th>
              <th className="px-5 py-3">Received</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {filtered.map((l) => (
              <tr key={l.id} onClick={() => setOpenId(l.id)} className="cursor-pointer transition hover:bg-surface/40">
                <td className="px-5 py-3.5">
                  <div className="font-semibold">{l.name}</div>
                  <div className="text-xs text-muted-foreground">{l.email}</div>
                  {l.phone && <div className="text-xs text-muted-foreground">{l.phone}</div>}
                </td>
                <td className="px-5 py-3.5">
                  <div className="font-medium">{serviceLabel(l.service)}</div>
                  {l.budget && <div className="text-xs text-muted-foreground">{l.budget}</div>}
                  {l.source && <div className="max-w-52 truncate text-xs text-muted-foreground" title={l.source}>From {l.source}</div>}
                </td>
                <td className="max-w-sm px-5 py-3.5">
                  <p className="line-clamp-2 text-xs text-muted-foreground">{l.message}</p>
                </td>
                <td className="px-5 py-3.5"><StatusPill status={l.status} /></td>
                <td className="whitespace-nowrap px-5 py-3.5 text-xs text-muted-foreground">{timeAgo(l.created_at)}</td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={5} className="px-5 py-12 text-center text-sm text-muted-foreground">No inquiries match these filters.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <LeadDrawer lead={lead} onClose={() => setOpenId(null)} onChange={onChange} />
    </div>
  );
}

function LeadDrawer({ lead, onClose, onChange }: { lead: LeadRecord | null; onClose: () => void; onChange: () => void }) {
  const [activity, setActivity] = useState<ActivityEntry[]>([]);
  const [notes, setNotes] = useState("");
  const [composer, setComposer] = useState<string | null>(null);

  async function loadActivity(id: string) {
    setActivity(await fetchActivity("lead", id));
  }

  useEffect(() => {
    setActivity([]);
    if (lead) {
      setNotes(lead.notes || "");
      loadActivity(lead.id);
    }
    // Only when a different lead opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lead?.id]);

  async function patch(update: { status?: LeadStatus; notes?: string }, message: string) {
    if (!lead) return;
    const result = await updateLead(lead.id, update);
    if (!result.success) return toast.error(result.error || "Could not save.");
    toast.success(message);
    onChange();
    loadActivity(lead.id);
  }

  async function remove() {
    if (!lead || !window.confirm(`Delete the inquiry from ${lead.name} permanently?`)) return;
    const result = await deleteLead(lead.id);
    if (!result.success) return toast.error(result.error || "Could not delete.");
    toast.success("Inquiry deleted");
    onClose();
    onChange();
  }

  return (
    <Sheet open={Boolean(lead)} onOpenChange={(o) => !o && onClose()}>
      <SheetContent className="w-full overflow-y-auto sm:max-w-2xl">
        {lead && (
          <div className="space-y-6">
            <SheetHeader className="space-y-1 text-left">
              <div className="flex items-center gap-2">
                <StatusPill status={lead.status} />
                <span className="text-xs text-muted-foreground">{serviceLabel(lead.service)}</span>
              </div>
              <SheetTitle className="text-2xl">{lead.name}</SheetTitle>
              <SheetDescription asChild>
                <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
                  <a href={`mailto:${lead.email}`} className="flex items-center gap-1 hover:text-brand">
                    <Mail className="h-3.5 w-3.5" /> {lead.email}
                  </a>
                  {lead.phone && (
                    <a href={`tel:${lead.phone.replace(/\s/g, "")}`} className="flex items-center gap-1 hover:text-brand">
                      <Phone className="h-3.5 w-3.5" /> {lead.phone}
                    </a>
                  )}
                  {lead.phone && (
                    <a
                      href={`https://wa.me/${lead.phone.replace(/\D/g, "").replace(/^(\d{10})$/, "91$1")}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-emerald-600 hover:underline"
                    >
                      WhatsApp
                    </a>
                  )}
                </div>
              </SheetDescription>
            </SheetHeader>

            <div className="flex flex-wrap gap-2">
              <button onClick={() => setComposer("reply")} className="inline-flex items-center gap-1.5 rounded-full bg-gradient-brand px-4 py-2 text-xs font-semibold text-primary-foreground shadow-glow hover:opacity-90">
                <Send className="h-3.5 w-3.5" /> Reply by email
              </button>
              <button onClick={() => setComposer("meeting")} className="rounded-full border border-border px-4 py-2 text-xs font-semibold hover:border-brand">
                Schedule a call
              </button>
              <button onClick={() => setComposer("proposal")} className="rounded-full border border-border px-4 py-2 text-xs font-semibold hover:border-brand">
                Proposal email
              </button>
              <button onClick={() => setComposer("custom")} className="rounded-full border border-border px-4 py-2 text-xs font-semibold hover:border-brand">
                Custom email
              </button>
            </div>

            <label className="block max-w-xs">
              <span className="mb-1 block text-xs font-semibold uppercase tracking-wider text-muted-foreground">Status</span>
              <select value={lead.status} onChange={(e) => patch({ status: e.target.value as LeadStatus }, "Status updated")} className={inputClass}>
                {LEAD_STATUSES.map((s) => (
                  <option key={s.value} value={s.value}>{s.label}</option>
                ))}
              </select>
            </label>

            <dl className="grid gap-x-6 gap-y-3 rounded-xl border border-border p-4 sm:grid-cols-2">
              <div>
                <dt className="flex items-center gap-1 text-xs text-muted-foreground"><Building2 className="h-3 w-3" /> Company / details</dt>
                <dd className="text-sm font-medium">{lead.company || "—"}</dd>
              </div>
              <div>
                <dt className="flex items-center gap-1 text-xs text-muted-foreground"><Wallet className="h-3 w-3" /> Budget</dt>
                <dd className="text-sm font-medium">{lead.budget || "—"}</dd>
              </div>
              {lead.source && (
                <div>
                  <dt className="text-xs text-muted-foreground">Came from</dt>
                  <dd className="break-all text-sm font-medium">{lead.source}</dd>
                </div>
              )}
              <div>
                <dt className="text-xs text-muted-foreground">Received</dt>
                <dd className="text-sm font-medium">{formatDate(lead.created_at, true)}</dd>
              </div>
            </dl>

            <div>
              <div className="mb-1 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Message</div>
              <p className="whitespace-pre-line rounded-xl border border-border bg-surface/50 p-4 text-sm leading-relaxed">{lead.message}</p>
            </div>

            <div>
              <div className="mb-1 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Internal notes</div>
              <textarea rows={4} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Call summary, quoted price, follow-up date..." className={`${inputClass} resize-y`} />
              {notes !== (lead.notes || "") && (
                <button onClick={() => patch({ notes }, "Notes saved")} className="mt-2 rounded-full bg-gradient-brand px-4 py-1.5 text-xs font-semibold text-primary-foreground">
                  Save notes
                </button>
              )}
            </div>

            <div>
              <div className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Activity & emails</div>
              <Timeline entries={activity} />
            </div>

            <div className="border-t border-border pt-4">
              <button onClick={remove} className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-600 hover:underline">
                <Trash2 className="h-3.5 w-3.5" /> Delete inquiry
              </button>
            </div>

            <EmailComposer
              open={composer !== null}
              onOpenChange={(o) => !o && setComposer(null)}
              entity="lead"
              record={{ id: lead.id, name: lead.name, email: lead.email, service: serviceLabel(lead.service) }}
              templates={LEAD_TEMPLATES}
              initialTemplate={composer || undefined}
              statusLabels={STATUS_LABELS}
              onSent={() => {
                onChange();
                loadActivity(lead.id);
              }}
            />
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}

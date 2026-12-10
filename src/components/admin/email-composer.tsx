import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { Loader2, Send } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { sendOutreach } from "@/lib/hiring";
import type { EmailTemplate, InterviewDetails, OfferDetails } from "@/lib/email-templates";
import { Field, inputClass } from "./shared";

interface EmailComposerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  entity: "application" | "lead";
  record: { id: string; name: string; email: string; role?: string; service?: string };
  templates: EmailTemplate[];
  initialTemplate?: string;
  statusLabels: Record<string, string>;
  onSent: () => void;
}

const defaultInterview = (): InterviewDetails => {
  const d = new Date();
  d.setDate(d.getDate() + 2);
  return {
    date: d.toISOString().slice(0, 10),
    time: "11:00",
    mode: "Video call",
    location: "",
    duration: "45 minutes",
    interviewer: "",
    round: "Technical interview",
  };
};

export function EmailComposer({
  open,
  onOpenChange,
  entity,
  record,
  templates,
  initialTemplate,
  statusLabels,
  onSent,
}: EmailComposerProps) {
  const [templateId, setTemplateId] = useState(initialTemplate || templates[0].id);
  const [interview, setInterview] = useState<InterviewDetails>(defaultInterview);
  const [offer, setOffer] = useState<OfferDetails>({ joiningDate: "", nextSteps: "" });
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [edited, setEdited] = useState(false);
  const [updateStatus, setUpdateStatus] = useState(true);
  const [sending, setSending] = useState(false);

  const template = templates.find((t) => t.id === templateId) || templates[0];

  useEffect(() => {
    if (open) {
      setTemplateId(initialTemplate || templates[0].id);
      setEdited(false);
      setUpdateStatus(true);
    }
  }, [open, initialTemplate, templates]);

  // Rebuild the text from the template until the admin edits it by hand.
  const generated = useMemo(
    () =>
      template.build({
        name: record.name,
        role: record.role || "",
        service: record.service,
        interview,
        offer,
      }),
    [template, record, interview, offer],
  );
  useEffect(() => {
    if (!edited) {
      setSubject(generated.subject);
      setBody(generated.body);
    }
  }, [generated, edited]);

  async function send() {
    if (!subject.trim() || !body.trim()) {
      toast.error("Subject and message cannot be empty.");
      return;
    }
    setSending(true);
    const result = await sendOutreach({
      entity,
      id: record.id,
      subject,
      body,
      template: template.id,
      status: updateStatus ? template.status : undefined,
      interview:
        template.needs === "interview" && entity === "application"
          ? { at: new Date(`${interview.date}T${interview.time}`).toISOString(), mode: interview.mode, location: interview.location }
          : undefined,
    });
    setSending(false);
    if (!result.success) {
      toast.error(result.error || "Email could not be sent.");
      return;
    }
    toast.success(`Email sent to ${record.email}`);
    onOpenChange(false);
    onSent();
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Email {record.name}</DialogTitle>
          <DialogDescription>
            To {record.email}. Sent from the {entity === "application" ? "HR" : "business"} address set in Email
            settings, with your signature added automatically.
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-wrap gap-2">
          {templates.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                setTemplateId(t.id);
                setEdited(false);
              }}
              className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                t.id === template.id ? "border-brand bg-brand/10 text-brand" : "border-border hover:border-brand"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {template.needs === "interview" && (
          <div className="grid gap-3 rounded-xl border border-border bg-surface/60 p-4 sm:grid-cols-2">
            <Field label="Date">
              <input type="date" value={interview.date} onChange={(e) => setInterview({ ...interview, date: e.target.value })} className={inputClass} />
            </Field>
            <Field label="Time (IST)">
              <input type="time" value={interview.time} onChange={(e) => setInterview({ ...interview, time: e.target.value })} className={inputClass} />
            </Field>
            <Field label="Mode">
              <select
                value={interview.mode}
                onChange={(e) => setInterview({ ...interview, mode: e.target.value as InterviewDetails["mode"] })}
                className={inputClass}
              >
                <option>Video call</option>
                <option>In person</option>
                <option>Phone call</option>
              </select>
            </Field>
            <Field label={interview.mode === "Video call" ? "Meeting link" : interview.mode === "Phone call" ? "Phone number" : "Venue"}>
              <input
                value={interview.location}
                placeholder={interview.mode === "Video call" ? "https://meet.google.com/..." : interview.mode === "In person" ? "Prowexa office, Balewadi, Pune" : ""}
                onChange={(e) => setInterview({ ...interview, location: e.target.value })}
                className={inputClass}
              />
            </Field>
            {entity === "application" && (
              <>
                <Field label="Round">
                  <input value={interview.round} onChange={(e) => setInterview({ ...interview, round: e.target.value })} className={inputClass} />
                </Field>
                <Field label="Interviewer (optional)">
                  <input value={interview.interviewer} onChange={(e) => setInterview({ ...interview, interviewer: e.target.value })} className={inputClass} />
                </Field>
              </>
            )}
            <Field label="Duration">
              <input value={interview.duration} onChange={(e) => setInterview({ ...interview, duration: e.target.value })} className={inputClass} />
            </Field>
          </div>
        )}

        {template.needs === "offer" && (
          <div className="grid gap-3 rounded-xl border border-border bg-surface/60 p-4 sm:grid-cols-2">
            <Field label="Joining date (optional)">
              <input type="date" value={offer.joiningDate} onChange={(e) => setOffer({ ...offer, joiningDate: e.target.value })} className={inputClass} />
            </Field>
            <Field label="Next steps (optional)" className="sm:col-span-2">
              <textarea
                rows={2}
                value={offer.nextSteps}
                placeholder="Our HR team will share the formal offer letter with compensation details shortly."
                onChange={(e) => setOffer({ ...offer, nextSteps: e.target.value })}
                className={`${inputClass} resize-none`}
              />
            </Field>
          </div>
        )}

        <Field label="Subject">
          <input
            value={subject}
            onChange={(e) => {
              setSubject(e.target.value);
              setEdited(true);
            }}
            className={inputClass}
          />
        </Field>
        <Field label="Message" hint="Plain text. Blank line = new paragraph, lines starting with '- ' become a list, links are clickable.">
          <textarea
            rows={12}
            value={body}
            onChange={(e) => {
              setBody(e.target.value);
              setEdited(true);
            }}
            className={`${inputClass} font-sans leading-relaxed`}
          />
        </Field>
        {edited && (
          <button type="button" onClick={() => setEdited(false)} className="-mt-2 justify-self-start text-xs font-semibold text-brand hover:underline">
            Reset to template text
          </button>
        )}

        <div className="flex flex-col gap-3 border-t border-border pt-4 sm:flex-row sm:items-center sm:justify-between">
          {template.status ? (
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={updateStatus} onChange={(e) => setUpdateStatus(e.target.checked)} className="h-4 w-4 accent-[var(--color-brand,#7c3aed)]" />
              Also mark as <strong>{statusLabels[template.status] || template.status}</strong>
            </label>
          ) : (
            <span />
          )}
          <button
            type="button"
            onClick={send}
            disabled={sending}
            className="inline-flex items-center justify-center gap-2 rounded-full bg-gradient-brand px-6 py-2.5 text-sm font-semibold text-primary-foreground shadow-glow transition hover:opacity-90 disabled:opacity-50"
          >
            {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
            {sending ? "Sending..." : "Send email"}
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

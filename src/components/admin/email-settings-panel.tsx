import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Loader2, Save, Send } from "lucide-react";
import { apiFetch, jsonBody } from "@/lib/http";
import { triggerEmailNotification } from "@/lib/email-service";
import { Field, inputClass } from "./shared";

interface Identity {
  senderName: string;
  senderEmail: string;
  signatureName: string;
  signatureDesignation: string;
}
interface MailSettings {
  logoUrl: string;
  companyAddress: string;
  companyPhone: string;
  notifyEmails: string;
  hr: Identity;
  business: Identity;
}

function IdentityFields({ title, help, value, onChange }: { title: string; help: string; value: Identity; onChange: (v: Identity) => void }) {
  const set = (key: keyof Identity) => (e: { target: { value: string } }) => onChange({ ...value, [key]: e.target.value });
  return (
    <div className="rounded-2xl border border-border bg-card p-5 shadow-card">
      <h3 className="font-bold">{title}</h3>
      <p className="mb-4 text-xs text-muted-foreground">{help}</p>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Sender name">
          <input value={value.senderName} onChange={set("senderName")} className={inputClass} />
        </Field>
        <Field label="Sender email" hint="Must be your SMTP login or an alias allowed to send from it.">
          <input type="email" value={value.senderEmail} onChange={set("senderEmail")} className={inputClass} />
        </Field>
        <Field label="Signature name">
          <input value={value.signatureName} onChange={set("signatureName")} className={inputClass} />
        </Field>
        <Field label="Signature designation">
          <input value={value.signatureDesignation} onChange={set("signatureDesignation")} className={inputClass} />
        </Field>
      </div>
    </div>
  );
}

export function EmailSettingsPanel() {
  const [settings, setSettings] = useState<MailSettings | null>(null);
  const [saving, setSaving] = useState(false);
  const [testTo, setTestTo] = useState("");

  useEffect(() => {
    apiFetch<MailSettings>("/api/settings").then((r) => {
      if (r.success && r.data) setSettings(r.data);
      else toast.error(r.error || "Could not load email settings.");
    });
  }, []);

  async function save(e: FormEvent) {
    e.preventDefault();
    if (!settings) return;
    setSaving(true);
    const result = await apiFetch<MailSettings>("/api/settings", { method: "PUT", body: jsonBody(settings) });
    setSaving(false);
    if (!result.success || !result.data) return toast.error(result.error || "Could not save.");
    setSettings(result.data);
    toast.success("Email settings saved. All new emails use them.");
  }

  async function sendTest(type: "job_application" | "contact") {
    if (!testTo) return toast.error("Enter an email address for the test.");
    const result = await triggerEmailNotification({
      type,
      recipientEmail: testTo,
      recipientName: "Test Recipient",
      details: { role: "Senior Full Stack Engineer", service: "Custom Software Development", message: "This is a test email from the Prowexa admin panel." },
    });
    if (result.success) toast.success(`Test email sent to ${testTo}`);
    else toast.error(result.message || "Test email failed.");
  }

  if (!settings) return <div className="mt-8 h-40 animate-pulse rounded-2xl bg-surface" />;

  return (
    <form onSubmit={save} className="mt-8 space-y-5 animate-fade-in">
      <div>
        <h2 className="text-xl font-bold">Email settings</h2>
        <p className="text-xs text-muted-foreground">Who emails come from, the signature at the bottom, and who gets notified about new submissions. Saved on the server.</p>
      </div>

      <IdentityFields
        title="Hiring emails (HR)"
        help="Used for application confirmations, interview invites, offers and rejections."
        value={settings.hr}
        onChange={(hr) => setSettings({ ...settings, hr })}
      />
      <IdentityFields
        title="Business emails"
        help="Used for inquiry confirmations, replies to leads, and admin sign-in codes."
        value={settings.business}
        onChange={(business) => setSettings({ ...settings, business })}
      />

      <div className="grid gap-4 rounded-2xl border border-border bg-card p-5 shadow-card sm:grid-cols-2">
        <Field label="Notify these addresses about new submissions" hint="Comma separated. Each new application or inquiry is emailed here with full details." className="sm:col-span-2">
          <input value={settings.notifyEmails} onChange={(e) => setSettings({ ...settings, notifyEmails: e.target.value })} placeholder="hr@prowexa.com, connect@prowexa.com" className={inputClass} />
        </Field>
        <Field label="Company address (signature)">
          <input value={settings.companyAddress} onChange={(e) => setSettings({ ...settings, companyAddress: e.target.value })} className={inputClass} />
        </Field>
        <Field label="Company phone (signature)">
          <input value={settings.companyPhone} onChange={(e) => setSettings({ ...settings, companyPhone: e.target.value })} className={inputClass} />
        </Field>
        <Field label="Logo URL (https)" className="sm:col-span-2">
          <input value={settings.logoUrl} onChange={(e) => setSettings({ ...settings, logoUrl: e.target.value })} className={inputClass} />
        </Field>
      </div>

      <div className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-5 shadow-card md:flex-row md:items-end">
        <Field label="Send a test email to" className="flex-1">
          <input type="email" value={testTo} onChange={(e) => setTestTo(e.target.value)} placeholder="you@example.com" className={inputClass} />
        </Field>
        <div className="flex gap-2">
          <button type="button" onClick={() => sendTest("job_application")} className="inline-flex items-center gap-1.5 rounded-full border border-border px-4 py-2.5 text-xs font-semibold hover:border-brand">
            <Send className="h-3.5 w-3.5" /> Test HR email
          </button>
          <button type="button" onClick={() => sendTest("contact")} className="inline-flex items-center gap-1.5 rounded-full border border-border px-4 py-2.5 text-xs font-semibold hover:border-brand">
            <Send className="h-3.5 w-3.5" /> Test business email
          </button>
        </div>
      </div>

      <button
        type="submit"
        disabled={saving}
        className="inline-flex items-center gap-2 rounded-full bg-gradient-brand px-6 py-3 text-sm font-semibold text-primary-foreground shadow-glow disabled:opacity-50"
      >
        {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} Save settings
      </button>
    </form>
  );
}

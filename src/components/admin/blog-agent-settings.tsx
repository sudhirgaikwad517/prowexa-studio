import { useState, type FormEvent } from "react";
import { Loader2, Save } from "lucide-react";
import { toast } from "sonner";
import { saveAgentSettings, type BlogAgentSettings, type BlogCategory } from "@/lib/blog-agent";
import { Field, inputClass } from "./shared";

const CATEGORIES: { id: BlogCategory; label: string }[] = [
  { id: "dairy", label: "Dairy ERP" },
  { id: "academy", label: "Course & internship" },
  { id: "billing", label: "Custom billing" },
];

export function BlogAgentSettingsForm({ value, onSaved }: { value: BlogAgentSettings; onSaved: (s: BlogAgentSettings) => void }) {
  const [s, setS] = useState(value);
  const [saving, setSaving] = useState(false);
  const set = <K extends keyof BlogAgentSettings>(key: K, v: BlogAgentSettings[K]) => setS({ ...s, [key]: v });
  const setProduct = (c: BlogCategory, key: "label" | "audience" | "facts" | "page", v: string) =>
    setS({ ...s, products: { ...s.products, [c]: { ...s.products[c], [key]: v } } });
  const total = CATEGORIES.reduce((sum, c) => sum + s.mix[c.id], 0);

  async function save(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    const result = await saveAgentSettings(s);
    setSaving(false);
    if (!result.success || !result.data) return toast.error(result.error || "Could not save.");
    setS(result.data);
    onSaved(result.data);
    toast.success("Settings saved. The next draft uses them.");
  }

  return (
    <form onSubmit={save} className="space-y-5 rounded-2xl border border-border bg-card p-5 shadow-card md:p-6">
      <label className="flex cursor-pointer items-center gap-3">
        <input type="checkbox" checked={s.enabled} onChange={(e) => set("enabled", e.target.checked)} className="h-5 w-5 accent-[var(--brand)]" />
        <span>
          <span className="block font-semibold">Write drafts automatically</span>
          <span className="block text-xs text-muted-foreground">When off, drafts are written only with "Write a draft now".</span>
        </span>
      </label>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Field label="Every how many days">
          <input type="number" min={1} max={30} value={s.intervalDays} onChange={(e) => set("intervalDays", Number(e.target.value))} className={inputClass} />
        </Field>
        <Field label="Not before (hour, India)">
          <input type="number" min={0} max={23} value={s.runHour} onChange={(e) => set("runHour", Number(e.target.value))} className={inputClass} />
        </Field>
        <Field label="Monthly budget (USD)" hint="New drafts stop when it is used up.">
          <input type="number" min={1} max={200} value={s.monthlyBudgetUsd} onChange={(e) => set("monthlyBudgetUsd", Number(e.target.value))} className={inputClass} />
        </Field>
        <Field label="Language">
          <select value={s.language} onChange={(e) => set("language", e.target.value as BlogAgentSettings["language"])} className={inputClass}>
            <option>English</option>
            <option>Hinglish</option>
          </select>
        </Field>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Field label="Focus" hint="Pick one product, or follow the mix.">
          <select value={s.focus} onChange={(e) => set("focus", e.target.value as BlogAgentSettings["focus"])} className={inputClass}>
            <option value="mix">Topic mix</option>
            {CATEGORIES.map((c) => <option key={c.id} value={c.id}>Only {c.label}</option>)}
          </select>
        </Field>
        {CATEGORIES.map((c) => (
          <Field key={c.id} label={`${c.label} %`}>
            <input type="number" min={0} max={100} disabled={s.focus !== "mix"} value={s.mix[c.id]} onChange={(e) => set("mix", { ...s.mix, [c.id]: Number(e.target.value) })} className={`${inputClass} disabled:opacity-50`} />
          </Field>
        ))}
      </div>
      {s.focus === "mix" && total !== 100 && <p className="text-xs text-amber-700">The mix adds up to {total}. It still works: shares are taken in proportion.</p>}

      <Field label="Trending keywords (optional)" hint="Copy them from Google Trends, one per line. The agent uses one when it fits, and finds topics itself when this is empty.">
        <textarea rows={4} value={s.trendingKeywords} onChange={(e) => set("trendingKeywords", e.target.value)} placeholder={"milk delivery app\ndairy billing software"} className={inputClass} />
      </Field>

      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Author shown on articles">
          <input value={s.author} onChange={(e) => set("author", e.target.value)} className={inputClass} />
        </Field>
        <Field label="WhatsApp number for demos">
          <input value={s.whatsappNumber} onChange={(e) => set("whatsappNumber", e.target.value)} className={inputClass} />
        </Field>
        <Field label="Price allowed in public" hint="Leave empty to never mention our price.">
          <input value={s.publicPrice} onChange={(e) => set("publicPrice", e.target.value)} className={inputClass} />
        </Field>
      </div>

      {CATEGORIES.map((c) => (
        <details key={c.id} className="rounded-xl border border-border p-4">
          <summary className="cursor-pointer font-semibold">{c.label}: facts the agent may use</summary>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <Field label="Name in articles">
              <input value={s.products[c.id].label} onChange={(e) => setProduct(c.id, "label", e.target.value)} className={inputClass} />
            </Field>
            <Field label="Page to link to">
              <input value={s.products[c.id].page} onChange={(e) => setProduct(c.id, "page", e.target.value)} className={inputClass} />
            </Field>
            <Field label="Readers" className="sm:col-span-2">
              <input value={s.products[c.id].audience} onChange={(e) => setProduct(c.id, "audience", e.target.value)} className={inputClass} />
            </Field>
            <Field label="Facts" hint="One true fact per line. The agent may not say anything else about the product, so more facts make better articles." className="sm:col-span-2">
              <textarea rows={8} value={s.products[c.id].facts} onChange={(e) => setProduct(c.id, "facts", e.target.value)} className={inputClass} />
            </Field>
          </div>
        </details>
      ))}

      <button type="submit" disabled={saving} className="inline-flex items-center gap-2 rounded-full bg-gradient-brand px-6 py-3 text-sm font-semibold text-primary-foreground shadow-glow disabled:opacity-50">
        {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} Save settings
      </button>
    </form>
  );
}

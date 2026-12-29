import { useCallback, useEffect, useState } from "react";
import { AlertTriangle, ArrowLeft, Check, HelpCircle, Loader2, Pencil, Plus, Save, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { agentAction, fetchDraft, type Draft } from "@/lib/blog-agent";
import type { Article } from "@/lib/blog-article";
import { ArticleBody } from "../blog/article-body";
import { CATEGORY_LABELS, DRAFT_STATUS } from "./blog-agent-panel";
import { Field, Pill, formatDate, inputClass } from "./shared";

const secondary = "inline-flex items-center gap-1.5 rounded-full border border-border px-4 py-2.5 text-xs font-semibold hover:border-brand disabled:opacity-50";

export function BlogDraftReview({ id, onClose, onPublished }: { id: string; onClose: () => void; onPublished: () => void }) {
  const [draft, setDraft] = useState<Draft | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const [editing, setEditing] = useState<Article | null>(null);

  const load = useCallback(async () => {
    const result = await fetchDraft(id);
    if (result.success && result.data) setDraft(result.data);
    else setError(result.error || "Could not load the draft.");
  }, [id]);
  useEffect(() => void load(), [load]);

  const rewriting = draft?.status === "rewriting";
  useEffect(() => {
    if (!rewriting) return;
    const timer = setInterval(load, 5000);
    return () => clearInterval(timer);
  }, [rewriting, load]);

  async function act(action: "approve" | "reject" | "changes" | "edit", extra: Record<string, unknown>, message: string) {
    if (!draft) return false;
    setBusy(true);
    const result = await agentAction(action, { id: draft.id, version: draft.version, ...extra });
    if (result.success) toast.success(message);
    else toast.error(result.error || "Action failed.");
    await load();
    setBusy(false);
    return result.success;
  }

  async function cancelRewrite() {
    setBusy(true);
    const result = await agentAction("cancel", { id });
    if (result.success) toast.success("Cancelled. The previous version is kept.");
    else toast.error(result.error || "Could not cancel.");
    await new Promise((r) => setTimeout(r, 800));
    await load();
    setBusy(false);
  }

  async function approve() {
    if (!window.confirm("Publish this article on the website now?")) return;
    if (await act("approve", {}, "Published. The article is live.")) onPublished();
  }

  const back = (
    <button onClick={onClose} className={secondary}>
      <ArrowLeft className="h-3.5 w-3.5" /> All drafts
    </button>
  );
  if (error) return <div className="mt-8 space-y-4">{back}<p className="text-sm">{error}</p></div>;
  if (!draft) return <div className="mt-8 h-40 animate-pulse rounded-2xl bg-surface" />;
  const pending = draft.status === "pending";

  return (
    <div className="mt-8 animate-fade-in space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        {back}
        <div className="flex flex-wrap items-center gap-2">
          <Pill {...DRAFT_STATUS[draft.status]} />
          {pending && !editing && (
            <>
              <button disabled={busy} onClick={() => setEditing(structuredClone(draft.article))} className={secondary}><Pencil className="h-3.5 w-3.5" /> Edit</button>
              <button disabled={busy} onClick={() => window.confirm("Reject this draft?") && act("reject", {}, "Draft rejected.")} className={secondary}><X className="h-3.5 w-3.5" /> Reject</button>
              <button disabled={busy} onClick={approve} className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-50">
                <Check className="h-3.5 w-3.5" /> Approve & publish
              </button>
            </>
          )}
          {draft.blog_live && <a href={`/blogs/${draft.blog_slug}`} target="_blank" rel="noopener noreferrer" className={secondary}>Open live article</a>}
        </div>
      </div>

      {rewriting && (
        <p className="flex items-center gap-2 rounded-xl border border-sky-500/30 bg-sky-500/10 px-4 py-3 text-sm text-sky-800">
          <Loader2 className="h-4 w-4 animate-spin" /> The agent is rewriting this draft with your note. This takes about a minute.
          <button disabled={busy} onClick={cancelRewrite} className="ml-auto font-semibold underline disabled:opacity-50">Cancel</button>
        </p>
      )}

      {!editing && (
        <div className="grid gap-4 lg:grid-cols-2">
          {pending && draft.questions.length > 0 && (
            <div className="rounded-2xl border border-sky-500/30 bg-sky-500/5 p-5">
              <h3 className="flex items-center gap-2 font-bold"><HelpCircle className="h-4 w-4 text-sky-700" /> The agent needs these facts</h3>
              <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm">{draft.questions.map((q) => <li key={q}>{q}</li>)}</ul>
              <p className="mt-3 text-xs text-muted-foreground">Answer in the note below, or add them to the product facts in Settings so every article can use them.</p>
            </div>
          )}
          {pending && draft.warnings.length > 0 && (
            <div className="rounded-2xl border border-amber-500/30 bg-amber-500/5 p-5">
              <h3 className="flex items-center gap-2 font-bold"><AlertTriangle className="h-4 w-4 text-amber-700" /> Check before publishing</h3>
              <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm">{draft.warnings.map((w) => <li key={w}>{w}</li>)}</ul>
            </div>
          )}
        </div>
      )}

      {pending && !editing && (
        <div className="rounded-2xl border border-border bg-card p-5 shadow-card">
          <Field label="Request changes" hint="Say what to change or add, in any language. The agent rewrites the draft and emails you again.">
            <textarea rows={3} value={note} onChange={(e) => setNote(e.target.value)} className={inputClass} />
          </Field>
          <button
            disabled={busy || !note.trim()}
            onClick={async () => (await act("changes", { note }, "The agent is rewriting the draft.")) && setNote("")}
            className={`${secondary} mt-3`}
          >
            Send note and rewrite
          </button>
        </div>
      )}

      {draft.notes.length > 0 && (
        <details className="text-sm">
          <summary className="cursor-pointer font-semibold">Your earlier notes ({draft.notes.length})</summary>
          <ul className="mt-2 space-y-1 text-muted-foreground">{draft.notes.map((n) => <li key={n.at}>{formatDate(n.at, true)}: {n.note}</li>)}</ul>
        </details>
      )}

      {editing ? (
        <ArticleEditor
          value={editing}
          onChange={setEditing}
          busy={busy}
          onCancel={() => setEditing(null)}
          onSave={async () => (await act("edit", { article: editing }, "Draft saved.")) && setEditing(null)}
        />
      ) : (
        <div className="rounded-2xl border border-border bg-background p-6 shadow-card md:p-10">
          <div className="mb-8 rounded-xl bg-surface p-4 text-xs text-muted-foreground">
            <div><strong>Preview, not public.</strong> {CATEGORY_LABELS[draft.category]} · version {draft.version}</div>
            <div className="mt-1">Target search: {draft.search_query}</div>
            <div className="mt-1 break-all">Address: www.prowexa.com/blogs/{draft.article.slug}</div>
          </div>
          <article className="mx-auto max-w-3xl">
            <h1 className="text-3xl font-extrabold leading-tight tracking-tight md:text-4xl">{draft.article.title}</h1>
            <p className="mb-10 mt-4 text-lg leading-relaxed text-muted-foreground">{draft.article.description}</p>
            <ArticleBody article={draft.article} cta={draft.cta} />
          </article>
        </div>
      )}
    </div>
  );
}

function ArticleEditor({ value, onChange, onSave, onCancel, busy }: { value: Article; onChange: (a: Article) => void; onSave: () => void; onCancel: () => void; busy: boolean }) {
  const set = <K extends keyof Article>(key: K, v: Article[K]) => onChange({ ...value, [key]: v });
  type ListKey = "sections" | "faq" | "sources";
  const update = (key: ListKey, i: number, patch: Record<string, string>) =>
    onChange({ ...value, [key]: (value[key] as object[]).map((x, j) => (j === i ? { ...x, ...patch } : x)) });
  const remove = (key: ListKey, i: number) => onChange({ ...value, [key]: (value[key] as object[]).filter((_, j) => j !== i) });
  const add = (key: ListKey, item: object) => onChange({ ...value, [key]: [...value[key], item] });

  const group = (key: ListKey, title: string, a: string, b: string, blank: object, rows: number) => (
    <div className="space-y-4">
      <h3 className="font-bold">{title}</h3>
      {(value[key] as unknown as Record<string, string>[]).map((item, i) => (
        <div key={i} className="space-y-2 rounded-xl border border-border p-4">
          <div className="flex gap-2">
            <input aria-label={a} value={item[a]} onChange={(e) => update(key, i, { [a]: e.target.value })} className={`${inputClass} font-semibold`} />
            <button type="button" aria-label="Remove" onClick={() => remove(key, i)} className="p-2 text-muted-foreground hover:text-rose-500"><Trash2 className="h-4 w-4" /></button>
          </div>
          <textarea aria-label={b} rows={rows} value={item[b]} onChange={(e) => update(key, i, { [b]: e.target.value })} className={inputClass} />
        </div>
      ))}
      <button type="button" onClick={() => add(key, blank)} className={secondary}><Plus className="h-3.5 w-3.5" /> Add</button>
    </div>
  );

  return (
    <div className="space-y-6 rounded-2xl border border-border bg-card p-5 shadow-card md:p-8">
      <p className="text-xs text-muted-foreground">Formatting: **bold**, [text](https://link), lines starting with "- " for bullets or "1. " for steps. An empty line starts a new paragraph.</p>
      <Field label={`Title (${value.title.length} characters)`}><input value={value.title} onChange={(e) => set("title", e.target.value)} className={inputClass} /></Field>
      <Field label="Address (slug)"><input value={value.slug} onChange={(e) => set("slug", e.target.value)} className={inputClass} /></Field>
      <Field label={`Search description (${value.description.length} characters, best 120 to 155)`}><textarea rows={2} value={value.description} onChange={(e) => set("description", e.target.value)} className={inputClass} /></Field>
      <Field label="Short answer"><textarea rows={4} value={value.directAnswer} onChange={(e) => set("directAnswer", e.target.value)} className={inputClass} /></Field>
      {group("sections", "Sections", "heading", "body", { heading: "", body: "" }, 8)}
      {group("faq", "Questions and answers", "question", "answer", { question: "", answer: "" }, 3)}
      {group("sources", "Sources", "title", "url", { title: "", url: "" }, 1)}
      <div className="flex gap-2">
        <button type="button" disabled={busy} onClick={onSave} className="inline-flex items-center gap-2 rounded-full bg-gradient-brand px-6 py-2.5 text-xs font-semibold text-primary-foreground shadow-glow disabled:opacity-50"><Save className="h-3.5 w-3.5" /> Save draft</button>
        <button type="button" disabled={busy} onClick={onCancel} className={secondary}>Cancel</button>
      </div>
    </div>
  );
}

import { useCallback, useEffect, useState } from "react";
import { AlertTriangle, Bot, ChevronRight, ExternalLink, Loader2, Settings2, Sparkles, X } from "lucide-react";
import { toast } from "sonner";
import { agentAction, fetchAgent, type AgentOverview, type DraftStatus } from "@/lib/blog-agent";
import { BlogAgentSettingsForm } from "./blog-agent-settings";
import { BlogDraftReview } from "./blog-draft-review";
import { Pill, formatDate, timeAgo } from "./shared";

export const CATEGORY_LABELS: Record<string, string> = { dairy: "Dairy ERP", academy: "Course & internship", billing: "Custom billing" };

export const DRAFT_STATUS: Record<DraftStatus, { label: string; tone: string }> = {
  pending: { label: "Waiting for you", tone: "bg-amber-500/10 text-amber-700 border-amber-500/20" },
  rewriting: { label: "Rewriting", tone: "bg-sky-500/10 text-sky-700 border-sky-500/20" },
  approved: { label: "Approved", tone: "bg-emerald-500/10 text-emerald-700 border-emerald-500/20" },
  rejected: { label: "Rejected", tone: "bg-zinc-500/10 text-zinc-600 border-zinc-500/20" },
};
const RUN_TONE: Record<string, string> = {
  running: "bg-sky-500/10 text-sky-700 border-sky-500/20",
  succeeded: "bg-emerald-500/10 text-emerald-700 border-emerald-500/20",
  skipped: "bg-amber-500/10 text-amber-700 border-amber-500/20",
  cancelled: "bg-zinc-500/10 text-zinc-600 border-zinc-500/20",
  failed: "bg-rose-500/10 text-rose-700 border-rose-500/20",
};

function setDraftInUrl(id: string | null) {
  const url = new URL(window.location.href);
  url.searchParams.set("tab", "blog_agent");
  if (id) url.searchParams.set("draft", id);
  else url.searchParams.delete("draft");
  window.history.replaceState(window.history.state, "", url);
}

export function BlogAgentPanel({ onPublished }: { onPublished: () => void }) {
  const [data, setData] = useState<AgentOverview | null>(null);
  const [error, setError] = useState("");
  const [draftId, setDraftId] = useState<string | null>(() => new URLSearchParams(window.location.search).get("draft"));
  const [showSettings, setShowSettings] = useState(false);
  const [starting, setStarting] = useState(false);

  const load = useCallback(async () => {
    const result = await fetchAgent();
    if (result.success && result.data) {
      setData(result.data);
      setError("");
    } else setError(result.error || "Could not load the blog agent.");
  }, []);
  useEffect(() => void load(), [load]);

  const [cancelling, setCancelling] = useState(false);
  const activeRun = data?.runs.find((r) => r.status === "running");
  const running = Boolean(activeRun);
  useEffect(() => {
    if (!running) return;
    const timer = setInterval(load, 6000);
    return () => clearInterval(timer);
  }, [running, load]);

  const open = (id: string | null) => {
    setDraftId(id);
    setDraftInUrl(id);
    if (!id) load();
  };

  async function cancel() {
    if (!activeRun) return;
    setCancelling(true);
    const result = await agentAction("cancel", { id: activeRun.id });
    if (result.success) toast.success("Cancelled. No draft will be created from this run.");
    else toast.error(result.error || "Could not cancel.");
    // The run is marked cancelled a moment after its request to Claude stops.
    await new Promise((r) => setTimeout(r, 800));
    await load();
    setCancelling(false);
  }

  async function run() {
    if (!window.confirm("Write a new draft now? It usually costs about $0.30 and takes 1 to 2 minutes.")) return;
    setStarting(true);
    const result = await agentAction("run");
    if (result.success) toast.success("The agent started. A draft takes a few minutes; you will also get an email.");
    else toast.error(result.error || "Could not start.");
    await load();
    setStarting(false);
  }

  if (draftId) return <BlogDraftReview id={draftId} onClose={() => open(null)} onPublished={onPublished} />;
  if (error) return <p className="mt-8 rounded-2xl border border-border bg-card p-6 text-sm">{error}</p>;
  if (!data) return <div className="mt-8 h-40 animate-pulse rounded-2xl bg-surface" />;

  const { settings } = data;
  const problems = [
    !data.apiKeySet && "ANTHROPIC_API_KEY is not set on the server, so the agent cannot write.",
    !data.emailSet && "SMTP_PASS is not set on the server, so you will not get emails.",
  ].filter(Boolean) as string[];
  const stats = [
    { label: "Schedule", value: settings.enabled ? `Every ${settings.intervalDays} day${settings.intervalDays > 1 ? "s" : ""}` : "Off" },
    { label: "Focus", value: settings.focus === "mix" ? "Topic mix" : CATEGORY_LABELS[settings.focus] },
    { label: "Waiting for review", value: String(data.drafts.filter((d) => d.status === "pending").length) },
    { label: "Spent this month", value: `$${data.monthCostUsd.toFixed(2)} of $${settings.monthlyBudgetUsd}` },
  ];

  return (
    <div className="mt-8 space-y-6 animate-fade-in">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="flex items-center gap-2 text-xl font-bold"><Bot className="h-5 w-5 text-brand" /> Blog Agent</h2>
          <p className="text-xs text-muted-foreground">It researches and writes drafts. Nothing goes live until you approve it here. Model: {data.model}</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => setShowSettings(!showSettings)} className="inline-flex items-center gap-1.5 rounded-full border border-border px-4 py-2.5 text-xs font-semibold hover:border-brand">
            <Settings2 className="h-3.5 w-3.5" /> {showSettings ? "Hide settings" : "Settings"}
          </button>
          {activeRun && activeRun.trigger !== "dry-run" && (
            <button onClick={cancel} disabled={cancelling} className="inline-flex items-center gap-1.5 rounded-full border border-rose-500/40 px-4 py-2.5 text-xs font-semibold text-rose-700 hover:bg-rose-500/10 disabled:opacity-50">
              <X className="h-3.5 w-3.5" /> {cancelling ? "Cancelling..." : "Cancel"}
            </button>
          )}
          <button
            onClick={run}
            disabled={starting || running || !data.apiKeySet}
            className="inline-flex items-center gap-1.5 rounded-full bg-gradient-brand px-5 py-2.5 text-xs font-semibold text-primary-foreground shadow-glow disabled:opacity-50"
          >
            {starting || running ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
            {running ? "Working..." : "Write a draft now"}
          </button>
        </div>
      </div>

      {problems.map((p) => (
        <p key={p} className="flex items-center gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-800">
          <AlertTriangle className="h-4 w-4 flex-none" /> {p}
        </p>
      ))}

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label} className="rounded-2xl border border-border bg-card p-4 shadow-card">
            <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{s.label}</div>
            <div className="mt-1 text-lg font-bold">{s.value}</div>
          </div>
        ))}
      </div>

      {showSettings && <BlogAgentSettingsForm value={settings} onSaved={(s) => setData({ ...data, settings: s })} />}

      <section>
        <h3 className="mb-3 font-bold">Drafts and articles</h3>
        {data.drafts.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">No drafts yet.</p>
        ) : (
          <div className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card shadow-card">
            {data.drafts.map((d) => (
              <div key={d.id} className="flex items-center gap-3 px-5 py-4 hover:bg-surface/50">
                <button onClick={() => open(d.id)} className="flex min-w-0 flex-1 items-center gap-3 text-left">
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold">{d.title}</span>
                    <span className="mt-1 block text-xs text-muted-foreground">
                      {CATEGORY_LABELS[d.category]} · {timeAgo(d.created_at)} · ${d.cost.toFixed(2)}
                      {d.status === "pending" && d.questions > 0 && ` · ${d.questions} question(s) for you`}
                      {d.status === "approved" && ` · ${d.views} views · ${d.clicks} button clicks · ${d.leads} form leads`}
                    </span>
                  </span>
                  <Pill {...(d.status === "approved" && !d.blog_live ? { label: d.blog_slug ? "Unpublished" : "Deleted", tone: DRAFT_STATUS.rejected.tone } : DRAFT_STATUS[d.status])} />
                  <ChevronRight className="h-4 w-4 flex-none text-muted-foreground" />
                </button>
                {d.blog_live && (
                  <a href={`/blogs/${d.blog_slug}`} target="_blank" rel="noopener noreferrer" aria-label="Open live article" className="p-1 text-muted-foreground hover:text-brand">
                    <ExternalLink className="h-4 w-4" />
                  </a>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {data.runs.length > 0 && (
        <section>
          <h3 className="mb-3 font-bold">Recent runs</h3>
          <div className="overflow-x-auto rounded-2xl border border-border bg-card shadow-card">
            <table className="w-full min-w-[720px] text-left text-xs">
              <thead className="bg-surface text-muted-foreground">
                <tr>{["Started", "Type", "Result", "Details", "Tokens in / out", "Searches", "Cost"].map((h) => <th key={h} className="px-4 py-3 font-semibold">{h}</th>)}</tr>
              </thead>
              <tbody>
                {data.runs.map((r) => (
                  <tr key={r.id} className="border-t border-border align-top">
                    <td className="whitespace-nowrap px-4 py-3">{formatDate(r.started_at, true)}</td>
                    <td className="px-4 py-3">{r.trigger}</td>
                    <td className="px-4 py-3"><Pill label={r.status} tone={RUN_TONE[r.status]} /></td>
                    <td className="max-w-sm px-4 py-3">{r.message || "In progress"}</td>
                    <td className="whitespace-nowrap px-4 py-3 tabular-nums">{r.input_tokens.toLocaleString("en-IN")} / {r.output_tokens.toLocaleString("en-IN")}</td>
                    <td className="px-4 py-3 tabular-nums">{r.searches}</td>
                    <td className="px-4 py-3 tabular-nums">${r.cost.toFixed(3)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}

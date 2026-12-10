import type { ReactNode } from "react";
import { CircleDot, Mail, MessageSquareText, Pencil, Star, UserPlus } from "lucide-react";
import type { ActivityEntry } from "@/lib/hiring";

export const inputClass =
  "w-full rounded-xl border border-border bg-surface px-3.5 py-2.5 text-sm outline-none transition focus:border-brand";

export function Field({ label, children, hint, className = "" }: { label: string; children: ReactNode; hint?: string; className?: string }) {
  return (
    <label className={`block ${className}`}>
      <span className="mb-1 block text-xs font-semibold uppercase tracking-wider text-muted-foreground">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-[11px] text-muted-foreground">{hint}</span>}
    </label>
  );
}

export function Pill({ label, tone }: { label: string; tone: string }) {
  return <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${tone}`}>{label}</span>;
}

export function formatDate(value: string | null | undefined, withTime = false) {
  if (!value) return "";
  const d = new Date(value);
  return withTime
    ? d.toLocaleString("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" })
    : d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

export function timeAgo(value: string) {
  const s = Math.max(0, (Date.now() - new Date(value).getTime()) / 1000);
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  if (s < 86400 * 30) return `${Math.floor(s / 86400)}d ago`;
  return formatDate(value);
}

export function Stars({ value, onChange }: { value: number | null; onChange?: (v: number | null) => void }) {
  return (
    <div className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          disabled={!onChange}
          onClick={() => onChange?.(value === n ? null : n)}
          className="p-0.5 disabled:cursor-default"
          aria-label={`Rate ${n} of 5`}
        >
          <Star className={`h-4 w-4 ${value && n <= value ? "fill-amber-400 text-amber-400" : "text-muted-foreground/40"}`} />
        </button>
      ))}
    </div>
  );
}

const KIND_ICON: Record<string, typeof Mail> = {
  created: UserPlus,
  email: Mail,
  status: CircleDot,
  note: Pencil,
  rating: Star,
};

export function Timeline({ entries }: { entries: ActivityEntry[] }) {
  if (!entries.length) return <p className="text-sm text-muted-foreground">No activity yet.</p>;
  return (
    <ol className="space-y-4">
      {entries.map((e) => {
        const Icon = KIND_ICON[e.kind] || MessageSquareText;
        return (
          <li key={e.id} className="flex gap-3">
            <span className="mt-0.5 flex h-7 w-7 flex-none items-center justify-center rounded-full bg-brand/10 text-brand">
              <Icon className="h-3.5 w-3.5" />
            </span>
            <div className="min-w-0 flex-1">
              <div className="text-sm font-medium">{e.summary}</div>
              <div className="text-xs text-muted-foreground">
                {formatDate(e.created_at, true)}
                {e.actor && e.actor !== "system" ? ` · ${e.actor}` : e.actor === "system" ? " · automatic" : ""}
              </div>
              {e.kind === "email" && e.detail?.body && (
                <details className="mt-1.5">
                  <summary className="cursor-pointer text-xs font-semibold text-brand">View email</summary>
                  <pre className="mt-2 whitespace-pre-wrap rounded-lg border border-border bg-surface p-3 font-sans text-xs leading-relaxed">
                    {e.detail.body}
                  </pre>
                </details>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}

/** Download rows as a CSV file (opens in Excel / Google Sheets). */
export function downloadCsv(filename: string, rows: (string | number | null | undefined)[][]) {
  const csv = rows
    .map((r) => r.map((v) => `"${String(v ?? "").replace(/"/g, '""')}"`).join(","))
    .join("\r\n");
  const blob = new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

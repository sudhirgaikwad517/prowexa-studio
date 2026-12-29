import type { BlogAgentSettings, BlogCategory } from "../../config/blog-agent";
import type { Article, BlogCta } from "./blog-article";
import { apiFetch, jsonBody } from "./http";

export type { BlogAgentSettings, BlogCategory };
export type DraftStatus = "pending" | "rewriting" | "approved" | "rejected";

export interface DraftSummary {
  id: string;
  status: DraftStatus;
  category: BlogCategory;
  search_query: string;
  title: string;
  version: number;
  questions: number;
  warnings: number;
  cost: number;
  views: number;
  clicks: number;
  leads: number;
  blog_slug: string | null;
  blog_live: boolean | null;
  created_at: string;
  decided_at: string | null;
}
export interface Draft extends Omit<DraftSummary, "questions" | "warnings" | "cost" | "views" | "clicks" | "leads"> {
  article: Article;
  questions: string[];
  warnings: string[];
  notes: { note: string; by: string; at: string }[];
  cta: BlogCta | null;
}
export interface AgentRun {
  id: string;
  trigger: "schedule" | "manual" | "rewrite" | "dry-run";
  status: "running" | "succeeded" | "skipped" | "failed" | "cancelled";
  category: string;
  model: string;
  input_tokens: number;
  output_tokens: number;
  searches: number;
  cost: number;
  message: string | null;
  started_at: string;
}
export interface AgentOverview {
  settings: BlogAgentSettings;
  drafts: DraftSummary[];
  runs: AgentRun[];
  monthCostUsd: number;
  model: string;
  apiKeySet: boolean;
  emailSet: boolean;
}

const URL = "/api/blog-agent";
export const fetchAgent = () => apiFetch<AgentOverview>(URL);
export const fetchDraft = (id: string) => apiFetch<Draft>(`${URL}?draft=${encodeURIComponent(id)}`);
export const saveAgentSettings = (settings: BlogAgentSettings) =>
  apiFetch<BlogAgentSettings>(URL, { method: "PUT", body: jsonBody(settings) });
export const agentAction = <T = unknown>(action: "run" | "cancel" | "approve" | "reject" | "changes" | "edit", data: Record<string, unknown> = {}) =>
  apiFetch<T>(URL, { method: "POST", body: jsonBody({ action, ...data }) });

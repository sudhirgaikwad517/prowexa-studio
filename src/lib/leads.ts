import type { LeadSubmissionData } from "./api";
import { apiFetch, jsonBody } from "./http";

export const LEAD_STATUSES = [
  { value: "new", label: "New", tone: "bg-sky-500/10 text-sky-700 border-sky-500/20" },
  { value: "contacted", label: "Contacted", tone: "bg-indigo-500/10 text-indigo-700 border-indigo-500/20" },
  { value: "qualified", label: "Qualified", tone: "bg-violet-500/10 text-violet-700 border-violet-500/20" },
  { value: "proposal", label: "Proposal sent", tone: "bg-amber-500/10 text-amber-700 border-amber-500/20" },
  { value: "won", label: "Won", tone: "bg-emerald-500/10 text-emerald-700 border-emerald-500/20" },
  { value: "lost", label: "Lost", tone: "bg-rose-500/10 text-rose-700 border-rose-500/20" },
  { value: "archived", label: "Archived", tone: "bg-zinc-500/10 text-zinc-600 border-zinc-500/20" },
] as const;

export type LeadStatus = (typeof LEAD_STATUSES)[number]["value"];

export interface LeadRecord extends LeadSubmissionData {
  id: string;
  phone?: string;
  status: LeadStatus;
  notes: string;
  created_at: string;
  updated_at?: string;
}

export async function fetchAllLeadsAdmin(): Promise<LeadRecord[]> {
  const result = await apiFetch<LeadRecord[]>("/api/admin?resource=leads");
  return result.data || [];
}

export async function updateLead(id: string, patch: { status?: LeadStatus; notes?: string }) {
  return apiFetch(`/api/admin?resource=leads&id=${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: jsonBody(patch),
  });
}

export async function deleteLead(id: string) {
  return apiFetch(`/api/admin?resource=leads&id=${encodeURIComponent(id)}`, { method: "DELETE" });
}

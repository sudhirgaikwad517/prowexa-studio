import { apiFetch, jsonBody } from "./http";

export interface Job {
  id: string;
  slug: string;
  title: string;
  department: string;
  location: string;
  employment_type: string;
  experience: string | null;
  salary_range: string | null;
  summary: string;
  description: string;
  responsibilities: string[];
  requirements: string[];
  is_open?: boolean;
  sort_order?: number;
  application_count?: number;
  new_count?: number;
  created_at: string;
}

export const APPLICATION_STATUSES = [
  { value: "new", label: "New", tone: "bg-sky-500/10 text-sky-700 border-sky-500/20" },
  { value: "screening", label: "Screening", tone: "bg-indigo-500/10 text-indigo-700 border-indigo-500/20" },
  { value: "shortlisted", label: "Shortlisted", tone: "bg-violet-500/10 text-violet-700 border-violet-500/20" },
  { value: "interview", label: "Interview", tone: "bg-amber-500/10 text-amber-700 border-amber-500/20" },
  { value: "on_hold", label: "On hold", tone: "bg-slate-500/10 text-slate-700 border-slate-500/20" },
  { value: "offered", label: "Offered", tone: "bg-teal-500/10 text-teal-700 border-teal-500/20" },
  { value: "hired", label: "Hired", tone: "bg-emerald-500/10 text-emerald-700 border-emerald-500/20" },
  { value: "rejected", label: "Rejected", tone: "bg-rose-500/10 text-rose-700 border-rose-500/20" },
  { value: "withdrawn", label: "Withdrawn", tone: "bg-zinc-500/10 text-zinc-600 border-zinc-500/20" },
] as const;

export type ApplicationStatus = (typeof APPLICATION_STATUSES)[number]["value"];

export interface ActivityEntry {
  id: string;
  kind: string;
  summary: string;
  detail: Record<string, any>;
  actor: string | null;
  created_at: string;
}

export interface Application {
  id: string;
  job_id: string | null;
  job_title: string;
  name: string;
  email: string;
  phone: string | null;
  experience: string | null;
  current_company: string | null;
  current_location: string | null;
  notice_period: string | null;
  expected_ctc: string | null;
  portfolio_url: string | null;
  cover_note: string | null;
  status: ApplicationStatus;
  rating: number | null;
  notes: string;
  interview_at: string | null;
  interview_mode: string | null;
  interview_location: string | null;
  resume_filename: string | null;
  resume_size: number | null;
  created_at: string;
  updated_at: string;
  activity?: ActivityEntry[];
}

export interface ApplicationSubmission {
  job_id?: string;
  job_title: string;
  name: string;
  email: string;
  phone: string;
  experience: string;
  current_company?: string;
  current_location?: string;
  notice_period?: string;
  expected_ctc?: string;
  portfolio_url?: string;
  cover_note?: string;
  resume?: { name: string; data: string } | null;
  website?: string;
}

// Public
export async function fetchOpenJobs(): Promise<Job[] | null> {
  const result = await apiFetch<Job[]>("/api/jobs");
  return result.success ? result.data || [] : null;
}

/** One open position by its URL slug; null when closed or unknown. */
export async function fetchOpenJob(slug: string): Promise<Job | null> {
  const result = await apiFetch<Job>(`/api/jobs?slug=${encodeURIComponent(slug)}`);
  return result.success ? result.data || null : null;
}

export async function submitApplication(data: ApplicationSubmission) {
  return apiFetch<{ id: string }>("/api/applications", { method: "POST", body: jsonBody(data) });
}

// Admin: openings
export async function fetchJobsAdmin(): Promise<Job[]> {
  const result = await apiFetch<Job[]>("/api/hiring?resource=jobs");
  return result.data || [];
}

export async function saveJob(job: Omit<Partial<Job>, "responsibilities" | "requirements"> & { responsibilities?: string[] | string; requirements?: string[] | string }) {
  return apiFetch<Job>("/api/hiring?resource=jobs", { method: "POST", body: jsonBody(job) });
}

export async function setJobOpen(id: string, is_open: boolean) {
  return apiFetch(`/api/hiring?resource=jobs&id=${id}`, { method: "PATCH", body: jsonBody({ is_open }) });
}

export async function deleteJob(id: string) {
  return apiFetch(`/api/hiring?resource=jobs&id=${id}`, { method: "DELETE" });
}

// Admin: applications
export async function fetchApplicationsAdmin(): Promise<Application[]> {
  const result = await apiFetch<Application[]>("/api/hiring?resource=applications");
  return result.data || [];
}

export async function fetchApplication(id: string) {
  return apiFetch<Application>(`/api/hiring?resource=applications&id=${id}`);
}

export async function updateApplication(id: string, patch: { status?: ApplicationStatus; notes?: string; rating?: number | null }) {
  return apiFetch(`/api/hiring?resource=applications&id=${id}`, { method: "PATCH", body: jsonBody(patch) });
}

export async function deleteApplication(id: string) {
  return apiFetch(`/api/hiring?resource=applications&id=${id}`, { method: "DELETE" });
}

export const resumeUrl = (id: string, download = false) =>
  `/api/hiring?resource=resume&id=${id}${download ? "&download=1" : ""}`;

// Admin: emails to candidates and leads
export interface OutreachRequest {
  entity: "application" | "lead";
  id: string;
  subject: string;
  body: string;
  template?: string;
  status?: string;
  interview?: { at: string; mode: string; location: string };
}

export async function sendOutreach(data: OutreachRequest) {
  return apiFetch<never>("/api/outreach", { method: "POST", body: jsonBody(data) });
}

export async function fetchActivity(entity: "application" | "lead", id: string): Promise<ActivityEntry[]> {
  const result = await apiFetch<ActivityEntry[]>(`/api/outreach?entity=${entity}&id=${id}`);
  return result.data || [];
}

/** Read a File as base64 (without the data: prefix). */
export function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).replace(/^data:[^,]*,/, ""));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

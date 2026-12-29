import { toast } from "sonner";
import { trackContactFormSubmit } from "./gtag";
import { apiFetch, jsonBody } from "./http";
import { getLeadSource } from "./lead-source";

export interface LeadSubmissionData {
  name: string;
  email: string;
  phone?: string;
  company?: string;
  service: string;
  budget?: string;
  message: string;
  /** Page that led to the enquiry; filled in automatically. */
  source?: string;
  /** Honeypot: must stay empty. */
  website?: string;
}

// Saves the inquiry in Postgres via /api/leads; the server also sends the acknowledgement email.
export async function submitLead(data: LeadSubmissionData): Promise<{ success: boolean; data?: any; error?: string }> {
  trackContactFormSubmit(data.service);

  const result = await apiFetch("/api/leads", { method: "POST", body: jsonBody({ source: getLeadSource(), ...data }) });
  if (result.success) {
    toast.success("Thank you! Your inquiry has been submitted.");
    return { success: true, data: result.data };
  }

  const error = result.error || "Could not submit your inquiry.";
  toast.error(`${error} You can also email us at info@prowexa.com.`);
  return { success: false, error };
}

// Remembers, for this browser tab only, which article or product page a visitor came through,
// so an enquiry can be credited to it.
const KEY = "prowexa_lead_source";

export function setLeadSource(path: string) {
  try {
    sessionStorage.setItem(KEY, path);
  } catch {
    // Storage can be blocked; the enquiry still works without a source.
  }
}

export function getLeadSource(): string | undefined {
  try {
    return sessionStorage.getItem(KEY) || undefined;
  } catch {
    return undefined;
  }
}

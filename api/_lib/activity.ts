import { query } from "./db.js";

export type EntityType = "application" | "lead";

export const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const APPLICATION_STATUSES = [
  "new",
  "screening",
  "shortlisted",
  "interview",
  "on_hold",
  "offered",
  "hired",
  "rejected",
  "withdrawn",
] as const;

export const LEAD_STATUSES = ["new", "contacted", "qualified", "proposal", "won", "lost", "archived"] as const;

/** Append an entry to the timeline shown in the admin panel. Never throws. */
export async function logActivity(
  entityType: EntityType,
  entityId: string,
  kind: string,
  summary: string,
  detail: Record<string, unknown> = {},
  actor: string | null = null,
) {
  try {
    await query(
      "INSERT INTO activity (entity_type, entity_id, kind, summary, detail, actor) VALUES ($1, $2, $3, $4, $5, $6)",
      [entityType, entityId, kind, summary.slice(0, 500), JSON.stringify(detail), actor],
    );
  } catch (err: any) {
    console.error("[activity] could not log:", err?.message);
  }
}

export async function getActivity(entityType: EntityType, entityId: string) {
  return query(
    "SELECT id, kind, summary, detail, actor, created_at FROM activity WHERE entity_type = $1 AND entity_id = $2 ORDER BY created_at DESC LIMIT 200",
    [entityType, entityId],
  );
}

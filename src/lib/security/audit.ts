import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export interface AuditEntry {
  actorId: string | null;
  action: string;
  entity: string;
  entityId?: string | null;
}

/**
 * Appends an entry to audit_log. Never include personal data (names, emails, phones).
 */
export async function writeAuditLog(entry: AuditEntry): Promise<void> {
  const admin = createSupabaseAdminClient();
  const { error } = await admin.from("audit_log").insert({
    actor_id: entry.actorId,
    action: entry.action,
    entity: entry.entity,
    entity_id: entry.entityId ?? null,
  });

  if (error) {
    // Log only the error code, never personal data
    console.error("Audit log insert failed:", error.code);
  }
}

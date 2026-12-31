import { desc, inArray } from "drizzle-orm";
import { getDb, schema, type Database } from "@/db";
import type { AuthenticatedActor } from "@/lib/auth/session";
import { ForbiddenError } from "@/lib/errors";
import { hasPermission } from "@/permissions";

export interface AuditEntryInput {
  actorUserId?: string | null;
  actorRole: string;
  action: string;
  entityType: string;
  entityId: string;
  beforeData?: unknown;
  afterData?: unknown;
  ipAddress?: string | null;
}

type DbExecutor = Pick<Database, "insert">;

/**
 * Writes an immutable audit log entry. Accepts an optional Drizzle transaction executor
 * so domain mutations and their audit trail commit atomically.
 */
export async function recordAuditLog(
  entry: AuditEntryInput,
  executor: DbExecutor = getDb(),
): Promise<void> {
  await executor.insert(schema.auditLogs).values({
    actorUserId: entry.actorUserId ?? null,
    actorRole: entry.actorRole,
    action: entry.action,
    entityType: entry.entityType,
    entityId: entry.entityId,
    beforeData: entry.beforeData ?? null,
    afterData: entry.afterData ?? null,
    ipAddress: entry.ipAddress ?? null,
  });
}

export async function listAuditLogsForActor(
  actor: AuthenticatedActor,
  limit = 100,
) {
  const canViewOrg = hasPermission(actor.role, "audit:view_org");
  const canViewScoped = hasPermission(actor.role, "audit:view_scoped");
  if (!canViewOrg && !canViewScoped) {
    throw new ForbiddenError("You do not have permission to view audit logs.");
  }

  if (!process.env.DATABASE_URL) return [];
  const db = getDb();

  const scopedTypes = [
    "ticket",
    "complaint_item",
    "device",
    "device_category",
    "department",
    "qr_identifier",
  ];

  return db
    .select()
    .from(schema.auditLogs)
    .where(canViewOrg ? undefined : inArray(schema.auditLogs.entityType, scopedTypes))
    .orderBy(desc(schema.auditLogs.createdAt))
    .limit(limit);
}

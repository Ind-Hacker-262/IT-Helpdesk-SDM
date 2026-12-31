import { ScrollText } from "lucide-react";
import { GlassPanel } from "@/components/glass/glass-panel";
import { GlassSurface } from "@/components/glass/glass-surface";
import { Badge } from "@/components/ui/badge";
import { getCurrentActor } from "@/lib/auth/session";
import { hasPermission } from "@/permissions";
import { listAuditLogsForActor } from "@/services/audit";

export const dynamic = "force-dynamic";

export default async function AuditLogsPage() {
  const actor = await getCurrentActor();
  const canView =
    actor &&
    (hasPermission(actor.role, "audit:view_org") ||
      hasPermission(actor.role, "audit:view_scoped"));

  const logs = canView ? await listAuditLogsForActor(actor) : [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-[var(--text-primary)] sm:text-2xl">
          Audit Logs
        </h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Immutable chronological record of ticket, asset, SLA, and administrative changes.
        </p>
      </div>

      <GlassPanel>
        {!actor && process.env.DATABASE_URL ? (
          <p className="text-sm text-[var(--text-secondary)]">Authentication required.</p>
        ) : actor && !canView ? (
          <p className="text-sm text-[var(--status-danger-text)]">
            Your role does not have permission to view audit logs.
          </p>
        ) : logs.length === 0 ? (
          <div className="py-8 text-center">
            <ScrollText className="mx-auto size-6 text-[var(--text-muted)]" aria-hidden="true" />
            <p className="mt-2 text-sm font-medium text-[var(--text-primary)]">
              No audit events recorded yet
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {logs.map((entry) => (
              <GlassSurface key={entry.id} variant="solid" className="space-y-1.5 p-3.5 text-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono font-semibold text-[var(--text-primary)]">
                      {entry.action}
                    </span>
                    <Badge tone="neutral">{entry.actorRole}</Badge>
                    <span className="text-xs text-[var(--text-muted)]">
                      {entry.entityType} ({entry.entityId})
                    </span>
                  </div>
                  <span className="text-xs text-[var(--text-muted)]">
                    {entry.createdAt.toLocaleString()}
                  </span>
                </div>
                {entry.afterData ? (
                  <pre className="overflow-x-auto rounded-[var(--radius-sm)] bg-[var(--glass-bg-subtle)] p-2 text-xs text-[var(--text-secondary)]">
                    {JSON.stringify(entry.afterData)}
                  </pre>
                ) : null}
              </GlassSurface>
            ))}
          </div>
        )}
      </GlassPanel>
    </div>
  );
}

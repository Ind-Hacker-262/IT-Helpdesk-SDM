import { GlassPanel } from "@/components/glass/glass-panel";
import { GlassSurface } from "@/components/glass/glass-surface";
import { Badge } from "@/components/ui/badge";
import { getCurrentActor } from "@/lib/auth/session";
import { hasPermission } from "@/permissions";
import { listTechniciansWithWorkload } from "@/services/technicians";

export const dynamic = "force-dynamic";

export default async function TechniciansPage() {
  const actor = await getCurrentActor();
  const rows =
    actor && hasPermission(actor.role, "tickets:assign")
      ? await listTechniciansWithWorkload(actor)
      : [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-[var(--text-primary)] sm:text-2xl">
          Technicians &amp; Workload
        </h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Active assignment load and resolved items per IT technician.
        </p>
      </div>

      <GlassPanel>
        {rows.length === 0 ? (
          <p className="py-6 text-center text-sm text-[var(--text-secondary)]">
            No technicians found or database unconfigured.
          </p>
        ) : (
          <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
            {rows.map((tech) => (
              <GlassSurface key={tech.id} variant="solid" className="glass-interactive space-y-2.5 p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-semibold text-[var(--text-primary)]">{tech.name}</p>
                    <p className="text-xs text-[var(--text-muted)]">
                      {tech.departmentName ?? "IT Support"}
                      {tech.phoneNumber ? ` · ${tech.phoneNumber}` : ""}
                    </p>
                  </div>
                  <Badge tone={tech.isActive ? "success" : "neutral"}>
                    {tech.isActive ? "Active" : "Inactive"}
                  </Badge>
                </div>
                <div className="flex items-center justify-between border-t border-[var(--glass-border)] pt-2.5 text-xs text-[var(--text-secondary)]">
                  <span>Active items: <strong>{tech.activeAssignedCount}</strong></span>
                  <span>Resolved: <strong>{tech.resolvedCount}</strong></span>
                </div>
              </GlassSurface>
            ))}
          </div>
        )}
      </GlassPanel>
    </div>
  );
}

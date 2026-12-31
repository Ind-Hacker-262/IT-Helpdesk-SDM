import { SlaView } from "@/components/sla/sla-view";
import { getCurrentActor } from "@/lib/auth/session";
import { hasPermission } from "@/permissions";
import { listDepartments } from "@/services/departments";
import { listSlaOverview } from "@/services/sla";

export const dynamic = "force-dynamic";

export default async function SlaPage() {
  const [actor, overview, departments] = await Promise.all([
    getCurrentActor(),
    listSlaOverview(),
    listDepartments(),
  ]);

  return (
    <SlaView
      canManageSla={actor ? hasPermission(actor.role, "sla:manage") : false}
      canEscalate={actor ? hasPermission(actor.role, "tickets:escalate") : false}
      departments={departments.map((d) => ({ id: d.id, name: d.name }))}
      policies={overview.policies}
      holidays={overview.holidays}
      overdueItems={overview.overdueItems.map((o) => ({
        ...o,
        resolutionDueAt: o.resolutionDueAt ? o.resolutionDueAt.toISOString() : null,
      }))}
      escalations={overview.escalations.map((e) => ({
        ...e,
        createdAt: e.createdAt.toISOString(),
      }))}
    />
  );
}

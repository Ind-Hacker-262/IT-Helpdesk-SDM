import { TicketsListView } from "@/components/tickets/tickets-list-view";
import { getCurrentActor } from "@/lib/auth/session";
import { hasPermission } from "@/permissions";
import { listDepartments } from "@/services/departments";
import { listDevices } from "@/services/devices";
import { listTicketsForActor } from "@/services/tickets";

export const dynamic = "force-dynamic";

export default async function TicketsPage() {
  const actor = await getCurrentActor();
  const canCreate = actor ? hasPermission(actor.role, "tickets:view_all") : false;

  const [rows, departments, devices] = await Promise.all([
    actor ? listTicketsForActor(actor) : Promise.resolve([]),
    canCreate ? listDepartments({ activeOnly: true }) : Promise.resolve([]),
    canCreate ? listDevices() : Promise.resolve([]),
  ]);

  return (
    <TicketsListView
      tickets={rows.map((r) => ({
        ...r,
        createdAt: r.createdAt.toISOString(),
      }))}
      departments={departments.map((d) => ({ id: d.id, name: d.name }))}
      devices={devices
        .filter((d) => d.status === "active")
        .map((d) => ({
          id: d.id,
          assetId: d.assetId,
          name: d.name,
          departmentId: d.departmentId,
        }))}
      canCreate={canCreate}
    />
  );
}

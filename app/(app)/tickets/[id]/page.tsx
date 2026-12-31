import { notFound } from "next/navigation";
import { TicketDetailView } from "@/components/tickets/ticket-detail-view";
import { requireActor } from "@/lib/auth/session";
import { hasPermission } from "@/permissions";
import { listTechniciansWithWorkload } from "@/services/technicians";
import { getTicketDetailForActor } from "@/services/tickets";

export const dynamic = "force-dynamic";

export default async function TicketDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const actor = await requireActor();
  const { id } = await params;

  const detail = await getTicketDetailForActor(actor, id);
  if (!detail) {
    notFound();
  }

  const canAssign = hasPermission(actor.role, "tickets:assign");
  const canChangePriority = hasPermission(actor.role, "tickets:priority");
  const canEscalate = hasPermission(actor.role, "tickets:escalate");
  const canExtendSla = hasPermission(actor.role, "tickets:extend_sla");
  const technicians = canAssign
    ? (await listTechniciansWithWorkload(actor))
        .filter((t) => t.isActive)
        .map((t) => ({ id: t.id, name: t.name }))
    : [];

  return (
    <TicketDetailView
      actorId={actor.id}
      actorRole={actor.role}
      canAssign={canAssign}
      canChangePriority={canChangePriority}
      canEscalate={canEscalate}
      canExtendSla={canExtendSla}
      technicians={technicians}
      ticket={{
        ...detail.ticket,
        createdAt: detail.ticket.createdAt.toISOString(),
      }}
      items={detail.items}
      notes={detail.notes.map((n) => ({
        ...n,
        createdAt: n.createdAt.toISOString(),
      }))}
      assignments={detail.assignments.map((a) => ({
        ...a,
        createdAt: a.createdAt.toISOString(),
      }))}
      history={detail.history.map((h) => ({
        ...h,
        createdAt: h.createdAt.toISOString(),
      }))}
    />
  );
}

import Link from "next/link";
import { GlassPanel } from "@/components/glass/glass-panel";
import { GlassSurface } from "@/components/glass/glass-surface";
import { PriorityBadge, TicketStatusBadge } from "@/components/ui/badge";
import { getCurrentActor } from "@/lib/auth/session";
import { priorityDisplayMap, statusDisplayMap } from "@/lib/tickets/formatting";
import { listTechnicianQueue } from "@/services/technicians";

export const dynamic = "force-dynamic";

export default async function TechnicianQueuePage() {
  const actor = await getCurrentActor();
  const items = actor ? await listTechnicianQueue(actor) : [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-[var(--text-primary)] sm:text-2xl">
          My Assigned Queue
        </h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Complaint items assigned to you. Open any item to accept, reject, log notes, or resolve.
        </p>
      </div>

      <GlassPanel>
        {items.length === 0 ? (
          <p className="py-6 text-center text-sm text-[var(--text-secondary)]">
            No complaint items currently assigned to your account.
          </p>
        ) : (
          <div className="space-y-3">
            {items.map((item) => (
              <GlassSurface key={item.itemId} variant="solid" className="space-y-2.5 p-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <Link
                      href={`/tickets/${item.ticketId}`}
                      className="font-semibold text-[var(--accent-primary)] hover:underline tabular-nums"
                    >
                      {item.ticketNumber} · Item #{item.itemNumber}
                    </Link>
                    <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                      {item.departmentName}
                      {item.deviceAssetId ? ` · ${item.deviceAssetId}` : ""}
                      {" · "}
                      {item.category}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    <PriorityBadge priority={priorityDisplayMap[item.priority]} />
                    <TicketStatusBadge
                      status={statusDisplayMap[item.status]}
                      escalated={item.isEscalated}
                    />
                  </div>
                </div>
                <p className="text-sm text-[var(--text-primary)]">{item.description}</p>
              </GlassSurface>
            ))}
          </div>
        )}
      </GlassPanel>
    </div>
  );
}

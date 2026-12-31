import { TicketsListView } from "@/components/tickets/tickets-list-view";
import { getCurrentActor } from "@/lib/auth/session";
import { listTicketsForActor } from "@/services/tickets";

export const dynamic = "force-dynamic";

export default async function TicketsPage() {
  const actor = await getCurrentActor();
  const rows = actor ? await listTicketsForActor(actor) : [];

  return (
    <TicketsListView
      tickets={rows.map((r) => ({
        ...r,
        createdAt: r.createdAt.toISOString(),
      }))}
    />
  );
}

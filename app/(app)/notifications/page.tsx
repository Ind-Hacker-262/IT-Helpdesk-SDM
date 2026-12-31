import { NotificationsView } from "@/components/notifications/notifications-view";
import { getCurrentActor } from "@/lib/auth/session";
import { listNotificationsForUser } from "@/services/notifications";

export const dynamic = "force-dynamic";

export default async function NotificationsPage() {
  const actor = await getCurrentActor();
  const rows = actor ? await listNotificationsForUser(actor.id) : [];

  return (
    <NotificationsView
      notifications={rows.map((r) => ({
        id: r.id,
        type: r.type,
        title: r.title,
        body: r.body,
        readAt: r.readAt ? r.readAt.toISOString() : null,
        createdAt: r.createdAt.toISOString(),
      }))}
    />
  );
}

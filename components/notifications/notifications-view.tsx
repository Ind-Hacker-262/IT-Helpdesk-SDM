"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Bell, CheckCheck } from "lucide-react";
import { toast } from "sonner";
import {
  markAllNotificationsReadAction,
  markNotificationReadAction,
} from "@/app/actions/advanced";
import { GlassButton } from "@/components/glass/glass-button";
import { GlassPanel } from "@/components/glass/glass-panel";
import { GlassSurface } from "@/components/glass/glass-surface";
import { Badge } from "@/components/ui/badge";

export interface NotificationRow {
  id: string;
  type: string;
  title: string;
  body: string;
  readAt: string | null;
  createdAt: string;
}

export function NotificationsView({
  notifications,
}: {
  notifications: NotificationRow[];
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function handleMarkAll() {
    setBusy(true);
    const res = await markAllNotificationsReadAction();
    setBusy(false);
    if (!res.ok) {
      toast.error(res.error?.message ?? "Could not update notifications.");
      return;
    }
    toast.success("All notifications marked read.");
    router.refresh();
  }

  async function handleMarkOne(id: string) {
    const res = await markNotificationReadAction(id);
    if (!res.ok) {
      toast.error(res.error?.message ?? "Could not mark notification read.");
      return;
    }
    router.refresh();
  }

  const unreadCount = notifications.filter((n) => !n.readAt).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-[var(--text-primary)] sm:text-2xl">
            Notifications
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            In-app alerts for new tickets, assignments, status updates, and escalations.
          </p>
        </div>
        {unreadCount > 0 ? (
          <GlassButton variant="secondary" loading={busy} onClick={handleMarkAll}>
            <CheckCheck className="size-4" aria-hidden="true" />
            <span>Mark All Read ({unreadCount})</span>
          </GlassButton>
        ) : null}
      </div>

      <GlassPanel>
        {notifications.length === 0 ? (
          <div className="py-8 text-center">
            <Bell className="mx-auto size-6 text-[var(--text-muted)]" aria-hidden="true" />
            <p className="mt-2 text-sm font-medium text-[var(--text-primary)]">
              No notifications yet
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {notifications.map((n) => (
              <GlassSurface
                key={n.id}
                variant="solid"
                className="flex flex-wrap items-start justify-between gap-3 p-4"
              >
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-semibold text-[var(--text-primary)]">
                      {n.title}
                    </p>
                    {!n.readAt ? <Badge tone="info">Unread</Badge> : null}
                  </div>
                  <p className="text-sm text-[var(--text-secondary)]">{n.body}</p>
                  <p className="text-xs text-[var(--text-muted)]">
                    {new Date(n.createdAt).toLocaleString()}
                  </p>
                </div>
                {!n.readAt ? (
                  <GlassButton
                    size="sm"
                    variant="ghost"
                    onClick={() => handleMarkOne(n.id)}
                  >
                    Mark Read
                  </GlassButton>
                ) : null}
              </GlassSurface>
            ))}
          </div>
        )}
      </GlassPanel>
    </div>
  );
}

import { and, desc, eq, inArray, isNull, sql } from "drizzle-orm";
import { getDb, schema, type Database } from "@/db";

export interface NotificationInput {
  userId: string;
  type: string;
  title: string;
  body: string;
  entityType?: string;
  entityId?: string;
}

type DbExecutor = Pick<Database, "insert" | "select">;

/* Extensible in-app notification dispatcher; external email/push channels plug in here once configured. */
export async function dispatchNotifications(
  entries: NotificationInput[],
  executor: DbExecutor = getDb(),
): Promise<void> {
  if (entries.length === 0) return;
  await executor.insert(schema.notifications).values(
    entries.map((entry) => ({
      userId: entry.userId,
      type: entry.type,
      title: entry.title,
      body: entry.body,
      entityType: entry.entityType ?? null,
      entityId: entry.entityId ?? null,
    })),
  );
}

export async function notifyActiveRoles(
  roles: Array<"super_admin" | "admin" | "technician">,
  payload: Omit<NotificationInput, "userId">,
  executor: DbExecutor = getDb(),
): Promise<void> {
  const recipients = await executor
    .select({ id: schema.user.id })
    .from(schema.user)
    .where(and(inArray(schema.user.role, roles), eq(schema.user.isActive, true)));

  if (recipients.length === 0) return;
  await dispatchNotifications(
    recipients.map((r) => ({ ...payload, userId: r.id })),
    executor,
  );
}

export async function listNotificationsForUser(userId: string, limit = 40) {
  if (!process.env.DATABASE_URL) return [];
  const db = getDb();
  return db
    .select()
    .from(schema.notifications)
    .where(eq(schema.notifications.userId, userId))
    .orderBy(desc(schema.notifications.createdAt))
    .limit(limit);
}

export async function countUnreadNotifications(userId: string): Promise<number> {
  if (!process.env.DATABASE_URL) return 0;
  const db = getDb();
  const [row] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(schema.notifications)
    .where(and(eq(schema.notifications.userId, userId), isNull(schema.notifications.readAt)));
  return row?.count ?? 0;
}

export async function markNotificationRead(userId: string, notificationId: string) {
  const db = getDb();
  await db
    .update(schema.notifications)
    .set({ readAt: new Date() })
    .where(
      and(
        eq(schema.notifications.id, notificationId),
        eq(schema.notifications.userId, userId),
      ),
    );
}

export async function markAllNotificationsRead(userId: string) {
  const db = getDb();
  await db
    .update(schema.notifications)
    .set({ readAt: new Date() })
    .where(and(eq(schema.notifications.userId, userId), isNull(schema.notifications.readAt)));
}

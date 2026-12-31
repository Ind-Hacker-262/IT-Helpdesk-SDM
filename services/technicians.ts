import { and, asc, eq, sql } from "drizzle-orm";
import { getDb, schema } from "@/db";
import type { AuthenticatedActor } from "@/lib/auth/session";
import { assertPermission } from "@/permissions";

export async function listTechniciansWithWorkload(actor: AuthenticatedActor) {
  assertPermission(actor.role, "tickets:assign");
  if (!process.env.DATABASE_URL) return [];
  const db = getDb();

  return db
    .select({
      id: schema.user.id,
      name: schema.user.name,
      email: schema.user.email,
      phoneNumber: schema.user.phoneNumber,
      isActive: schema.user.isActive,
      departmentName: schema.departments.name,
      activeAssignedCount: sql<number>`count(case when ${schema.complaintItems.status} in ('assigned', 'accepted', 'in_progress', 'on_hold', 'reopened') then 1 end)::int`,
      resolvedCount: sql<number>`count(case when ${schema.complaintItems.status} in ('resolved', 'closed') then 1 end)::int`,
    })
    .from(schema.user)
    .leftJoin(schema.departments, eq(schema.user.departmentId, schema.departments.id))
    .leftJoin(
      schema.complaintItems,
      eq(schema.complaintItems.assignedTechnicianId, schema.user.id),
    )
    .where(eq(schema.user.role, "technician"))
    .groupBy(schema.user.id, schema.departments.name)
    .orderBy(asc(schema.user.name));
}

export async function listTechnicianQueue(actor: AuthenticatedActor) {
  if (!process.env.DATABASE_URL) return [];
  const db = getDb();

  return db
    .select({
      itemId: schema.complaintItems.id,
      ticketId: schema.tickets.id,
      ticketNumber: schema.tickets.ticketNumber,
      itemNumber: schema.complaintItems.itemNumber,
      description: schema.complaintItems.description,
      category: schema.complaintItems.category,
      priority: schema.complaintItems.priority,
      status: schema.complaintItems.status,
      isEscalated: schema.complaintItems.isEscalated,
      departmentName: schema.departments.name,
      deviceAssetId: schema.devices.assetId,
      createdAt: schema.complaintItems.createdAt,
    })
    .from(schema.complaintItems)
    .innerJoin(schema.tickets, eq(schema.complaintItems.ticketId, schema.tickets.id))
    .innerJoin(schema.departments, eq(schema.tickets.departmentId, schema.departments.id))
    .leftJoin(schema.devices, eq(schema.tickets.deviceId, schema.devices.id))
    .where(and(eq(schema.complaintItems.assignedTechnicianId, actor.id)))
    .orderBy(asc(schema.complaintItems.createdAt));
}

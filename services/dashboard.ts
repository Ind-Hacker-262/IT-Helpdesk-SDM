import { and, desc, eq, inArray, lte, sql } from "drizzle-orm";
import { getDb, schema } from "@/db";
import type { AuthenticatedActor } from "@/lib/auth/session";

export interface AdminDashboardMetrics {
  mode: "admin";
  totals: {
    total: number;
    new: number;
    assigned: number;
    inProgress: number;
    onHold: number;
    resolved: number;
    closed: number;
    reopened: number;
    escalated: number;
    overdue: number;
  };
  byDepartment: Array<{ name: string; count: number }>;
  byPriority: Array<{ priority: string; count: number }>;
  recentTickets: Array<{
    id: string;
    ticketNumber: string;
    departmentName: string;
    deviceAssetId: string | null;
    overallStatus: string;
    isEscalated: boolean;
    createdAt: string;
  }>;
}

export interface TechnicianDashboardMetrics {
  mode: "technician";
  totals: {
    pendingAcceptance: number;
    assigned: number;
    inProgress: number;
    onHold: number;
    resolved: number;
    overdue: number;
  };
  recentItems: Array<{
    itemId: string;
    ticketId: string;
    ticketNumber: string;
    description: string;
    priority: string;
    status: string;
    isEscalated: boolean;
  }>;
}

export type DashboardMetrics = AdminDashboardMetrics | TechnicianDashboardMetrics;

export async function getDashboardMetricsForActor(
  actor: AuthenticatedActor,
): Promise<DashboardMetrics> {
  const db = getDb();
  const now = new Date();

  if (actor.role === "technician") {
    const [statusRows, overdueRow, recentItems] = await Promise.all([
      db
        .select({
          status: schema.complaintItems.status,
          count: sql<number>`count(*)::int`,
        })
        .from(schema.complaintItems)
        .where(eq(schema.complaintItems.assignedTechnicianId, actor.id))
        .groupBy(schema.complaintItems.status),
      db
        .select({ count: sql<number>`count(*)::int` })
        .from(schema.complaintItems)
        .where(
          and(
            eq(schema.complaintItems.assignedTechnicianId, actor.id),
            lte(schema.complaintItems.resolutionDueAt, now),
            inArray(schema.complaintItems.status, [
              "assigned",
              "accepted",
              "in_progress",
              "on_hold",
              "reopened",
            ]),
          ),
        ),
      db
        .select({
          itemId: schema.complaintItems.id,
          ticketId: schema.tickets.id,
          ticketNumber: schema.tickets.ticketNumber,
          description: schema.complaintItems.description,
          priority: schema.complaintItems.priority,
          status: schema.complaintItems.status,
          isEscalated: schema.complaintItems.isEscalated,
        })
        .from(schema.complaintItems)
        .innerJoin(schema.tickets, eq(schema.complaintItems.ticketId, schema.tickets.id))
        .where(eq(schema.complaintItems.assignedTechnicianId, actor.id))
        .orderBy(desc(schema.complaintItems.updatedAt))
        .limit(10),
    ]);

    const countOf = (st: string) =>
      statusRows.find((r) => r.status === st)?.count ?? 0;

    return {
      mode: "technician",
      totals: {
        pendingAcceptance: countOf("assigned"),
        assigned: countOf("assigned") + countOf("accepted"),
        inProgress: countOf("in_progress"),
        onHold: countOf("on_hold"),
        resolved: countOf("resolved") + countOf("closed"),
        overdue: overdueRow[0]?.count ?? 0,
      },
      recentItems,
    };
  }

  const [statusRows, escalatedRow, overdueRow, byDept, byPriority, recent] =
    await Promise.all([
      db
        .select({
          status: schema.tickets.overallStatus,
          count: sql<number>`count(*)::int`,
        })
        .from(schema.tickets)
        .groupBy(schema.tickets.overallStatus),
      db
        .select({ count: sql<number>`count(*)::int` })
        .from(schema.tickets)
        .where(eq(schema.tickets.isEscalated, true)),
      db
        .select({ count: sql<number>`count(*)::int` })
        .from(schema.complaintItems)
        .where(
          and(
            lte(schema.complaintItems.resolutionDueAt, now),
            inArray(schema.complaintItems.status, [
              "new",
              "assigned",
              "accepted",
              "in_progress",
              "on_hold",
              "reopened",
            ]),
          ),
        ),
      db
        .select({
          name: schema.departments.name,
          count: sql<number>`count(${schema.tickets.id})::int`,
        })
        .from(schema.departments)
        .leftJoin(schema.tickets, eq(schema.tickets.departmentId, schema.departments.id))
        .groupBy(schema.departments.name)
        .orderBy(desc(sql`count(${schema.tickets.id})`)),
      db
        .select({
          priority: schema.complaintItems.priority,
          count: sql<number>`count(*)::int`,
        })
        .from(schema.complaintItems)
        .groupBy(schema.complaintItems.priority),
      db
        .select({
          id: schema.tickets.id,
          ticketNumber: schema.tickets.ticketNumber,
          departmentName: schema.departments.name,
          deviceAssetId: schema.devices.assetId,
          overallStatus: schema.tickets.overallStatus,
          isEscalated: schema.tickets.isEscalated,
          createdAt: schema.tickets.createdAt,
        })
        .from(schema.tickets)
        .innerJoin(schema.departments, eq(schema.tickets.departmentId, schema.departments.id))
        .leftJoin(schema.devices, eq(schema.tickets.deviceId, schema.devices.id))
        .orderBy(desc(schema.tickets.createdAt))
        .limit(8),
    ]);

  const countOf = (st: string) =>
    statusRows.find((r) => r.status === st)?.count ?? 0;
  const total = statusRows.reduce((acc, r) => acc + r.count, 0);

  return {
    mode: "admin",
    totals: {
      total,
      new: countOf("new"),
      assigned: countOf("assigned") + countOf("accepted"),
      inProgress: countOf("in_progress"),
      onHold: countOf("on_hold"),
      resolved: countOf("resolved"),
      closed: countOf("closed"),
      reopened: countOf("reopened"),
      escalated: escalatedRow[0]?.count ?? 0,
      overdue: overdueRow[0]?.count ?? 0,
    },
    byDepartment: byDept.filter((d) => d.count > 0),
    byPriority,
    recentTickets: recent.map((r) => ({
      ...r,
      createdAt: r.createdAt.toISOString(),
    })),
  };
}

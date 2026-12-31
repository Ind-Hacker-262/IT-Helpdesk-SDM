import { and, asc, desc, eq, inArray, isNull, lte, or } from "drizzle-orm";
import { getDb, schema, type Database } from "@/db";
import type { AuthenticatedActor } from "@/lib/auth/session";
import { NotFoundError, ValidationError } from "@/lib/errors";
import {
  addWorkingDays,
  addWorkingHours,
  type SlaCalendarConfig,
} from "@/lib/sla/calculator";
import type { DbPriority } from "@/lib/tickets/formatting";
import { assertPermission } from "@/permissions";
import { recordAuditLog } from "@/services/audit";
import { dispatchNotifications, notifyActiveRoles } from "@/services/notifications";
import {
  escalateItemSchema,
  holidaySchema,
  slaExtensionSchema,
  slaPolicySchema,
} from "@/validation/advanced";

type DbReader = Pick<Database, "select">;

const DEFAULT_CALENDAR: Omit<SlaCalendarConfig, "holidayDates"> = {
  workStartHhmm: "09:00",
  workEndHhmm: "17:00",
  workingDaysMask: 62,
};

export async function computeSlaForNewItem(
  departmentId: string,
  priority: DbPriority,
  createdAt: Date,
  reader: DbReader = getDb(),
) {
  const [policies, holidayRows] = await Promise.all([
    reader
      .select()
      .from(schema.slaPolicies)
      .where(eq(schema.slaPolicies.isActive, true)),
    reader
      .select({ holidayDate: schema.holidays.holidayDate })
      .from(schema.holidays)
      .where(
        or(
          isNull(schema.holidays.departmentId),
          eq(schema.holidays.departmentId, departmentId),
        ),
      ),
  ]);

  // Precedence: dept + priority > dept > priority > org default
  const matched =
    policies.find((p) => p.departmentId === departmentId && p.priority === priority) ??
    policies.find((p) => p.departmentId === departmentId && p.priority === null) ??
    policies.find((p) => p.departmentId === null && p.priority === priority) ??
    policies.find((p) => p.departmentId === null && p.priority === null) ??
    null;

  const holidayDates = new Set(holidayRows.map((h) => h.holidayDate));
  const calendar: SlaCalendarConfig = matched
    ? {
        workStartHhmm: matched.workStartHhmm,
        workEndHhmm: matched.workEndHhmm,
        workingDaysMask: matched.workingDaysMask,
        holidayDates,
      }
    : { ...DEFAULT_CALENDAR, holidayDates };

  const responseHours = matched?.responseHours ?? 4;
  const resolutionWorkingDays = matched?.resolutionWorkingDays ?? 7;

  return {
    slaPolicyId: matched?.id ?? null,
    responseDueAt: addWorkingHours(createdAt, responseHours, calendar),
    resolutionDueAt: addWorkingDays(createdAt, resolutionWorkingDays, calendar),
  };
}

export async function listSlaOverview() {
  if (!process.env.DATABASE_URL) {
    return { policies: [], holidays: [], escalations: [], overdueItems: [] };
  }
  const db = getDb();
  const now = new Date();

  const [policies, holidays, escalations, overdueItems] = await Promise.all([
    db
      .select({
        id: schema.slaPolicies.id,
        name: schema.slaPolicies.name,
        departmentId: schema.slaPolicies.departmentId,
        departmentName: schema.departments.name,
        priority: schema.slaPolicies.priority,
        responseHours: schema.slaPolicies.responseHours,
        resolutionWorkingDays: schema.slaPolicies.resolutionWorkingDays,
        workStartHhmm: schema.slaPolicies.workStartHhmm,
        workEndHhmm: schema.slaPolicies.workEndHhmm,
        workingDaysMask: schema.slaPolicies.workingDaysMask,
        warningThresholdPct: schema.slaPolicies.warningThresholdPct,
        isActive: schema.slaPolicies.isActive,
      })
      .from(schema.slaPolicies)
      .leftJoin(schema.departments, eq(schema.slaPolicies.departmentId, schema.departments.id))
      .orderBy(asc(schema.slaPolicies.name)),
    db
      .select({
        id: schema.holidays.id,
        holidayDate: schema.holidays.holidayDate,
        name: schema.holidays.name,
        departmentName: schema.departments.name,
      })
      .from(schema.holidays)
      .leftJoin(schema.departments, eq(schema.holidays.departmentId, schema.departments.id))
      .orderBy(asc(schema.holidays.holidayDate)),
    db
      .select({
        id: schema.escalations.id,
        ticketId: schema.escalations.ticketId,
        ticketNumber: schema.tickets.ticketNumber,
        level: schema.escalations.level,
        reason: schema.escalations.reason,
        isAutomatic: schema.escalations.isAutomatic,
        escalatedToName: schema.user.name,
        createdAt: schema.escalations.createdAt,
      })
      .from(schema.escalations)
      .innerJoin(schema.tickets, eq(schema.escalations.ticketId, schema.tickets.id))
      .leftJoin(schema.user, eq(schema.escalations.escalatedToUserId, schema.user.id))
      .orderBy(desc(schema.escalations.createdAt))
      .limit(50),
    db
      .select({
        id: schema.complaintItems.id,
        ticketId: schema.tickets.id,
        ticketNumber: schema.tickets.ticketNumber,
        itemNumber: schema.complaintItems.itemNumber,
        description: schema.complaintItems.description,
        priority: schema.complaintItems.priority,
        status: schema.complaintItems.status,
        isEscalated: schema.complaintItems.isEscalated,
        resolutionDueAt: schema.complaintItems.resolutionDueAt,
        technicianName: schema.user.name,
      })
      .from(schema.complaintItems)
      .innerJoin(schema.tickets, eq(schema.complaintItems.ticketId, schema.tickets.id))
      .leftJoin(schema.user, eq(schema.complaintItems.assignedTechnicianId, schema.user.id))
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
      )
      .orderBy(asc(schema.complaintItems.resolutionDueAt))
      .limit(50),
  ]);

  return { policies, holidays, escalations, overdueItems };
}

export async function createSlaPolicy(actor: AuthenticatedActor, input: unknown) {
  assertPermission(actor.role, "sla:manage");
  const data = slaPolicySchema.parse(input);
  const db = getDb();

  return db.transaction(async (tx) => {
    const [created] = await tx
      .insert(schema.slaPolicies)
      .values({
        name: data.name,
        departmentId: data.departmentId || null,
        priority: data.priority || null,
        responseHours: data.responseHours,
        resolutionWorkingDays: data.resolutionWorkingDays,
        workStartHhmm: data.workStartHhmm,
        workEndHhmm: data.workEndHhmm,
        workingDaysMask: data.workingDaysMask,
        warningThresholdPct: data.warningThresholdPct,
        isActive: true,
      })
      .returning();

    if (!created) throw new Error("Failed to insert SLA policy.");

    await recordAuditLog(
      {
        actorUserId: actor.id,
        actorRole: actor.role,
        action: "sla_policy.created",
        entityType: "sla_policy",
        entityId: created.id,
        afterData: created,
      },
      tx,
    );

    return created;
  });
}

export async function createHoliday(actor: AuthenticatedActor, input: unknown) {
  assertPermission(actor.role, "sla:manage");
  const data = holidaySchema.parse(input);
  const db = getDb();

  return db.transaction(async (tx) => {
    const [created] = await tx
      .insert(schema.holidays)
      .values({
        holidayDate: data.holidayDate,
        name: data.name,
        departmentId: data.departmentId || null,
      })
      .returning();

    if (!created) throw new Error("Failed to insert holiday.");

    await recordAuditLog(
      {
        actorUserId: actor.id,
        actorRole: actor.role,
        action: "holiday.created",
        entityType: "holiday",
        entityId: created.id,
        afterData: created,
      },
      tx,
    );

    return created;
  });
}

export async function extendComplaintItemSla(actor: AuthenticatedActor, input: unknown) {
  assertPermission(actor.role, "tickets:extend_sla");
  const data = slaExtensionSchema.parse(input);
  const newDue = new Date(data.newDueAt);
  if (Number.isNaN(newDue.getTime())) {
    throw new ValidationError("Provide a valid target SLA due date.");
  }

  const db = getDb();

  return db.transaction(async (tx) => {
    const [item] = await tx
      .select()
      .from(schema.complaintItems)
      .where(eq(schema.complaintItems.id, data.complaintItemId))
      .limit(1);

    if (!item) throw new NotFoundError("Complaint item not found.");

    const previousDueAt = item.resolutionDueAt ?? new Date();
    if (newDue <= previousDueAt) {
      throw new ValidationError("New SLA deadline must be later than the current deadline.");
    }

    await tx.insert(schema.slaExtensions).values({
      complaintItemId: item.id,
      authorizedByUserId: actor.id,
      previousDueAt,
      newDueAt: newDue,
      reason: data.reason,
    });

    await tx
      .update(schema.complaintItems)
      .set({ resolutionDueAt: newDue, updatedAt: new Date() })
      .where(eq(schema.complaintItems.id, item.id));

    await recordAuditLog(
      {
        actorUserId: actor.id,
        actorRole: actor.role,
        action: "sla.extended",
        entityType: "complaint_item",
        entityId: item.id,
        beforeData: { resolutionDueAt: previousDueAt.toISOString() },
        afterData: { resolutionDueAt: newDue.toISOString(), reason: data.reason },
      },
      tx,
    );

    if (item.assignedTechnicianId) {
      await dispatchNotifications(
        [
          {
            userId: item.assignedTechnicianId,
            type: "sla_extended",
            title: "SLA Deadline Extended",
            body: `Deadline updated to ${newDue.toLocaleDateString()} (${data.reason}).`,
            entityType: "ticket",
            entityId: item.ticketId,
          },
        ],
        tx,
      );
    }
  });
}

export async function escalateTicketOrItem(actor: AuthenticatedActor, input: unknown) {
  assertPermission(actor.role, "tickets:escalate");
  const data = escalateItemSchema.parse(input);
  const db = getDb();

  return db.transaction(async (tx) => {
    const [ticket] = await tx
      .select()
      .from(schema.tickets)
      .where(eq(schema.tickets.id, data.ticketId))
      .limit(1);

    if (!ticket) throw new NotFoundError("Ticket not found.");

    const nextLevel = Math.max(ticket.escalationLevel + 1, data.level);

    await tx.insert(schema.escalations).values({
      ticketId: ticket.id,
      complaintItemId: data.complaintItemId ?? null,
      level: nextLevel,
      reason: data.reason,
      isAutomatic: false,
      escalatedByUserId: actor.id,
      escalatedToUserId: data.escalatedToUserId || null,
      escalatedToDepartmentId: data.escalatedToDepartmentId || null,
    });

    if (data.complaintItemId) {
      await tx
        .update(schema.complaintItems)
        .set({ isEscalated: true, updatedAt: new Date() })
        .where(eq(schema.complaintItems.id, data.complaintItemId));
    }

    await tx
      .update(schema.tickets)
      .set({
        isEscalated: true,
        escalationLevel: nextLevel,
        updatedAt: new Date(),
      })
      .where(eq(schema.tickets.id, ticket.id));

    await recordAuditLog(
      {
        actorUserId: actor.id,
        actorRole: actor.role,
        action: "ticket.escalated",
        entityType: "ticket",
        entityId: ticket.id,
        beforeData: {
          isEscalated: ticket.isEscalated,
          escalationLevel: ticket.escalationLevel,
        },
        afterData: {
          isEscalated: true,
          escalationLevel: nextLevel,
          reason: data.reason,
        },
      },
      tx,
    );

    await notifyActiveRoles(
      ["super_admin", "admin"],
      {
        type: "escalation",
        title: `Ticket ${ticket.ticketNumber} Escalated (Level ${nextLevel})`,
        body: data.reason,
        entityType: "ticket",
        entityId: ticket.id,
      },
      tx,
    );
  });
}

/**
 * Evaluates overdue items against configurable escalation thresholds in system_settings
 * (placeholder default: Level 1 auto-escalation once resolutionDueAt is breached).
 */
export async function runAutoEscalationSweep(actor: AuthenticatedActor) {
  assertPermission(actor.role, "tickets:escalate");
  const db = getDb();
  const now = new Date();

  const overdueUnescalated = await db
    .select({
      itemId: schema.complaintItems.id,
      ticketId: schema.complaintItems.ticketId,
      ticketNumber: schema.tickets.ticketNumber,
      itemNumber: schema.complaintItems.itemNumber,
    })
    .from(schema.complaintItems)
    .innerJoin(schema.tickets, eq(schema.complaintItems.ticketId, schema.tickets.id))
    .where(
      and(
        eq(schema.complaintItems.isEscalated, false),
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
    );

  if (overdueUnescalated.length === 0) {
    return { escalatedCount: 0 };
  }

  await db.transaction(async (tx) => {
    for (const row of overdueUnescalated) {
      await tx.insert(schema.escalations).values({
        ticketId: row.ticketId,
        complaintItemId: row.itemId,
        level: 1,
        reason: `Automatic escalation: Item #${row.itemNumber} exceeded SLA resolution deadline.`,
        isAutomatic: true,
        escalatedByUserId: actor.id,
      });

      await tx
        .update(schema.complaintItems)
        .set({ isEscalated: true, updatedAt: now })
        .where(eq(schema.complaintItems.id, row.itemId));

      await tx
        .update(schema.tickets)
        .set({ isEscalated: true, escalationLevel: 1, updatedAt: now })
        .where(eq(schema.tickets.id, row.ticketId));

      await recordAuditLog(
        {
          actorUserId: actor.id,
          actorRole: actor.role,
          action: "ticket.auto_escalated",
          entityType: "complaint_item",
          entityId: row.itemId,
          afterData: { level: 1, ticketNumber: row.ticketNumber },
        },
        tx,
      );
    }

    await notifyActiveRoles(
      ["super_admin", "admin"],
      {
        type: "auto_escalation",
        title: `${overdueUnescalated.length} Overdue Item(s) Escalated`,
        body: "Automatic SLA sweep flagged overdue items for administrative review.",
        entityType: "sla",
        entityId: "sweep",
      },
      tx,
    );
  });

  return { escalatedCount: overdueUnescalated.length };
}

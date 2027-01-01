import { and, asc, desc, eq, ilike, inArray, or, sql } from "drizzle-orm";
import { getDb, schema } from "@/db";
import type { AuthenticatedActor } from "@/lib/auth/session";
import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
  ValidationError,
} from "@/lib/errors";
import {
  generateStaffTrackingCode,
  hashToken,
  verifyTokenHash,
} from "@/lib/security/tokens";
import { formatTicketNumber } from "@/lib/tickets/formatting";
import {
  assertPermission,
  canTransitionStatus,
  deriveOverallTicketStatus,
  hasPermission,
  type TicketStatusValue,
} from "@/permissions";
import { recordAuditLog } from "@/services/audit";
import { dispatchNotifications, notifyActiveRoles } from "@/services/notifications";
import { computeSlaForNewItem } from "@/services/sla";
import {
  addWorkNoteSchema,
  assignItemSchema,
  rejectAssignmentSchema,
  staffTicketActionSchema,
  submitComplaintSchema,
  ticketTrackingLookupSchema,
  updateItemPrioritySchema,
  updateItemStatusSchema,
} from "@/validation/common";

export async function submitPublicTicket(
  input: unknown,
  actor?: AuthenticatedActor | null,
) {
  const data = submitComplaintSchema.parse(input);
  const db = getDb();

  return db.transaction(async (tx) => {
    // Re-verify department & optional device/QR inside transaction
    const [dept] = await tx
      .select()
      .from(schema.departments)
      .where(eq(schema.departments.id, data.departmentId))
      .limit(1);

    if (!dept || !dept.isActive) {
      throw new ValidationError("The selected department is inactive or does not exist.");
    }

    let verifiedDeviceId: string | null = null;
    if (data.deviceId) {
      const [device] = await tx
        .select()
        .from(schema.devices)
        .where(eq(schema.devices.id, data.deviceId))
        .limit(1);

      if (!device || device.status !== "active") {
        throw new ValidationError(
          "This device is inactive or retired. Submit a general department complaint instead.",
        );
      }
      if (device.departmentId !== dept.id) {
        throw new ValidationError("Device does not belong to the selected department.");
      }
      verifiedDeviceId = device.id;
    }

    if (data.qrToken) {
      const tokenHash = hashToken(data.qrToken);
      const [qr] = await tx
        .select()
        .from(schema.qrIdentifiers)
        .where(eq(schema.qrIdentifiers.tokenHash, tokenHash))
        .limit(1);
      if (!qr || !qr.isActive) {
        throw new ValidationError("This QR identifier is invalid or has been revoked.");
      }
    }

    const year = new Date().getFullYear();
    const [seqRow] = await tx
      .insert(schema.ticketSequences)
      .values({ year, lastValue: 1 })
      .onConflictDoUpdate({
        target: schema.ticketSequences.year,
        set: {
          lastValue: sql`${schema.ticketSequences.lastValue} + 1`,
          updatedAt: new Date(),
        },
      })
      .returning();

    if (!seqRow) {
      throw new Error("Failed to allocate ticket sequence number.");
    }

    const ticketNumber = formatTicketNumber(year, seqRow.lastValue);
    const rawTrackingCode = generateStaffTrackingCode();
    const trackingTokenHash = hashToken(rawTrackingCode);

    const [createdTicket] = await tx
      .insert(schema.tickets)
      .values({
        ticketNumber,
        trackingTokenHash,
        reporterName: data.reporterName,
        reporterContact: data.reporterContact,
        departmentId: dept.id,
        deviceId: verifiedDeviceId,
        overallStatus: "new",
        createdByUserId: actor?.id ?? null,
      })
      .returning();

    if (!createdTicket) {
      throw new Error("Failed to insert ticket.");
    }

    const now = new Date();
    const itemValues = await Promise.all(
      data.items.map(async (item, idx) => {
        const sla = await computeSlaForNewItem(dept.id, item.priority, now, tx);
        return {
          ticketId: createdTicket.id,
          itemNumber: idx + 1,
          description: item.description,
          category: item.category,
          priority: item.priority,
          status: "new" as const,
          slaPolicyId: sla.slaPolicyId,
          responseDueAt: sla.responseDueAt,
          resolutionDueAt: sla.resolutionDueAt,
        };
      }),
    );

    const insertedItems = await tx
      .insert(schema.complaintItems)
      .values(itemValues)
      .returning();

    await tx.insert(schema.statusHistory).values(
      insertedItems.map((item) => ({
        ticketId: createdTicket.id,
        complaintItemId: item.id,
        previousStatus: null,
        newStatus: "new" as const,
        actorUserId: actor?.id ?? null,
        actorLabel: actor?.name ?? data.reporterName,
        reason: "Initial complaint submission",
      })),
    );

    await notifyActiveRoles(
      ["super_admin", "admin"],
      {
        type: "ticket_created",
        title: `New Ticket ${ticketNumber}`,
        body: `${dept.name}: ${insertedItems.length} item(s) reported by ${data.reporterName}.`,
        entityType: "ticket",
        entityId: createdTicket.id,
      },
      tx,
    );

    await recordAuditLog(
      {
        actorUserId: actor?.id ?? null,
        actorRole: actor?.role ?? "staff",
        action: "ticket.created",
        entityType: "ticket",
        entityId: createdTicket.id,
        afterData: {
          ticketNumber,
          departmentId: dept.id,
          deviceId: verifiedDeviceId,
          itemCount: insertedItems.length,
        },
      },
      tx,
    );

    return {
      ticketId: createdTicket.id,
      ticketNumber,
      trackingCode: rawTrackingCode,
      itemCount: insertedItems.length,
    };
  });
}

async function loadPublicTicketRelations(ticketId: string) {
  const db = getDb();
  const [items, publicNotes, history] = await Promise.all([
    db
      .select({
        id: schema.complaintItems.id,
        itemNumber: schema.complaintItems.itemNumber,
        description: schema.complaintItems.description,
        category: schema.complaintItems.category,
        priority: schema.complaintItems.priority,
        status: schema.complaintItems.status,
        isEscalated: schema.complaintItems.isEscalated,
        resolutionSummary: schema.complaintItems.resolutionSummary,
        resolvedAt: schema.complaintItems.resolvedAt,
        technicianName: schema.user.name,
      })
      .from(schema.complaintItems)
      .leftJoin(schema.user, eq(schema.complaintItems.assignedTechnicianId, schema.user.id))
      .where(eq(schema.complaintItems.ticketId, ticketId))
      .orderBy(asc(schema.complaintItems.itemNumber)),
    db
      .select({
        id: schema.workNotes.id,
        complaintItemId: schema.workNotes.complaintItemId,
        authorName: schema.workNotes.authorName,
        body: schema.workNotes.body,
        createdAt: schema.workNotes.createdAt,
      })
      .from(schema.workNotes)
      .innerJoin(schema.complaintItems, eq(schema.workNotes.complaintItemId, schema.complaintItems.id))
      .where(
        and(
          eq(schema.complaintItems.ticketId, ticketId),
          eq(schema.workNotes.visibility, "public"),
        ),
      )
      .orderBy(desc(schema.workNotes.createdAt)),
    db
      .select({
        id: schema.statusHistory.id,
        complaintItemId: schema.statusHistory.complaintItemId,
        previousStatus: schema.statusHistory.previousStatus,
        newStatus: schema.statusHistory.newStatus,
        actorLabel: schema.statusHistory.actorLabel,
        reason: schema.statusHistory.reason,
        createdAt: schema.statusHistory.createdAt,
      })
      .from(schema.statusHistory)
      .where(eq(schema.statusHistory.ticketId, ticketId))
      .orderBy(desc(schema.statusHistory.createdAt)),
  ]);

  return { items, publicNotes, history };
}

export async function getActiveTicketSummaryForDevice(deviceId: string) {
  const db = getDb();
  const [ticket] = await db
    .select({
      id: schema.tickets.id,
      ticketNumber: schema.tickets.ticketNumber,
      departmentName: schema.departments.name,
      deviceName: schema.devices.name,
      deviceAssetId: schema.devices.assetId,
      overallStatus: schema.tickets.overallStatus,
      isEscalated: schema.tickets.isEscalated,
      createdAt: schema.tickets.createdAt,
    })
    .from(schema.tickets)
    .innerJoin(schema.departments, eq(schema.tickets.departmentId, schema.departments.id))
    .leftJoin(schema.devices, eq(schema.tickets.deviceId, schema.devices.id))
    .where(
      and(
        eq(schema.tickets.deviceId, deviceId),
        sql`${schema.tickets.overallStatus} <> 'closed'`,
      ),
    )
    .orderBy(desc(schema.tickets.createdAt))
    .limit(1);

  if (!ticket) return null;

  const { items, publicNotes, history } = await loadPublicTicketRelations(ticket.id);
  return {
    ticket: {
      id: ticket.id,
      ticketNumber: ticket.ticketNumber,
      departmentName: ticket.departmentName,
      deviceName: ticket.deviceName,
      deviceAssetId: ticket.deviceAssetId,
      overallStatus: ticket.overallStatus,
      isEscalated: ticket.isEscalated,
      createdAt: ticket.createdAt,
    },
    items,
    publicNotes,
    history,
  };
}

export async function getPublicTicketByTracking(input: unknown) {
  const { ticketNumber, trackingToken } = ticketTrackingLookupSchema.parse(input);
  const db = getDb();

  const [ticket] = await db
    .select({
      id: schema.tickets.id,
      ticketNumber: schema.tickets.ticketNumber,
      trackingTokenHash: schema.tickets.trackingTokenHash,
      reporterName: schema.tickets.reporterName,
      departmentName: schema.departments.name,
      deviceName: schema.devices.name,
      deviceAssetId: schema.devices.assetId,
      overallStatus: schema.tickets.overallStatus,
      isEscalated: schema.tickets.isEscalated,
      confirmedAt: schema.tickets.confirmedAt,
      closedAt: schema.tickets.closedAt,
      createdAt: schema.tickets.createdAt,
      updatedAt: schema.tickets.updatedAt,
    })
    .from(schema.tickets)
    .innerJoin(schema.departments, eq(schema.tickets.departmentId, schema.departments.id))
    .leftJoin(schema.devices, eq(schema.tickets.deviceId, schema.devices.id))
    .where(eq(schema.tickets.ticketNumber, ticketNumber))
    .limit(1);

  if (!ticket || !verifyTokenHash(trackingToken, ticket.trackingTokenHash)) {
    throw new NotFoundError("No ticket matched that reference and tracking code.");
  }

  const { items, publicNotes, history } = await loadPublicTicketRelations(ticket.id);

  return {
    ticket: {
      id: ticket.id,
      ticketNumber: ticket.ticketNumber,
      reporterName: ticket.reporterName,
      departmentName: ticket.departmentName,
      deviceName: ticket.deviceName,
      deviceAssetId: ticket.deviceAssetId,
      overallStatus: ticket.overallStatus,
      isEscalated: ticket.isEscalated,
      confirmedAt: ticket.confirmedAt,
      closedAt: ticket.closedAt,
      createdAt: ticket.createdAt,
      updatedAt: ticket.updatedAt,
    },
    items,
    publicNotes,
    history,
  };
}

async function authorizeStaffTicketTx(
  tx: Pick<ReturnType<typeof getDb>, "select">,
  ticket: typeof schema.tickets.$inferSelect | undefined,
  trackingToken?: string,
  qrToken?: string,
) {
  if (!ticket) {
    throw new NotFoundError("Ticket not found.");
  }
  if (qrToken) {
    const tokenHash = hashToken(qrToken);
    const [qr] = await tx
      .select({ deviceId: schema.qrIdentifiers.deviceId, isActive: schema.qrIdentifiers.isActive })
      .from(schema.qrIdentifiers)
      .where(eq(schema.qrIdentifiers.tokenHash, tokenHash))
      .limit(1);
    if (!qr || !qr.isActive || ticket.deviceId !== qr.deviceId) {
      throw new NotFoundError("QR label does not match this ticket.");
    }
    return;
  }
  if (!trackingToken || !verifyTokenHash(trackingToken, ticket.trackingTokenHash)) {
    throw new NotFoundError("Invalid ticket reference or tracking code.");
  }
}

export async function confirmPublicTicketResolution(input: unknown) {
  const data = staffTicketActionSchema.parse(input);
  const db = getDb();

  return db.transaction(async (tx) => {
    const [ticket] = await tx
      .select()
      .from(schema.tickets)
      .where(eq(schema.tickets.ticketNumber, data.ticketNumber))
      .limit(1);

    await authorizeStaffTicketTx(tx, ticket, data.trackingToken, data.qrToken);
    if (!ticket) {
      throw new NotFoundError("Ticket not found.");
    }

    if (ticket.overallStatus !== "resolved") {
      throw new ConflictError("Only resolved tickets can be confirmed and closed.");
    }

    const items = await tx
      .select()
      .from(schema.complaintItems)
      .where(eq(schema.complaintItems.ticketId, ticket.id));

    const now = new Date();
    for (const item of items) {
      if (item.status === "resolved") {
        if (!canTransitionStatus(item.status, "closed", "staff_token")) {
          throw new ConflictError("Item cannot be closed from its current state.");
        }
        await tx
          .update(schema.complaintItems)
          .set({ status: "closed", updatedAt: now })
          .where(eq(schema.complaintItems.id, item.id));

        await tx.insert(schema.statusHistory).values({
          ticketId: ticket.id,
          complaintItemId: item.id,
          previousStatus: item.status,
          newStatus: "closed",
          actorLabel: ticket.reporterName,
          reason: "Resolution confirmed by reporter",
        });
      }
    }

    await tx
      .update(schema.tickets)
      .set({
        overallStatus: "closed",
        confirmedAt: now,
        closedAt: now,
        updatedAt: now,
      })
      .where(eq(schema.tickets.id, ticket.id));

    await recordAuditLog(
      {
        actorRole: "staff",
        action: "ticket.confirmed_closed",
        entityType: "ticket",
        entityId: ticket.id,
        beforeData: { overallStatus: ticket.overallStatus },
        afterData: { overallStatus: "closed" },
      },
      tx,
    );

    return { overallStatus: "closed" as const };
  });
}

export async function reopenPublicTicket(input: unknown) {
  const data = staffTicketActionSchema.parse(input);
  if (!data.reason || data.reason.trim().length < 5) {
    throw new ValidationError("Provide a reason of at least 5 characters to reopen an issue.");
  }

  const db = getDb();

  return db.transaction(async (tx) => {
    const [ticket] = await tx
      .select()
      .from(schema.tickets)
      .where(eq(schema.tickets.ticketNumber, data.ticketNumber))
      .limit(1);

    await authorizeStaffTicketTx(tx, ticket, data.trackingToken, data.qrToken);
    if (!ticket) {
      throw new NotFoundError("Ticket not found.");
    }

    const items = await tx
      .select()
      .from(schema.complaintItems)
      .where(eq(schema.complaintItems.ticketId, ticket.id));

    const targets = data.complaintItemId
      ? items.filter((i) => i.id === data.complaintItemId)
      : items.filter((i) => i.status === "resolved" || i.status === "closed");

    if (targets.length === 0) {
      throw new ConflictError("No resolved or closed complaint items are eligible to reopen.");
    }

    const now = new Date();
    const nextStatuses = new Map<string, TicketStatusValue>(
      items.map((i) => [i.id, i.status]),
    );

    for (const target of targets) {
      if (!canTransitionStatus(target.status, "reopened", "staff_token")) {
        throw new ConflictError(`Item #${target.itemNumber} cannot be reopened from ${target.status}.`);
      }

      await tx
        .update(schema.complaintItems)
        .set({ status: "reopened", updatedAt: now })
        .where(eq(schema.complaintItems.id, target.id));

      await tx.insert(schema.statusHistory).values({
        ticketId: ticket.id,
        complaintItemId: target.id,
        previousStatus: target.status,
        newStatus: "reopened",
        actorLabel: ticket.reporterName,
        reason: data.reason,
      });

      nextStatuses.set(target.id, "reopened");
    }

    const derived = deriveOverallTicketStatus(Array.from(nextStatuses.values()));

    await tx
      .update(schema.tickets)
      .set({
        overallStatus: derived,
        confirmedAt: null,
        closedAt: null,
        updatedAt: now,
      })
      .where(eq(schema.tickets.id, ticket.id));

    await recordAuditLog(
      {
        actorRole: "staff",
        action: "ticket.reopened",
        entityType: "ticket",
        entityId: ticket.id,
        beforeData: { overallStatus: ticket.overallStatus },
        afterData: { overallStatus: derived, reason: data.reason },
      },
      tx,
    );

    return { overallStatus: derived };
  });
}

export interface TicketListFilters {
  query?: string;
  status?: string;
  escalatedOnly?: boolean;
  limit?: number;
  offset?: number;
}

export async function listTicketsForActor(
  actor: AuthenticatedActor,
  filters: TicketListFilters = {},
) {
  if (!process.env.DATABASE_URL) return [];
  const db = getDb();

  const canViewAll = hasPermission(actor.role, "tickets:view_all");
  const conditions = [];

  if (!canViewAll) {
    const assignedTicketRows = await db
      .selectDistinct({ ticketId: schema.complaintItems.ticketId })
      .from(schema.complaintItems)
      .where(eq(schema.complaintItems.assignedTechnicianId, actor.id));
    const ticketIds = assignedTicketRows.map((r) => r.ticketId);
    if (ticketIds.length === 0) return [];
    conditions.push(inArray(schema.tickets.id, ticketIds));
  }

  if (filters.status && filters.status !== "ALL") {
    conditions.push(eq(schema.tickets.overallStatus, filters.status as TicketStatusValue));
  }

  if (filters.escalatedOnly) {
    conditions.push(eq(schema.tickets.isEscalated, true));
  }

  if (filters.query && filters.query.trim().length > 0) {
    const q = `%${filters.query.trim()}%`;
    conditions.push(
      or(
        ilike(schema.tickets.ticketNumber, q),
        ilike(schema.tickets.reporterName, q),
        ilike(schema.departments.name, q),
      ),
    );
  }

  const baseQuery = db
    .select({
      id: schema.tickets.id,
      ticketNumber: schema.tickets.ticketNumber,
      reporterName: schema.tickets.reporterName,
      departmentName: schema.departments.name,
      deviceAssetId: schema.devices.assetId,
      deviceName: schema.devices.name,
      overallStatus: schema.tickets.overallStatus,
      isEscalated: schema.tickets.isEscalated,
      createdAt: schema.tickets.createdAt,
      itemCount: sql<number>`count(${schema.complaintItems.id})::int`,
    })
    .from(schema.tickets)
    .innerJoin(schema.departments, eq(schema.tickets.departmentId, schema.departments.id))
    .leftJoin(schema.devices, eq(schema.tickets.deviceId, schema.devices.id))
    .leftJoin(schema.complaintItems, eq(schema.complaintItems.ticketId, schema.tickets.id))
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .groupBy(
      schema.tickets.id,
      schema.departments.name,
      schema.devices.assetId,
      schema.devices.name,
    )
    .orderBy(desc(schema.tickets.createdAt))
    .limit(filters.limit ?? 50)
    .offset(filters.offset ?? 0);

  return baseQuery;
}

export async function getTicketDetailForActor(
  actor: AuthenticatedActor,
  ticketId: string,
) {
  if (!process.env.DATABASE_URL) return null;
  const db = getDb();

  const [ticket] = await db
    .select({
      id: schema.tickets.id,
      ticketNumber: schema.tickets.ticketNumber,
      reporterName: schema.tickets.reporterName,
      reporterContact: schema.tickets.reporterContact,
      departmentId: schema.tickets.departmentId,
      departmentName: schema.departments.name,
      deviceId: schema.tickets.deviceId,
      deviceAssetId: schema.devices.assetId,
      deviceName: schema.devices.name,
      overallStatus: schema.tickets.overallStatus,
      isEscalated: schema.tickets.isEscalated,
      escalationLevel: schema.tickets.escalationLevel,
      confirmedAt: schema.tickets.confirmedAt,
      closedAt: schema.tickets.closedAt,
      createdAt: schema.tickets.createdAt,
      updatedAt: schema.tickets.updatedAt,
    })
    .from(schema.tickets)
    .innerJoin(schema.departments, eq(schema.tickets.departmentId, schema.departments.id))
    .leftJoin(schema.devices, eq(schema.tickets.deviceId, schema.devices.id))
    .where(eq(schema.tickets.id, ticketId))
    .limit(1);

  if (!ticket) return null;

  const items = await db
    .select({
      id: schema.complaintItems.id,
      itemNumber: schema.complaintItems.itemNumber,
      description: schema.complaintItems.description,
      category: schema.complaintItems.category,
      priority: schema.complaintItems.priority,
      status: schema.complaintItems.status,
      isEscalated: schema.complaintItems.isEscalated,
      assignedTechnicianId: schema.complaintItems.assignedTechnicianId,
      assignedTechnicianName: schema.user.name,
      resolutionSummary: schema.complaintItems.resolutionSummary,
      resolvedAt: schema.complaintItems.resolvedAt,
      createdAt: schema.complaintItems.createdAt,
    })
    .from(schema.complaintItems)
    .leftJoin(schema.user, eq(schema.complaintItems.assignedTechnicianId, schema.user.id))
    .where(eq(schema.complaintItems.ticketId, ticketId))
    .orderBy(asc(schema.complaintItems.itemNumber));

  const canViewAll = hasPermission(actor.role, "tickets:view_all");
  if (!canViewAll) {
    const ownsAtLeastOne = items.some((i) => i.assignedTechnicianId === actor.id);
    if (!ownsAtLeastOne) {
      throw new ForbiddenError("You are not assigned to this ticket.");
    }
  }

  const itemIds = items.map((i) => i.id);
  const [notes, assignments, history] = await Promise.all([
    itemIds.length > 0
      ? db
          .select()
          .from(schema.workNotes)
          .where(inArray(schema.workNotes.complaintItemId, itemIds))
          .orderBy(desc(schema.workNotes.createdAt))
      : [],
    itemIds.length > 0
      ? db
          .select({
            id: schema.ticketAssignments.id,
            complaintItemId: schema.ticketAssignments.complaintItemId,
            technicianId: schema.ticketAssignments.technicianId,
            technicianName: schema.user.name,
            decisionStatus: schema.ticketAssignments.decisionStatus,
            rejectionReason: schema.ticketAssignments.rejectionReason,
            deadlineAt: schema.ticketAssignments.deadlineAt,
            respondedAt: schema.ticketAssignments.respondedAt,
            createdAt: schema.ticketAssignments.createdAt,
          })
          .from(schema.ticketAssignments)
          .innerJoin(schema.user, eq(schema.ticketAssignments.technicianId, schema.user.id))
          .where(inArray(schema.ticketAssignments.complaintItemId, itemIds))
          .orderBy(desc(schema.ticketAssignments.createdAt))
      : [],
    db
      .select()
      .from(schema.statusHistory)
      .where(eq(schema.statusHistory.ticketId, ticketId))
      .orderBy(desc(schema.statusHistory.createdAt)),
  ]);

  return { ticket, items, notes, assignments, history };
}

export async function assignComplaintItem(
  actor: AuthenticatedActor,
  input: unknown,
) {
  assertPermission(actor.role, "tickets:assign");
  const data = assignItemSchema.parse(input);
  const db = getDb();

  return db.transaction(async (tx) => {
    const [item] = await tx
      .select()
      .from(schema.complaintItems)
      .where(eq(schema.complaintItems.id, data.complaintItemId))
      .limit(1);

    if (!item) throw new NotFoundError("Complaint item not found.");

    if (!canTransitionStatus(item.status, "assigned", actor.role)) {
      throw new ConflictError(`Cannot assign item in status "${item.status}".`);
    }

    const [tech] = await tx
      .select()
      .from(schema.user)
      .where(eq(schema.user.id, data.technicianId))
      .limit(1);

    if (!tech || !tech.isActive) {
      throw new ValidationError("Selected technician is inactive or does not exist.");
    }

    await tx
      .update(schema.ticketAssignments)
      .set({ decisionStatus: "reassigned", respondedAt: new Date() })
      .where(
        and(
          eq(schema.ticketAssignments.complaintItemId, item.id),
          eq(schema.ticketAssignments.decisionStatus, "pending"),
        ),
      );

    await tx.insert(schema.ticketAssignments).values({
      complaintItemId: item.id,
      technicianId: tech.id,
      assignedByUserId: actor.id,
      decisionStatus: "pending",
      deadlineAt: data.deadlineAt ? new Date(data.deadlineAt) : null,
    });

    await tx
      .update(schema.complaintItems)
      .set({
        assignedTechnicianId: tech.id,
        status: "assigned",
        updatedAt: new Date(),
      })
      .where(eq(schema.complaintItems.id, item.id));

    const siblingItems = await tx
      .select({ id: schema.complaintItems.id, status: schema.complaintItems.status })
      .from(schema.complaintItems)
      .where(eq(schema.complaintItems.ticketId, item.ticketId));

    const overallStatus = deriveOverallTicketStatus(
      siblingItems.map((s) => (s.id === item.id ? "assigned" : s.status)),
    );

    await tx
      .update(schema.tickets)
      .set({ overallStatus, updatedAt: new Date() })
      .where(eq(schema.tickets.id, item.ticketId));

    await tx.insert(schema.statusHistory).values({
      ticketId: item.ticketId,
      complaintItemId: item.id,
      previousStatus: item.status,
      newStatus: "assigned",
      actorUserId: actor.id,
      actorLabel: actor.name,
      reason: `Assigned to ${tech.name}`,
    });

    await recordAuditLog(
      {
        actorUserId: actor.id,
        actorRole: actor.role,
        action: "complaint_item.assigned",
        entityType: "complaint_item",
        entityId: item.id,
        beforeData: {
          assignedTechnicianId: item.assignedTechnicianId,
          status: item.status,
        },
        afterData: {
          assignedTechnicianId: tech.id,
          status: "assigned",
        },
      },
      tx,
    );

    await dispatchNotifications(
      [
        {
          userId: tech.id,
          type: "assignment",
          title: `Assigned Item #${item.itemNumber}`,
          body: item.description.slice(0, 120),
          entityType: "ticket",
          entityId: item.ticketId,
        },
      ],
      tx,
    );

    return { status: "assigned" as const, overallStatus };
  });
}

export async function rejectComplaintAssignment(
  actor: AuthenticatedActor,
  input: unknown,
) {
  const data = rejectAssignmentSchema.parse(input);
  const db = getDb();

  return db.transaction(async (tx) => {
    const [item] = await tx
      .select()
      .from(schema.complaintItems)
      .where(eq(schema.complaintItems.id, data.complaintItemId))
      .limit(1);

    if (!item) throw new NotFoundError("Complaint item not found.");

    if (actor.role === "technician" && item.assignedTechnicianId !== actor.id) {
      throw new ForbiddenError("You can only reject assignments assigned to you.");
    }
    if (!canTransitionStatus(item.status, "new", actor.role)) {
      throw new ConflictError(`Cannot reject item from status "${item.status}".`);
    }

    const now = new Date();
    await tx
      .update(schema.ticketAssignments)
      .set({
        decisionStatus: "rejected",
        rejectionReason: data.reason,
        respondedAt: now,
      })
      .where(
        and(
          eq(schema.ticketAssignments.complaintItemId, item.id),
          eq(schema.ticketAssignments.decisionStatus, "pending"),
        ),
      );

    await tx
      .update(schema.complaintItems)
      .set({
        assignedTechnicianId: null,
        status: "new",
        updatedAt: now,
      })
      .where(eq(schema.complaintItems.id, item.id));

    const siblingItems = await tx
      .select({ id: schema.complaintItems.id, status: schema.complaintItems.status })
      .from(schema.complaintItems)
      .where(eq(schema.complaintItems.ticketId, item.ticketId));

    const overallStatus = deriveOverallTicketStatus(
      siblingItems.map((s) => (s.id === item.id ? "new" : s.status)),
    );

    await tx
      .update(schema.tickets)
      .set({ overallStatus, updatedAt: now })
      .where(eq(schema.tickets.id, item.ticketId));

    await tx.insert(schema.statusHistory).values({
      ticketId: item.ticketId,
      complaintItemId: item.id,
      previousStatus: item.status,
      newStatus: "new",
      actorUserId: actor.id,
      actorLabel: actor.name,
      reason: `Rejected: ${data.reason}`,
    });

    await recordAuditLog(
      {
        actorUserId: actor.id,
        actorRole: actor.role,
        action: "complaint_item.assignment_rejected",
        entityType: "complaint_item",
        entityId: item.id,
        beforeData: { status: item.status, assignedTechnicianId: item.assignedTechnicianId },
        afterData: { status: "new", reason: data.reason },
      },
      tx,
    );

    return { status: "new" as const, overallStatus };
  });
}

export async function transitionComplaintItemStatus(
  actor: AuthenticatedActor,
  input: unknown,
) {
  const data = updateItemStatusSchema.parse(input);
  const db = getDb();

  if (data.status === "on_hold" && (!data.reason || data.reason.trim().length < 5)) {
    throw new ValidationError("Provide a reason of at least 5 characters to place work on hold.");
  }
  if (
    data.status === "resolved" &&
    (!data.resolutionSummary || data.resolutionSummary.trim().length < 5)
  ) {
    throw new ValidationError("Provide resolution details (at least 5 characters) to mark resolved.");
  }

  return db.transaction(async (tx) => {
    const [item] = await tx
      .select()
      .from(schema.complaintItems)
      .where(eq(schema.complaintItems.id, data.complaintItemId))
      .limit(1);

    if (!item) throw new NotFoundError("Complaint item not found.");

    if (actor.role === "technician" && item.assignedTechnicianId !== actor.id) {
      throw new ForbiddenError("You can only update items assigned to you.");
    }

    if (!canTransitionStatus(item.status, data.status, actor.role)) {
      throw new ConflictError(
        `Transition from "${item.status}" to "${data.status}" is not permitted for role "${actor.role}".`,
      );
    }

    const now = new Date();
    if (item.status === "assigned" && data.status === "accepted") {
      await tx
        .update(schema.ticketAssignments)
        .set({ decisionStatus: "accepted", respondedAt: now })
        .where(
          and(
            eq(schema.ticketAssignments.complaintItemId, item.id),
            eq(schema.ticketAssignments.decisionStatus, "pending"),
          ),
        );
    }

    await tx
      .update(schema.complaintItems)
      .set({
        status: data.status,
        firstRespondedAt: item.firstRespondedAt ?? now,
        resolvedAt: data.status === "resolved" ? now : item.resolvedAt,
        resolutionSummary:
          data.status === "resolved" ? data.resolutionSummary! : item.resolutionSummary,
        updatedAt: now,
      })
      .where(eq(schema.complaintItems.id, item.id));

    const siblingItems = await tx
      .select({ id: schema.complaintItems.id, status: schema.complaintItems.status })
      .from(schema.complaintItems)
      .where(eq(schema.complaintItems.ticketId, item.ticketId));

    const overallStatus = deriveOverallTicketStatus(
      siblingItems.map((s) => (s.id === item.id ? data.status : s.status)),
    );

    await tx
      .update(schema.tickets)
      .set({ overallStatus, updatedAt: now })
      .where(eq(schema.tickets.id, item.ticketId));

    await tx.insert(schema.statusHistory).values({
      ticketId: item.ticketId,
      complaintItemId: item.id,
      previousStatus: item.status,
      newStatus: data.status,
      actorUserId: actor.id,
      actorLabel: actor.name,
      reason: data.reason ?? data.resolutionSummary ?? null,
    });

    await recordAuditLog(
      {
        actorUserId: actor.id,
        actorRole: actor.role,
        action: "complaint_item.status_changed",
        entityType: "complaint_item",
        entityId: item.id,
        beforeData: { status: item.status },
        afterData: { status: data.status, reason: data.reason ?? null },
      },
      tx,
    );

    return { status: data.status, overallStatus };
  });
}

export async function updateComplaintItemPriority(
  actor: AuthenticatedActor,
  input: unknown,
) {
  assertPermission(actor.role, "tickets:priority");
  const data = updateItemPrioritySchema.parse(input);
  const db = getDb();

  return db.transaction(async (tx) => {
    const [item] = await tx
      .select()
      .from(schema.complaintItems)
      .where(eq(schema.complaintItems.id, data.complaintItemId))
      .limit(1);

    if (!item) throw new NotFoundError("Complaint item not found.");

    await tx
      .update(schema.complaintItems)
      .set({ priority: data.priority, updatedAt: new Date() })
      .where(eq(schema.complaintItems.id, item.id));

    await recordAuditLog(
      {
        actorUserId: actor.id,
        actorRole: actor.role,
        action: "complaint_item.priority_changed",
        entityType: "complaint_item",
        entityId: item.id,
        beforeData: { priority: item.priority },
        afterData: { priority: data.priority, reason: data.reason ?? null },
      },
      tx,
    );
  });
}

export async function addComplaintWorkNote(
  actor: AuthenticatedActor,
  input: unknown,
) {
  const data = addWorkNoteSchema.parse(input);
  const db = getDb();

  return db.transaction(async (tx) => {
    const [item] = await tx
      .select()
      .from(schema.complaintItems)
      .where(eq(schema.complaintItems.id, data.complaintItemId))
      .limit(1);

    if (!item) throw new NotFoundError("Complaint item not found.");

    if (actor.role === "technician" && item.assignedTechnicianId !== actor.id) {
      throw new ForbiddenError("You can only add notes to your assigned complaint items.");
    }

    const [created] = await tx
      .insert(schema.workNotes)
      .values({
        complaintItemId: item.id,
        authorUserId: actor.id,
        authorName: actor.name,
        visibility: data.visibility,
        body: data.body,
      })
      .returning();

    await recordAuditLog(
      {
        actorUserId: actor.id,
        actorRole: actor.role,
        action: "complaint_item.work_note_added",
        entityType: "complaint_item",
        entityId: item.id,
        afterData: { visibility: data.visibility },
      },
      tx,
    );

    return created;
  });
}

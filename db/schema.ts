import {
  boolean,
  date,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

export const userRoleEnum = pgEnum("user_role", ["super_admin", "admin", "technician"]);
export const deviceStatusEnum = pgEnum("device_status", ["active", "inactive", "retired"]);
export const priorityLevelEnum = pgEnum("priority_level", ["low", "medium", "high", "critical"]);
export const ticketStatusEnum = pgEnum("ticket_status", [
  "new",
  "assigned",
  "accepted",
  "in_progress",
  "on_hold",
  "resolved",
  "closed",
  "reopened",
]);
export const assignmentDecisionEnum = pgEnum("assignment_decision", [
  "pending",
  "accepted",
  "rejected",
  "reassigned",
]);
export const workNoteVisibilityEnum = pgEnum("work_note_visibility", ["internal", "public"]);

export const departments = pgTable(
  "departments",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    code: text("code").notNull(),
    name: text("name").notNull(),
    description: text("description"),
    headName: text("head_name"),
    contactInfo: text("contact_info"),
    isActive: boolean("is_active").default(true).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [uniqueIndex("departments_code_uidx").on(t.code)],
);

/* Better Auth core tables + domain role/department fields */
export const user = pgTable(
  "user",
  {
    id: text("id").primaryKey(),
    name: text("name").notNull(),
    username: text("username").unique(),
    displayUsername: text("display_username"),
    email: text("email").notNull().unique(),
    emailVerified: boolean("email_verified").default(false).notNull(),
    image: text("image"),
    phoneNumber: text("phone_number"),
    role: userRoleEnum("role").default("technician").notNull(),
    departmentId: uuid("department_id").references(() => departments.id, {
      onDelete: "set null",
    }),
    isActive: boolean("is_active").default(true).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("user_role_idx").on(t.role), index("user_dept_idx").on(t.departmentId)],
);

export const session = pgTable(
  "session",
  {
    id: text("id").primaryKey(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    token: text("token").notNull().unique(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
  },
  (t) => [index("session_user_id_idx").on(t.userId)],
);

export const account = pgTable(
  "account",
  {
    id: text("id").primaryKey(),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: timestamp("access_token_expires_at", { withTimezone: true }),
    refreshTokenExpiresAt: timestamp("refresh_token_expires_at", { withTimezone: true }),
    scope: text("scope"),
    password: text("password"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("account_user_id_idx").on(t.userId)],
);

export const verification = pgTable(
  "verification",
  {
    id: text("id").primaryKey(),
    identifier: text("identifier").notNull(),
    value: text("value").notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("verification_identifier_idx").on(t.identifier)],
);

export const deviceCategories = pgTable(
  "device_categories",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    slug: text("slug").notNull(),
    name: text("name").notNull(),
    isActive: boolean("is_active").default(true).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [uniqueIndex("device_categories_slug_uidx").on(t.slug)],
);

export const devices = pgTable(
  "devices",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    assetId: text("asset_id").notNull(),
    name: text("name").notNull(),
    categoryId: uuid("category_id")
      .notNull()
      .references(() => deviceCategories.id, { onDelete: "restrict" }),
    departmentId: uuid("department_id")
      .notNull()
      .references(() => departments.id, { onDelete: "restrict" }),
    manufacturer: text("manufacturer"),
    model: text("model"),
    serialNumber: text("serial_number"),
    building: text("building"),
    floor: text("floor"),
    room: text("room"),
    locationNote: text("location_note"),
    ipAddress: text("ip_address"),
    purchaseDate: date("purchase_date"),
    warrantyInfo: text("warranty_info"),
    status: deviceStatusEnum("status").default("active").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    uniqueIndex("devices_asset_id_uidx").on(t.assetId),
    index("devices_department_idx").on(t.departmentId),
    index("devices_category_idx").on(t.categoryId),
    index("devices_status_idx").on(t.status),
  ],
);

export const qrIdentifiers = pgTable(
  "qr_identifiers",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    deviceId: uuid("device_id")
      .notNull()
      .references(() => devices.id, { onDelete: "cascade" }),
    qrToken: text("qr_token").notNull(),
    tokenHash: text("token_hash").notNull(),
    publicCode: text("public_code").notNull(),
    isActive: boolean("is_active").default(true).notNull(),
    createdByUserId: text("created_by_user_id").references(() => user.id, {
      onDelete: "set null",
    }),
    revokedByUserId: text("revoked_by_user_id").references(() => user.id, {
      onDelete: "set null",
    }),
    revokedAt: timestamp("revoked_at", { withTimezone: true }),
    revokeReason: text("revoke_reason"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    uniqueIndex("qr_identifiers_qr_token_uidx").on(t.qrToken),
    uniqueIndex("qr_identifiers_token_hash_uidx").on(t.tokenHash),
    uniqueIndex("qr_identifiers_public_code_uidx").on(t.publicCode),
    index("qr_identifiers_device_idx").on(t.deviceId),
    index("qr_identifiers_active_idx").on(t.isActive),
  ],
);

export const ticketSequences = pgTable("ticket_sequences", {
  year: integer("year").primaryKey(),
  lastValue: integer("last_value").default(0).notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export const slaPolicies = pgTable(
  "sla_policies",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    name: text("name").notNull(),
    departmentId: uuid("department_id").references(() => departments.id, {
      onDelete: "cascade",
    }),
    priority: priorityLevelEnum("priority"),
    responseHours: integer("response_hours").default(4).notNull(),
    resolutionWorkingDays: integer("resolution_working_days").default(7).notNull(),
    workStartHhmm: text("work_start_hhmm").default("09:00").notNull(),
    workEndHhmm: text("work_end_hhmm").default("17:00").notNull(),
    /* Bitmask: Sun=1, Mon=2, Tue=4, Wed=8, Thu=16, Fri=32, Sat=64 (Mon-Fri = 62) */
    workingDaysMask: integer("working_days_mask").default(62).notNull(),
    warningThresholdPct: integer("warning_threshold_pct").default(75).notNull(),
    isActive: boolean("is_active").default(true).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("sla_policies_dept_priority_idx").on(t.departmentId, t.priority)],
);

export const holidays = pgTable(
  "holidays",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    holidayDate: date("holiday_date").notNull(),
    name: text("name").notNull(),
    departmentId: uuid("department_id").references(() => departments.id, {
      onDelete: "cascade",
    }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("holidays_date_dept_idx").on(t.holidayDate, t.departmentId)],
);

export const tickets = pgTable(
  "tickets",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    ticketNumber: text("ticket_number").notNull(),
    trackingTokenHash: text("tracking_token_hash").notNull(),
    reporterName: text("reporter_name").notNull(),
    reporterContact: text("reporter_contact").notNull(),
    departmentId: uuid("department_id")
      .notNull()
      .references(() => departments.id, { onDelete: "restrict" }),
    deviceId: uuid("device_id").references(() => devices.id, {
      onDelete: "set null",
    }),
    overallStatus: ticketStatusEnum("overall_status").default("new").notNull(),
    isEscalated: boolean("is_escalated").default(false).notNull(),
    escalationLevel: integer("escalation_level").default(0).notNull(),
    createdByUserId: text("created_by_user_id").references(() => user.id, {
      onDelete: "set null",
    }),
    confirmedAt: timestamp("confirmed_at", { withTimezone: true }),
    closedAt: timestamp("closed_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    uniqueIndex("tickets_number_uidx").on(t.ticketNumber),
    uniqueIndex("tickets_tracking_hash_uidx").on(t.trackingTokenHash),
    index("tickets_dept_idx").on(t.departmentId),
    index("tickets_device_idx").on(t.deviceId),
    index("tickets_status_idx").on(t.overallStatus),
    index("tickets_created_at_idx").on(t.createdAt),
  ],
);

export const complaintItems = pgTable(
  "complaint_items",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    ticketId: uuid("ticket_id")
      .notNull()
      .references(() => tickets.id, { onDelete: "cascade" }),
    itemNumber: integer("item_number").notNull(),
    description: text("description").notNull(),
    category: text("category").notNull(),
    priority: priorityLevelEnum("priority").default("medium").notNull(),
    status: ticketStatusEnum("status").default("new").notNull(),
    isEscalated: boolean("is_escalated").default(false).notNull(),
    assignedTechnicianId: text("assigned_technician_id").references(() => user.id, {
      onDelete: "set null",
    }),
    slaPolicyId: uuid("sla_policy_id").references(() => slaPolicies.id, {
      onDelete: "set null",
    }),
    responseDueAt: timestamp("response_due_at", { withTimezone: true }),
    firstRespondedAt: timestamp("first_responded_at", { withTimezone: true }),
    resolutionDueAt: timestamp("resolution_due_at", { withTimezone: true }),
    resolvedAt: timestamp("resolved_at", { withTimezone: true }),
    resolutionSummary: text("resolution_summary"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    uniqueIndex("complaint_items_ticket_item_uidx").on(t.ticketId, t.itemNumber),
    index("complaint_items_tech_idx").on(t.assignedTechnicianId),
    index("complaint_items_status_idx").on(t.status),
    index("complaint_items_priority_idx").on(t.priority),
    index("complaint_items_due_idx").on(t.resolutionDueAt),
  ],
);

export const ticketAssignments = pgTable(
  "ticket_assignments",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    complaintItemId: uuid("complaint_item_id")
      .notNull()
      .references(() => complaintItems.id, { onDelete: "cascade" }),
    technicianId: text("technician_id")
      .notNull()
      .references(() => user.id, { onDelete: "restrict" }),
    assignedByUserId: text("assigned_by_user_id")
      .notNull()
      .references(() => user.id, { onDelete: "restrict" }),
    decisionStatus: assignmentDecisionEnum("decision_status").default("pending").notNull(),
    rejectionReason: text("rejection_reason"),
    deadlineAt: timestamp("deadline_at", { withTimezone: true }),
    respondedAt: timestamp("responded_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    index("ticket_assignments_item_idx").on(t.complaintItemId),
    index("ticket_assignments_tech_idx").on(t.technicianId),
  ],
);

export const statusHistory = pgTable(
  "status_history",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    ticketId: uuid("ticket_id")
      .notNull()
      .references(() => tickets.id, { onDelete: "cascade" }),
    complaintItemId: uuid("complaint_item_id").references(() => complaintItems.id, {
      onDelete: "cascade",
    }),
    previousStatus: ticketStatusEnum("previous_status"),
    newStatus: ticketStatusEnum("new_status").notNull(),
    actorUserId: text("actor_user_id").references(() => user.id, {
      onDelete: "set null",
    }),
    actorLabel: text("actor_label").notNull(),
    reason: text("reason"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    index("status_history_ticket_idx").on(t.ticketId),
    index("status_history_item_idx").on(t.complaintItemId),
  ],
);

export const workNotes = pgTable(
  "work_notes",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    complaintItemId: uuid("complaint_item_id")
      .notNull()
      .references(() => complaintItems.id, { onDelete: "cascade" }),
    authorUserId: text("author_user_id").references(() => user.id, {
      onDelete: "set null",
    }),
    authorName: text("author_name").notNull(),
    visibility: workNoteVisibilityEnum("visibility").default("internal").notNull(),
    body: text("body").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("work_notes_item_idx").on(t.complaintItemId)],
);

export const attachments = pgTable(
  "attachments",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    ticketId: uuid("ticket_id")
      .notNull()
      .references(() => tickets.id, { onDelete: "cascade" }),
    complaintItemId: uuid("complaint_item_id").references(() => complaintItems.id, {
      onDelete: "cascade",
    }),
    uploadedByUserId: text("uploaded_by_user_id").references(() => user.id, {
      onDelete: "set null",
    }),
    storageKey: text("storage_key").notNull(),
    originalFilename: text("original_filename").notNull(),
    mimeType: text("mime_type").notNull(),
    byteSize: integer("byte_size").notNull(),
    contentBase64: text("content_base64"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    uniqueIndex("attachments_storage_key_uidx").on(t.storageKey),
    index("attachments_ticket_idx").on(t.ticketId),
  ],
);

export const slaExtensions = pgTable(
  "sla_extensions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    complaintItemId: uuid("complaint_item_id")
      .notNull()
      .references(() => complaintItems.id, { onDelete: "cascade" }),
    requestedByUserId: text("requested_by_user_id").references(() => user.id, {
      onDelete: "set null",
    }),
    authorizedByUserId: text("authorized_by_user_id")
      .notNull()
      .references(() => user.id, { onDelete: "restrict" }),
    previousDueAt: timestamp("previous_due_at", { withTimezone: true }).notNull(),
    newDueAt: timestamp("new_due_at", { withTimezone: true }).notNull(),
    reason: text("reason").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("sla_extensions_item_idx").on(t.complaintItemId)],
);

export const escalations = pgTable(
  "escalations",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    ticketId: uuid("ticket_id")
      .notNull()
      .references(() => tickets.id, { onDelete: "cascade" }),
    complaintItemId: uuid("complaint_item_id").references(() => complaintItems.id, {
      onDelete: "cascade",
    }),
    level: integer("level").default(1).notNull(),
    reason: text("reason").notNull(),
    isAutomatic: boolean("is_automatic").default(false).notNull(),
    escalatedByUserId: text("escalated_by_user_id").references(() => user.id, {
      onDelete: "set null",
    }),
    escalatedToUserId: text("escalated_to_user_id").references(() => user.id, {
      onDelete: "set null",
    }),
    escalatedToDepartmentId: uuid("escalated_to_department_id").references(
      () => departments.id,
      { onDelete: "set null" },
    ),
    resolvedAt: timestamp("resolved_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    index("escalations_ticket_idx").on(t.ticketId),
    index("escalations_item_idx").on(t.complaintItemId),
  ],
);

export const notifications = pgTable(
  "notifications",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    type: text("type").notNull(),
    title: text("title").notNull(),
    body: text("body").notNull(),
    entityType: text("entity_type"),
    entityId: text("entity_id"),
    readAt: timestamp("read_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("notifications_user_read_idx").on(t.userId, t.readAt, t.createdAt)],
);

/* Append-only audit trail: no update/delete service methods exposed */
export const auditLogs = pgTable(
  "audit_logs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    actorUserId: text("actor_user_id").references(() => user.id, {
      onDelete: "set null",
    }),
    actorRole: text("actor_role").notNull(),
    action: text("action").notNull(),
    entityType: text("entity_type").notNull(),
    entityId: text("entity_id").notNull(),
    beforeData: jsonb("before_data"),
    afterData: jsonb("after_data"),
    ipAddress: text("ip_address"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    index("audit_logs_entity_idx").on(t.entityType, t.entityId),
    index("audit_logs_created_at_idx").on(t.createdAt),
  ],
);

export const systemSettings = pgTable("system_settings", {
  key: text("key").primaryKey(),
  valueJson: jsonb("value_json").notNull(),
  updatedByUserId: text("updated_by_user_id").references(() => user.id, {
    onDelete: "set null",
  }),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

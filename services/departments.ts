import { asc, eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import type { AuthenticatedActor } from "@/lib/auth/session";
import { ConflictError, NotFoundError } from "@/lib/errors";
import { assertPermission } from "@/permissions";
import { recordAuditLog } from "@/services/audit";
import { departmentSchema } from "@/validation/common";

export async function listDepartments(options?: { activeOnly?: boolean }) {
  if (!process.env.DATABASE_URL) return [];
  const db = getDb();
  const rows = await db
    .select()
    .from(schema.departments)
    .orderBy(asc(schema.departments.name));
  if (options?.activeOnly) {
    return rows.filter((r) => r.isActive);
  }
  return rows;
}

export async function createDepartment(
  actor: AuthenticatedActor,
  input: unknown,
) {
  assertPermission(actor.role, "departments:manage");
  const data = departmentSchema.parse(input);
  const db = getDb();

  const [existing] = await db
    .select({ id: schema.departments.id })
    .from(schema.departments)
    .where(eq(schema.departments.code, data.code))
    .limit(1);

  if (existing) {
    throw new ConflictError(`Department code "${data.code}" already exists.`);
  }

  return db.transaction(async (tx) => {
    const [created] = await tx
      .insert(schema.departments)
      .values({
        code: data.code,
        name: data.name,
        description: data.description || null,
        headName: data.headName || null,
        contactInfo: data.contactInfo || null,
        isActive: data.isActive,
      })
      .returning();

    if (!created) throw new Error("Failed to insert department.");

    await recordAuditLog(
      {
        actorUserId: actor.id,
        actorRole: actor.role,
        action: "department.created",
        entityType: "department",
        entityId: created.id,
        afterData: created,
      },
      tx,
    );

    return created;
  });
}

export async function updateDepartment(
  actor: AuthenticatedActor,
  departmentId: string,
  input: unknown,
) {
  assertPermission(actor.role, "departments:manage");
  const data = departmentSchema.parse(input);
  const db = getDb();

  const [before] = await db
    .select()
    .from(schema.departments)
    .where(eq(schema.departments.id, departmentId))
    .limit(1);

  if (!before) {
    throw new NotFoundError("Department not found.");
  }

  return db.transaction(async (tx) => {
    const [updated] = await tx
      .update(schema.departments)
      .set({
        code: data.code,
        name: data.name,
        description: data.description || null,
        headName: data.headName || null,
        contactInfo: data.contactInfo || null,
        isActive: data.isActive,
        updatedAt: new Date(),
      })
      .where(eq(schema.departments.id, departmentId))
      .returning();

    await recordAuditLog(
      {
        actorUserId: actor.id,
        actorRole: actor.role,
        action: "department.updated",
        entityType: "department",
        entityId: departmentId,
        beforeData: before,
        afterData: updated,
      },
      tx,
    );

    return updated;
  });
}

export async function setDepartmentActive(
  actor: AuthenticatedActor,
  departmentId: string,
  isActive: boolean,
) {
  assertPermission(actor.role, "departments:manage");
  const db = getDb();

  const [before] = await db
    .select()
    .from(schema.departments)
    .where(eq(schema.departments.id, departmentId))
    .limit(1);

  if (!before) {
    throw new NotFoundError("Department not found.");
  }

  return db.transaction(async (tx) => {
    const [updated] = await tx
      .update(schema.departments)
      .set({ isActive, updatedAt: new Date() })
      .where(eq(schema.departments.id, departmentId))
      .returning();

    await recordAuditLog(
      {
        actorUserId: actor.id,
        actorRole: actor.role,
        action: isActive ? "department.activated" : "department.deactivated",
        entityType: "department",
        entityId: departmentId,
        beforeData: { isActive: before.isActive },
        afterData: { isActive },
      },
      tx,
    );

    return updated;
  });
}

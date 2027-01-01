import crypto from "node:crypto";
import { hashPassword } from "better-auth/crypto";
import { asc, eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import type { AuthenticatedActor } from "@/lib/auth/session";
import { ConflictError, NotFoundError } from "@/lib/errors";
import { assertPermission } from "@/permissions";
import { recordAuditLog } from "@/services/audit";
import { createUserSchema, updateUserSchema } from "@/validation/advanced";

export async function listSystemSettingsAndUsers(actor: AuthenticatedActor) {
  assertPermission(actor.role, "users:manage");
  if (!process.env.DATABASE_URL) {
    return { users: [], settings: [] };
  }
  const db = getDb();

  const [users, settings] = await Promise.all([
    db
      .select({
        id: schema.user.id,
        name: schema.user.name,
        email: schema.user.email,
        phoneNumber: schema.user.phoneNumber,
        role: schema.user.role,
        isActive: schema.user.isActive,
        departmentId: schema.user.departmentId,
        departmentName: schema.departments.name,
        createdAt: schema.user.createdAt,
      })
      .from(schema.user)
      .leftJoin(schema.departments, eq(schema.user.departmentId, schema.departments.id))
      .orderBy(asc(schema.user.name)),
    db.select().from(schema.systemSettings),
  ]);

  return { users, settings };
}

export async function createOperatorUser(actor: AuthenticatedActor, input: unknown) {
  assertPermission(actor.role, "users:manage");
  const data = createUserSchema.parse(input);
  const db = getDb();

  const [existing] = await db
    .select({ id: schema.user.id })
    .from(schema.user)
    .where(eq(schema.user.email, data.email))
    .limit(1);

  if (existing) {
    throw new ConflictError(`An account with email "${data.email}" already exists.`);
  }

  const userId = crypto.randomUUID();
  const passwordHash = await hashPassword(data.password);
  const rawUsername = data.username?.trim();
  const normalizedUsername = rawUsername ? rawUsername.toLowerCase() : null;

  await db.transaction(async (tx) => {
    await tx.insert(schema.user).values({
      id: userId,
      email: data.email,
      name: data.name,
      username: normalizedUsername,
      displayUsername: rawUsername || null,
      phoneNumber: data.phoneNumber,
      emailVerified: true,
      role: data.role,
      departmentId: data.departmentId || null,
      isActive: true,
    });

    await tx.insert(schema.account).values({
      id: crypto.randomUUID(),
      accountId: userId,
      providerId: "credential",
      userId,
      password: passwordHash,
    });

    await recordAuditLog(
      {
        actorUserId: actor.id,
        actorRole: actor.role,
        action: "user.created",
        entityType: "user",
        entityId: userId,
        afterData: {
          email: data.email,
          name: data.name,
          phoneNumber: data.phoneNumber,
          role: data.role,
          departmentId: data.departmentId || null,
        },
      },
      tx,
    );
  });

  return { id: userId };
}

export async function updateOperatorUser(
  actor: AuthenticatedActor,
  targetUserId: string,
  input: unknown,
) {
  assertPermission(actor.role, "users:manage");
  const data = updateUserSchema.parse(input);
  const db = getDb();

  const [before] = await db
    .select({
      id: schema.user.id,
      name: schema.user.name,
      phoneNumber: schema.user.phoneNumber,
      role: schema.user.role,
      departmentId: schema.user.departmentId,
    })
    .from(schema.user)
    .where(eq(schema.user.id, targetUserId))
    .limit(1);

  if (!before) throw new NotFoundError("User not found.");

  await db.transaction(async (tx) => {
    await tx
      .update(schema.user)
      .set({
        name: data.name,
        phoneNumber: data.phoneNumber,
        role: data.role,
        departmentId: data.departmentId || null,
        updatedAt: new Date(),
      })
      .where(eq(schema.user.id, targetUserId));

    await recordAuditLog(
      {
        actorUserId: actor.id,
        actorRole: actor.role,
        action: "user.updated",
        entityType: "user",
        entityId: targetUserId,
        beforeData: before,
        afterData: {
          name: data.name,
          phoneNumber: data.phoneNumber,
          role: data.role,
          departmentId: data.departmentId || null,
        },
      },
      tx,
    );
  });
}

export async function setOperatorActive(
  actor: AuthenticatedActor,
  targetUserId: string,
  isActive: boolean,
) {
  assertPermission(actor.role, "users:manage");
  const db = getDb();

  const [before] = await db
    .select({ id: schema.user.id, isActive: schema.user.isActive })
    .from(schema.user)
    .where(eq(schema.user.id, targetUserId))
    .limit(1);

  if (!before) throw new NotFoundError("User not found.");

  await db.transaction(async (tx) => {
    await tx
      .update(schema.user)
      .set({ isActive, updatedAt: new Date() })
      .where(eq(schema.user.id, targetUserId));

    await recordAuditLog(
      {
        actorUserId: actor.id,
        actorRole: actor.role,
        action: isActive ? "user.activated" : "user.deactivated",
        entityType: "user",
        entityId: targetUserId,
        beforeData: { isActive: before.isActive },
        afterData: { isActive },
      },
      tx,
    );
  });
}

export async function upsertSystemSetting(
  actor: AuthenticatedActor,
  key: string,
  valueJson: unknown,
) {
  assertPermission(actor.role, "settings:manage");
  const db = getDb();

  await db.transaction(async (tx) => {
    await tx
      .insert(schema.systemSettings)
      .values({
        key,
        valueJson,
        updatedByUserId: actor.id,
        updatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: schema.systemSettings.key,
        set: {
          valueJson,
          updatedByUserId: actor.id,
          updatedAt: new Date(),
        },
      });

    await recordAuditLog(
      {
        actorUserId: actor.id,
        actorRole: actor.role,
        action: "settings.updated",
        entityType: "system_setting",
        entityId: key,
        afterData: valueJson,
      },
      tx,
    );
  });
}

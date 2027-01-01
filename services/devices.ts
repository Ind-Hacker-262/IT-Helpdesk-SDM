import { asc, desc, eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import type { AuthenticatedActor } from "@/lib/auth/session";
import { ConflictError, NotFoundError } from "@/lib/errors";
import { assertPermission } from "@/permissions";
import { recordAuditLog } from "@/services/audit";
import { createQrInTx } from "@/services/qr";
import { deviceCategorySchema, deviceSchema } from "@/validation/common";

export async function listDeviceCategories() {
  if (!process.env.DATABASE_URL) return [];
  const db = getDb();
  return db
    .select()
    .from(schema.deviceCategories)
    .orderBy(asc(schema.deviceCategories.name));
}

export async function createDeviceCategory(actor: AuthenticatedActor, input: unknown) {
  assertPermission(actor.role, "devices:manage");
  const data = deviceCategorySchema.parse(input);
  const slug =
    data.slug ??
    data.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
  const db = getDb();

  const [existing] = await db
    .select({ id: schema.deviceCategories.id })
    .from(schema.deviceCategories)
    .where(eq(schema.deviceCategories.slug, slug))
    .limit(1);

  if (existing) {
    throw new ConflictError(`Category "${data.name}" already exists.`);
  }

  return db.transaction(async (tx) => {
    const [created] = await tx
      .insert(schema.deviceCategories)
      .values({ slug, name: data.name, isActive: data.isActive })
      .returning();

    if (!created) throw new Error("Failed to insert device category.");

    await recordAuditLog(
      {
        actorUserId: actor.id,
        actorRole: actor.role,
        action: "device_category.created",
        entityType: "device_category",
        entityId: created.id,
        afterData: created,
      },
      tx,
    );

    return created;
  });
}

export async function listDevices() {
  if (!process.env.DATABASE_URL) return [];
  const db = getDb();
  return db
    .select({
      id: schema.devices.id,
      assetId: schema.devices.assetId,
      name: schema.devices.name,
      status: schema.devices.status,
      manufacturer: schema.devices.manufacturer,
      model: schema.devices.model,
      serialNumber: schema.devices.serialNumber,
      building: schema.devices.building,
      floor: schema.devices.floor,
      room: schema.devices.room,
      locationNote: schema.devices.locationNote,
      ipAddress: schema.devices.ipAddress,
      purchaseDate: schema.devices.purchaseDate,
      warrantyInfo: schema.devices.warrantyInfo,
      departmentId: schema.devices.departmentId,
      departmentName: schema.departments.name,
      departmentCode: schema.departments.code,
      categoryId: schema.devices.categoryId,
      categoryName: schema.deviceCategories.name,
      createdAt: schema.devices.createdAt,
      updatedAt: schema.devices.updatedAt,
    })
    .from(schema.devices)
    .innerJoin(schema.departments, eq(schema.devices.departmentId, schema.departments.id))
    .innerJoin(schema.deviceCategories, eq(schema.devices.categoryId, schema.deviceCategories.id))
    .orderBy(desc(schema.devices.createdAt));
}

export async function getDeviceDetail(deviceId: string) {
  if (!process.env.DATABASE_URL) return null;
  const db = getDb();

  const [device] = await db
    .select({
      id: schema.devices.id,
      assetId: schema.devices.assetId,
      name: schema.devices.name,
      status: schema.devices.status,
      manufacturer: schema.devices.manufacturer,
      model: schema.devices.model,
      serialNumber: schema.devices.serialNumber,
      building: schema.devices.building,
      floor: schema.devices.floor,
      room: schema.devices.room,
      locationNote: schema.devices.locationNote,
      ipAddress: schema.devices.ipAddress,
      purchaseDate: schema.devices.purchaseDate,
      warrantyInfo: schema.devices.warrantyInfo,
      departmentId: schema.devices.departmentId,
      departmentName: schema.departments.name,
      categoryId: schema.devices.categoryId,
      categoryName: schema.deviceCategories.name,
      createdAt: schema.devices.createdAt,
      updatedAt: schema.devices.updatedAt,
    })
    .from(schema.devices)
    .innerJoin(schema.departments, eq(schema.devices.departmentId, schema.departments.id))
    .innerJoin(schema.deviceCategories, eq(schema.devices.categoryId, schema.deviceCategories.id))
    .where(eq(schema.devices.id, deviceId))
    .limit(1);

  if (!device) return null;

  const [qrHistory, ticketHistory] = await Promise.all([
    db
      .select()
      .from(schema.qrIdentifiers)
      .where(eq(schema.qrIdentifiers.deviceId, deviceId))
      .orderBy(desc(schema.qrIdentifiers.createdAt)),
    db
      .select({
        id: schema.tickets.id,
        ticketNumber: schema.tickets.ticketNumber,
        reporterName: schema.tickets.reporterName,
        overallStatus: schema.tickets.overallStatus,
        isEscalated: schema.tickets.isEscalated,
        createdAt: schema.tickets.createdAt,
      })
      .from(schema.tickets)
      .where(eq(schema.tickets.deviceId, deviceId))
      .orderBy(desc(schema.tickets.createdAt)),
  ]);

  return { device, qrHistory, ticketHistory };
}

export async function createDevice(actor: AuthenticatedActor, input: unknown) {
  assertPermission(actor.role, "devices:manage");
  const data = deviceSchema.parse(input);
  const db = getDb();

  const [existing] = await db
    .select({ id: schema.devices.id })
    .from(schema.devices)
    .where(eq(schema.devices.assetId, data.assetId))
    .limit(1);

  if (existing) {
    throw new ConflictError(`Asset ID "${data.assetId}" is already registered.`);
  }

  return db.transaction(async (tx) => {
    const [created] = await tx
      .insert(schema.devices)
      .values({
        assetId: data.assetId,
        name: data.name,
        categoryId: data.categoryId,
        departmentId: data.departmentId,
        manufacturer: data.manufacturer || null,
        model: data.model || null,
        serialNumber: data.serialNumber || null,
        building: data.building || null,
        floor: data.floor || null,
        room: data.room || null,
        locationNote: data.locationNote || null,
        ipAddress: data.ipAddress || null,
        purchaseDate: data.purchaseDate || null,
        warrantyInfo: data.warrantyInfo || null,
        status: data.status,
      })
      .returning();

    if (!created) throw new Error("Failed to insert device.");

    await createQrInTx(tx, created.id, actor);

    await recordAuditLog(
      {
        actorUserId: actor.id,
        actorRole: actor.role,
        action: "device.created",
        entityType: "device",
        entityId: created.id,
        afterData: created,
      },
      tx,
    );

    return created;
  });
}

export async function updateDevice(
  actor: AuthenticatedActor,
  deviceId: string,
  input: unknown,
) {
  assertPermission(actor.role, "devices:manage");
  const data = deviceSchema.parse(input);
  const db = getDb();

  const [before] = await db
    .select()
    .from(schema.devices)
    .where(eq(schema.devices.id, deviceId))
    .limit(1);

  if (!before) {
    throw new NotFoundError("Device not found.");
  }

  return db.transaction(async (tx) => {
    const [updated] = await tx
      .update(schema.devices)
      .set({
        assetId: data.assetId,
        name: data.name,
        categoryId: data.categoryId,
        departmentId: data.departmentId,
        manufacturer: data.manufacturer || null,
        model: data.model || null,
        serialNumber: data.serialNumber || null,
        building: data.building || null,
        floor: data.floor || null,
        room: data.room || null,
        locationNote: data.locationNote || null,
        ipAddress: data.ipAddress || null,
        purchaseDate: data.purchaseDate || null,
        warrantyInfo: data.warrantyInfo || null,
        status: data.status,
        updatedAt: new Date(),
      })
      .where(eq(schema.devices.id, deviceId))
      .returning();

    await recordAuditLog(
      {
        actorUserId: actor.id,
        actorRole: actor.role,
        action: "device.updated",
        entityType: "device",
        entityId: deviceId,
        beforeData: before,
        afterData: updated,
      },
      tx,
    );

    return updated;
  });
}

export async function updateDeviceStatus(
  actor: AuthenticatedActor,
  deviceId: string,
  status: "active" | "inactive" | "retired",
) {
  assertPermission(actor.role, "devices:manage");
  const db = getDb();

  const [before] = await db
    .select()
    .from(schema.devices)
    .where(eq(schema.devices.id, deviceId))
    .limit(1);

  if (!before) {
    throw new NotFoundError("Device not found.");
  }

  return db.transaction(async (tx) => {
    const [updated] = await tx
      .update(schema.devices)
      .set({ status, updatedAt: new Date() })
      .where(eq(schema.devices.id, deviceId))
      .returning();

    await recordAuditLog(
      {
        actorUserId: actor.id,
        actorRole: actor.role,
        action: "device.status_updated",
        entityType: "device",
        entityId: deviceId,
        beforeData: { status: before.status },
        afterData: { status },
      },
      tx,
    );

    return updated;
  });
}

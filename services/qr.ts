import crypto from "node:crypto";
import { and, desc, eq, isNull, ne } from "drizzle-orm";
import QRCode from "qrcode";
import { getDb, schema, type Database } from "@/db";
import type { AuthenticatedActor } from "@/lib/auth/session";
import { NotFoundError } from "@/lib/errors";
import { generateOpaqueToken, hashToken } from "@/lib/security/tokens";
import { evaluateQrScanOutcome, type QrScanOutcome } from "@/lib/tickets/formatting";
import { assertPermission, type TicketStatusValue } from "@/permissions";
import { recordAuditLog } from "@/services/audit";

function buildPublicCode(): string {
  const random = crypto.randomBytes(3).toString("hex").toUpperCase();
  return `QR-${random}`;
}

export function buildScanUrl(qrToken: string, baseUrl?: string): string {
  const origin = (
    baseUrl ??
    process.env.NEXT_PUBLIC_APP_URL ??
    "http://localhost:3000"
  ).replace(/\/$/, "");
  return `${origin}/scan/${qrToken}`;
}

export async function renderQrSvg(url: string): Promise<string> {
  return QRCode.toString(url, {
    type: "svg",
    margin: 2,
    width: 240,
    errorCorrectionLevel: "M",
  });
}

export async function renderQrDataUrl(url: string): Promise<string> {
  return QRCode.toDataURL(url, {
    margin: 2,
    width: 320,
    errorCorrectionLevel: "M",
  });
}

export async function createQrInTx(
  tx: Pick<Database, "insert" | "update">,
  deviceId: string,
  actor: AuthenticatedActor,
  revokeReason?: string,
) {
  await tx
    .update(schema.qrIdentifiers)
    .set({
      isActive: false,
      revokedByUserId: actor.id,
      revokedAt: new Date(),
      revokeReason: revokeReason ?? "Superseded by regenerated QR identifier",
    })
    .where(
      and(
        eq(schema.qrIdentifiers.deviceId, deviceId),
        eq(schema.qrIdentifiers.isActive, true),
      ),
    );

  const rawToken = `qr_${generateOpaqueToken(18)}`;
  const tokenHash = hashToken(rawToken);
  const publicCode = buildPublicCode();

  const [created] = await tx
    .insert(schema.qrIdentifiers)
    .values({
      deviceId,
      qrToken: rawToken,
      tokenHash,
      publicCode,
      isActive: true,
      createdByUserId: actor.id,
    })
    .returning();

  if (!created) throw new Error("Failed to create QR identifier.");

  await recordAuditLog(
    {
      actorUserId: actor.id,
      actorRole: actor.role,
      action: "qr.generated",
      entityType: "qr_identifier",
      entityId: created.id,
      afterData: {
        deviceId,
        publicCode,
        revokePreviousReason: revokeReason ?? null,
      },
    },
    tx,
  );

  return created;
}

export async function generateOrRegenerateQr(
  actor: AuthenticatedActor,
  deviceId: string,
  reason?: string,
) {
  assertPermission(actor.role, "qr:manage");
  const db = getDb();

  const [device] = await db
    .select({ id: schema.devices.id })
    .from(schema.devices)
    .where(eq(schema.devices.id, deviceId))
    .limit(1);

  if (!device) {
    throw new NotFoundError("Device not found.");
  }

  return db.transaction((tx) => createQrInTx(tx, deviceId, actor, reason));
}

export async function bulkGenerateMissingQrs(actor: AuthenticatedActor) {
  assertPermission(actor.role, "qr:manage");
  const db = getDb();

  const missingDevices = await db
    .select({ id: schema.devices.id })
    .from(schema.devices)
    .leftJoin(
      schema.qrIdentifiers,
      and(
        eq(schema.qrIdentifiers.deviceId, schema.devices.id),
        eq(schema.qrIdentifiers.isActive, true),
      ),
    )
    .where(isNull(schema.qrIdentifiers.id));

  if (missingDevices.length === 0) {
    return { generatedCount: 0 };
  }

  await db.transaction(async (tx) => {
    for (const dev of missingDevices) {
      await createQrInTx(tx, dev.id, actor);
    }
  });

  return { generatedCount: missingDevices.length };
}

export async function revokeQrIdentifier(
  actor: AuthenticatedActor,
  qrId: string,
  reason: string,
) {
  assertPermission(actor.role, "qr:manage");
  const db = getDb();

  const [existing] = await db
    .select()
    .from(schema.qrIdentifiers)
    .where(eq(schema.qrIdentifiers.id, qrId))
    .limit(1);

  if (!existing) {
    throw new NotFoundError("QR identifier not found.");
  }

  return db.transaction(async (tx) => {
    const [updated] = await tx
      .update(schema.qrIdentifiers)
      .set({
        isActive: false,
        revokedByUserId: actor.id,
        revokedAt: new Date(),
        revokeReason: reason || "Revoked by administrator",
      })
      .where(eq(schema.qrIdentifiers.id, qrId))
      .returning();

    await recordAuditLog(
      {
        actorUserId: actor.id,
        actorRole: actor.role,
        action: "qr.revoked",
        entityType: "qr_identifier",
        entityId: qrId,
        beforeData: { isActive: existing.isActive },
        afterData: { isActive: false, reason },
      },
      tx,
    );

    return updated;
  });
}

export async function listQrRecords(baseUrl?: string) {
  if (!process.env.DATABASE_URL) return [];
  const db = getDb();

  const rows = await db
    .select({
      id: schema.qrIdentifiers.id,
      deviceId: schema.devices.id,
      assetId: schema.devices.assetId,
      deviceName: schema.devices.name,
      deviceStatus: schema.devices.status,
      departmentName: schema.departments.name,
      locationNote: schema.devices.locationNote,
      building: schema.devices.building,
      room: schema.devices.room,
      qrToken: schema.qrIdentifiers.qrToken,
      publicCode: schema.qrIdentifiers.publicCode,
      isActive: schema.qrIdentifiers.isActive,
      revokedAt: schema.qrIdentifiers.revokedAt,
      revokeReason: schema.qrIdentifiers.revokeReason,
      createdAt: schema.qrIdentifiers.createdAt,
    })
    .from(schema.qrIdentifiers)
    .innerJoin(schema.devices, eq(schema.qrIdentifiers.deviceId, schema.devices.id))
    .innerJoin(schema.departments, eq(schema.devices.departmentId, schema.departments.id))
    .orderBy(desc(schema.qrIdentifiers.createdAt));

  return Promise.all(
    rows.map(async (row) => {
      const scanUrl = buildScanUrl(row.qrToken, baseUrl);
      const dataUrl = row.isActive ? await renderQrDataUrl(scanUrl) : null;
      return { ...row, scanUrl, dataUrl };
    }),
  );
}

export interface ActiveDeviceTicketSummary {
  ticketNumber: string;
  overallStatus: TicketStatusValue;
  isEscalated: boolean;
  createdAt: string;
}

/** Server-side QR lookup for /scan/[qrCode]. Never leaks sensitive asset fields or reporter PII. */
export async function resolveQrScan(rawQrToken: string): Promise<{
  outcome: QrScanOutcome;
  generalSupportRoute: string | null;
  currentTicket: ActiveDeviceTicketSummary | null;
}> {
  if (!process.env.DATABASE_URL) {
    return {
      outcome: { kind: "invalid_or_revoked" },
      generalSupportRoute: null,
      currentTicket: null,
    };
  }

  const db = getDb();
  const tokenHash = hashToken(rawQrToken);

  const [rows, settingRows] = await Promise.all([
    db
      .select({
        qrIsActive: schema.qrIdentifiers.isActive,
        deviceId: schema.devices.id,
        deviceName: schema.devices.name,
        assetId: schema.devices.assetId,
        deviceStatus: schema.devices.status,
        departmentId: schema.departments.id,
        departmentName: schema.departments.name,
        departmentIsActive: schema.departments.isActive,
      })
      .from(schema.qrIdentifiers)
      .innerJoin(schema.devices, eq(schema.qrIdentifiers.deviceId, schema.devices.id))
      .innerJoin(schema.departments, eq(schema.devices.departmentId, schema.departments.id))
      .where(eq(schema.qrIdentifiers.tokenHash, tokenHash))
      .limit(1),
    db
      .select()
      .from(schema.systemSettings)
      .where(eq(schema.systemSettings.key, "general_support_route"))
      .limit(1),
  ]);

  const outcome = evaluateQrScanOutcome(rows[0] ?? null);
  const rawSetting = settingRows[0]?.valueJson as { path?: string } | undefined;
  const generalSupportRoute = typeof rawSetting?.path === "string" ? rawSetting.path : null;

  let currentTicket: ActiveDeviceTicketSummary | null = null;
  if (outcome.kind === "active_device") {
    const [latestOpen] = await db
      .select({
        ticketNumber: schema.tickets.ticketNumber,
        overallStatus: schema.tickets.overallStatus,
        isEscalated: schema.tickets.isEscalated,
        createdAt: schema.tickets.createdAt,
      })
      .from(schema.tickets)
      .where(
        and(
          eq(schema.tickets.deviceId, outcome.deviceId),
          ne(schema.tickets.overallStatus, "closed"),
        ),
      )
      .orderBy(desc(schema.tickets.createdAt))
      .limit(1);

    if (latestOpen) {
      currentTicket = {
        ticketNumber: latestOpen.ticketNumber,
        overallStatus: latestOpen.overallStatus,
        isEscalated: latestOpen.isEscalated,
        createdAt: latestOpen.createdAt.toISOString(),
      };
    }
  }

  return { outcome, generalSupportRoute, currentTicket };
}

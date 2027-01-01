"use server";

import { revalidatePath } from "next/cache";
import { requireActor } from "@/lib/auth/session";
import { toActionError, type ActionResult } from "@/lib/errors";
import {
  createDevice,
  createDeviceCategory,
  updateDevice,
  updateDeviceStatus,
} from "@/services/devices";
import {
  bulkGenerateMissingQrs,
  generateOrRegenerateQr,
  revokeQrIdentifier,
} from "@/services/qr";

export async function createDeviceCategoryAction(
  input: unknown,
): Promise<ActionResult<{ id: string }>> {
  try {
    const actor = await requireActor();
    const created = await createDeviceCategory(actor, input);
    revalidatePath("/devices");
    return { ok: true, data: { id: created.id } };
  } catch (err) {
    return toActionError(err);
  }
}

export async function createDeviceAction(
  input: unknown,
): Promise<ActionResult<{ id: string }>> {
  try {
    const actor = await requireActor();
    const created = await createDevice(actor, input);
    revalidatePath("/devices");
    revalidatePath("/qr-management");
    return { ok: true, data: { id: created.id } };
  } catch (err) {
    return toActionError(err);
  }
}

export async function updateDeviceAction(
  deviceId: string,
  input: unknown,
): Promise<ActionResult<{ id: string }>> {
  try {
    const actor = await requireActor();
    await updateDevice(actor, deviceId, input);
    revalidatePath("/devices");
    revalidatePath(`/devices/${deviceId}`);
    revalidatePath("/qr-management");
    return { ok: true, data: { id: deviceId } };
  } catch (err) {
    return toActionError(err);
  }
}

export async function updateDeviceStatusAction(
  deviceId: string,
  status: "active" | "inactive" | "retired",
): Promise<ActionResult<{ status: string }>> {
  try {
    const actor = await requireActor();
    await updateDeviceStatus(actor, deviceId, status);
    revalidatePath("/devices");
    revalidatePath(`/devices/${deviceId}`);
    revalidatePath("/qr-management");
    return { ok: true, data: { status } };
  } catch (err) {
    return toActionError(err);
  }
}

export async function generateQrAction(
  deviceId: string,
  reason?: string,
): Promise<ActionResult<{ id: string; publicCode: string }>> {
  try {
    const actor = await requireActor();
    const created = await generateOrRegenerateQr(actor, deviceId, reason);
    revalidatePath("/qr-management");
    revalidatePath(`/devices/${deviceId}`);
    return { ok: true, data: { id: created.id, publicCode: created.publicCode } };
  } catch (err) {
    return toActionError(err);
  }
}

export async function bulkGenerateQrsAction(): Promise<
  ActionResult<{ generatedCount: number }>
> {
  try {
    const actor = await requireActor();
    const res = await bulkGenerateMissingQrs(actor);
    revalidatePath("/qr-management");
    return { ok: true, data: res };
  } catch (err) {
    return toActionError(err);
  }
}

export async function revokeQrAction(
  qrId: string,
  reason: string,
): Promise<ActionResult<{ revoked: boolean }>> {
  try {
    const actor = await requireActor();
    await revokeQrIdentifier(actor, qrId, reason);
    revalidatePath("/qr-management");
    return { ok: true, data: { revoked: true } };
  } catch (err) {
    return toActionError(err);
  }
}

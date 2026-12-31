"use server";

import { revalidatePath } from "next/cache";
import { requireActor } from "@/lib/auth/session";
import { toActionError, type ActionResult } from "@/lib/errors";
import {
  markAllNotificationsRead,
  markNotificationRead,
} from "@/services/notifications";
import {
  createOperatorUser,
  setOperatorActive,
  updateOperatorUser,
  upsertSystemSetting,
} from "@/services/settings";
import {
  createHoliday,
  createSlaPolicy,
  escalateTicketOrItem,
  extendComplaintItemSla,
  runAutoEscalationSweep,
} from "@/services/sla";

export async function createSlaPolicyAction(
  input: unknown,
): Promise<ActionResult<{ id: string }>> {
  try {
    const actor = await requireActor();
    const created = await createSlaPolicy(actor, input);
    revalidatePath("/sla");
    return { ok: true, data: { id: created.id } };
  } catch (err) {
    return toActionError(err);
  }
}

export async function createHolidayAction(
  input: unknown,
): Promise<ActionResult<{ id: string }>> {
  try {
    const actor = await requireActor();
    const created = await createHoliday(actor, input);
    revalidatePath("/sla");
    return { ok: true, data: { id: created.id } };
  } catch (err) {
    return toActionError(err);
  }
}

export async function extendSlaAction(
  ticketId: string,
  input: unknown,
): Promise<ActionResult<{ extended: boolean }>> {
  try {
    const actor = await requireActor();
    await extendComplaintItemSla(actor, input);
    revalidatePath(`/tickets/${ticketId}`);
    revalidatePath("/sla");
    return { ok: true, data: { extended: true } };
  } catch (err) {
    return toActionError(err);
  }
}

export async function escalateTicketAction(
  ticketId: string,
  input: unknown,
): Promise<ActionResult<{ escalated: boolean }>> {
  try {
    const actor = await requireActor();
    await escalateTicketOrItem(actor, input);
    revalidatePath(`/tickets/${ticketId}`);
    revalidatePath("/tickets");
    revalidatePath("/sla");
    revalidatePath("/dashboard");
    return { ok: true, data: { escalated: true } };
  } catch (err) {
    return toActionError(err);
  }
}

export async function runAutoEscalationSweepAction(): Promise<
  ActionResult<{ escalatedCount: number }>
> {
  try {
    const actor = await requireActor();
    const res = await runAutoEscalationSweep(actor);
    revalidatePath("/sla");
    revalidatePath("/tickets");
    revalidatePath("/dashboard");
    return { ok: true, data: res };
  } catch (err) {
    return toActionError(err);
  }
}

export async function markNotificationReadAction(
  notificationId: string,
): Promise<ActionResult<{ read: boolean }>> {
  try {
    const actor = await requireActor();
    await markNotificationRead(actor.id, notificationId);
    revalidatePath("/notifications");
    return { ok: true, data: { read: true } };
  } catch (err) {
    return toActionError(err);
  }
}

export async function markAllNotificationsReadAction(): Promise<
  ActionResult<{ readAll: boolean }>
> {
  try {
    const actor = await requireActor();
    await markAllNotificationsRead(actor.id);
    revalidatePath("/notifications");
    return { ok: true, data: { readAll: true } };
  } catch (err) {
    return toActionError(err);
  }
}

export async function createOperatorUserAction(
  input: unknown,
): Promise<ActionResult<{ id: string }>> {
  try {
    const actor = await requireActor();
    const res = await createOperatorUser(actor, input);
    revalidatePath("/users");
    revalidatePath("/settings");
    revalidatePath("/technicians");
    return { ok: true, data: res };
  } catch (err) {
    return toActionError(err);
  }
}

export async function updateOperatorUserAction(
  userId: string,
  input: unknown,
): Promise<ActionResult<{ updated: boolean }>> {
  try {
    const actor = await requireActor();
    await updateOperatorUser(actor, userId, input);
    revalidatePath("/users");
    revalidatePath("/settings");
    revalidatePath("/technicians");
    return { ok: true, data: { updated: true } };
  } catch (err) {
    return toActionError(err);
  }
}

export async function toggleOperatorActiveAction(
  userId: string,
  isActive: boolean,
): Promise<ActionResult<{ isActive: boolean }>> {
  try {
    const actor = await requireActor();
    await setOperatorActive(actor, userId, isActive);
    revalidatePath("/users");
    revalidatePath("/settings");
    revalidatePath("/technicians");
    return { ok: true, data: { isActive } };
  } catch (err) {
    return toActionError(err);
  }
}

export async function updateSystemSettingAction(
  key: string,
  valueJson: unknown,
): Promise<ActionResult<{ updated: boolean }>> {
  try {
    const actor = await requireActor();
    await upsertSystemSetting(actor, key, valueJson);
    revalidatePath("/settings");
    return { ok: true, data: { updated: true } };
  } catch (err) {
    return toActionError(err);
  }
}

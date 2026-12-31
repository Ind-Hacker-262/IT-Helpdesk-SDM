"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { getCurrentActor, requireActor } from "@/lib/auth/session";
import { toActionError, type ActionResult } from "@/lib/errors";
import { assertRateLimit } from "@/lib/security/rate-limit";
import {
  addComplaintWorkNote,
  assignComplaintItem,
  confirmPublicTicketResolution,
  rejectComplaintAssignment,
  reopenPublicTicket,
  submitPublicTicket,
  transitionComplaintItemStatus,
  updateComplaintItemPriority,
} from "@/services/tickets";

async function getClientIp(): Promise<string> {
  const hdrs = await headers();
  const forwarded = hdrs.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]?.trim() || "unknown";
  return hdrs.get("x-real-ip") ?? "unknown";
}

export async function submitPublicTicketAction(input: unknown): Promise<
  ActionResult<{
    ticketId: string;
    ticketNumber: string;
    trackingCode: string;
    itemCount: number;
  }>
> {
  try {
    const ip = await getClientIp();
    assertRateLimit(`ticket:submit:${ip}`, 15, 60_000);
    const actor = await getCurrentActor();
    const res = await submitPublicTicket(input, actor);
    revalidatePath("/tickets");
    revalidatePath("/dashboard");
    return { ok: true, data: res };
  } catch (err) {
    return toActionError(err);
  }
}

export async function confirmPublicTicketAction(
  input: unknown,
): Promise<ActionResult<{ overallStatus: string }>> {
  try {
    const ip = await getClientIp();
    assertRateLimit(`ticket:confirm:${ip}`, 20, 60_000);
    const res = await confirmPublicTicketResolution(input);
    revalidatePath("/tickets");
    return { ok: true, data: res };
  } catch (err) {
    return toActionError(err);
  }
}

export async function reopenPublicTicketAction(
  input: unknown,
): Promise<ActionResult<{ overallStatus: string }>> {
  try {
    const ip = await getClientIp();
    assertRateLimit(`ticket:reopen:${ip}`, 15, 60_000);
    const res = await reopenPublicTicket(input);
    revalidatePath("/tickets");
    return { ok: true, data: res };
  } catch (err) {
    return toActionError(err);
  }
}

export async function assignItemAction(
  ticketId: string,
  input: unknown,
): Promise<ActionResult<{ overallStatus: string }>> {
  try {
    const actor = await requireActor();
    const res = await assignComplaintItem(actor, input);
    revalidatePath(`/tickets/${ticketId}`);
    revalidatePath("/tickets");
    revalidatePath("/technicians");
    revalidatePath("/technician/queue");
    return { ok: true, data: { overallStatus: res.overallStatus } };
  } catch (err) {
    return toActionError(err);
  }
}

export async function rejectAssignmentAction(
  ticketId: string,
  input: unknown,
): Promise<ActionResult<{ overallStatus: string }>> {
  try {
    const actor = await requireActor();
    const res = await rejectComplaintAssignment(actor, input);
    revalidatePath(`/tickets/${ticketId}`);
    revalidatePath("/tickets");
    revalidatePath("/technician/queue");
    return { ok: true, data: { overallStatus: res.overallStatus } };
  } catch (err) {
    return toActionError(err);
  }
}

export async function transitionItemStatusAction(
  ticketId: string,
  input: unknown,
): Promise<ActionResult<{ overallStatus: string }>> {
  try {
    const actor = await requireActor();
    const res = await transitionComplaintItemStatus(actor, input);
    revalidatePath(`/tickets/${ticketId}`);
    revalidatePath("/tickets");
    revalidatePath("/technician/queue");
    return { ok: true, data: { overallStatus: res.overallStatus } };
  } catch (err) {
    return toActionError(err);
  }
}

export async function updateItemPriorityAction(
  ticketId: string,
  input: unknown,
): Promise<ActionResult<{ updated: boolean }>> {
  try {
    const actor = await requireActor();
    await updateComplaintItemPriority(actor, input);
    revalidatePath(`/tickets/${ticketId}`);
    revalidatePath("/tickets");
    return { ok: true, data: { updated: true } };
  } catch (err) {
    return toActionError(err);
  }
}

export async function addWorkNoteAction(
  ticketId: string,
  input: unknown,
): Promise<ActionResult<{ added: boolean }>> {
  try {
    const actor = await requireActor();
    await addComplaintWorkNote(actor, input);
    revalidatePath(`/tickets/${ticketId}`);
    return { ok: true, data: { added: true } };
  } catch (err) {
    return toActionError(err);
  }
}

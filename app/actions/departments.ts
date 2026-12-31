"use server";

import { revalidatePath } from "next/cache";
import { requireActor } from "@/lib/auth/session";
import { toActionError, type ActionResult } from "@/lib/errors";
import {
  createDepartment,
  setDepartmentActive,
  updateDepartment,
} from "@/services/departments";

export async function createDepartmentAction(
  input: unknown,
): Promise<ActionResult<{ id: string }>> {
  try {
    const actor = await requireActor();
    const created = await createDepartment(actor, input);
    revalidatePath("/departments");
    return { ok: true, data: { id: created.id } };
  } catch (err) {
    return toActionError(err);
  }
}

export async function updateDepartmentAction(
  departmentId: string,
  input: unknown,
): Promise<ActionResult<{ id: string }>> {
  try {
    const actor = await requireActor();
    await updateDepartment(actor, departmentId, input);
    revalidatePath("/departments");
    return { ok: true, data: { id: departmentId } };
  } catch (err) {
    return toActionError(err);
  }
}

export async function toggleDepartmentActiveAction(
  departmentId: string,
  isActive: boolean,
): Promise<ActionResult<{ isActive: boolean }>> {
  try {
    const actor = await requireActor();
    await setDepartmentActive(actor, departmentId, isActive);
    revalidatePath("/departments");
    return { ok: true, data: { isActive } };
  } catch (err) {
    return toActionError(err);
  }
}

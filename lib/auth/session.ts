import { headers } from "next/headers";
import { getAuth } from "@/lib/auth";
import { ForbiddenError, UnauthorizedError } from "@/lib/errors";
import type { UserRole } from "@/permissions";

export interface AuthenticatedActor {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  departmentId: string | null;
  isActive: boolean;
}

/** Returns the verified authenticated user from the incoming request cookies, or null. */
export async function getCurrentActor(): Promise<AuthenticatedActor | null> {
  if (!process.env.DATABASE_URL) {
    return null;
  }

  const reqHeaders = await headers();
  const result = await getAuth().api.getSession({ headers: reqHeaders });
  if (!result?.user) {
    return null;
  }

  const user = result.user as typeof result.user & {
    role?: string;
    departmentId?: string | null;
    isActive?: boolean;
  };

  if (user.isActive === false) {
    return null;
  }

  const role: UserRole =
    user.role === "super_admin" || user.role === "admin" || user.role === "technician"
      ? user.role
      : "technician";

  return {
    id: user.id,
    email: user.email,
    name: user.name,
    role,
    departmentId: user.departmentId ?? null,
    isActive: user.isActive ?? true,
  };
}

/** Enforces an authenticated active user session on Server Components, Actions, and API routes. */
export async function requireActor(): Promise<AuthenticatedActor> {
  const actor = await getCurrentActor();
  if (!actor) {
    throw new UnauthorizedError();
  }
  if (!actor.isActive) {
    throw new ForbiddenError("Your account has been deactivated.");
  }
  return actor;
}

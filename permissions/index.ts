import { ForbiddenError } from "@/lib/errors";

export type UserRole = "super_admin" | "admin" | "technician";

export type TicketStatusValue =
  | "new"
  | "assigned"
  | "accepted"
  | "in_progress"
  | "on_hold"
  | "resolved"
  | "closed"
  | "reopened";

export type Permission =
  | "users:manage"
  | "settings:manage"
  | "sla:manage"
  | "sla:view"
  | "departments:manage"
  | "departments:view"
  | "devices:manage"
  | "devices:view"
  | "qr:manage"
  | "tickets:view_all"
  | "tickets:assign"
  | "tickets:priority"
  | "tickets:escalate"
  | "tickets:extend_sla"
  | "tickets:work_own"
  | "reports:org"
  | "reports:operational"
  | "reports:own"
  | "audit:view_org"
  | "audit:view_scoped";

const ROLE_PERMISSIONS: Record<UserRole, ReadonlySet<Permission>> = {
  super_admin: new Set<Permission>([
    "users:manage",
    "settings:manage",
    "sla:manage",
    "sla:view",
    "departments:manage",
    "departments:view",
    "devices:manage",
    "devices:view",
    "qr:manage",
    "tickets:view_all",
    "tickets:assign",
    "tickets:priority",
    "tickets:escalate",
    "tickets:extend_sla",
    "tickets:work_own",
    "reports:org",
    "reports:operational",
    "reports:own",
    "audit:view_org",
    "audit:view_scoped",
  ]),
  admin: new Set<Permission>([
    "sla:view",
    "departments:manage",
    "departments:view",
    "devices:manage",
    "devices:view",
    "qr:manage",
    "tickets:view_all",
    "tickets:assign",
    "tickets:priority",
    "tickets:escalate",
    "tickets:extend_sla",
    "reports:operational",
    "audit:view_scoped",
  ]),
  technician: new Set<Permission>([
    "sla:view",
    "departments:view",
    "devices:view",
    "tickets:work_own",
    "reports:own",
  ]),
};

export function hasPermission(role: UserRole, permission: Permission): boolean {
  return ROLE_PERMISSIONS[role].has(permission);
}

export function assertPermission(role: UserRole, permission: Permission): void {
  if (!hasPermission(role, permission)) {
    throw new ForbiddenError(`Missing required permission: ${permission}`);
  }
}

export function assertAnyRole(role: UserRole, allowed: readonly UserRole[]): void {
  if (!allowed.includes(role)) {
    throw new ForbiddenError("You do not have access to this resource.");
  }
}

/** Permitted complaint-item transitions mapped by actor type. */
const TRANSITION_MATRIX: Record<
  TicketStatusValue,
  Partial<Record<TicketStatusValue, ReadonlySet<UserRole | "staff_token">>>
> = {
  new: {
    assigned: new Set(["super_admin", "admin"]),
  },
  assigned: {
    accepted: new Set(["technician", "super_admin"]),
    new: new Set(["technician", "super_admin", "admin"]),
    assigned: new Set(["super_admin", "admin"]),
  },
  accepted: {
    in_progress: new Set(["technician", "super_admin"]),
    on_hold: new Set(["technician", "super_admin", "admin"]),
    assigned: new Set(["super_admin", "admin"]),
  },
  in_progress: {
    on_hold: new Set(["technician", "super_admin", "admin"]),
    resolved: new Set(["technician", "super_admin"]),
    assigned: new Set(["super_admin", "admin"]),
  },
  on_hold: {
    in_progress: new Set(["technician", "super_admin"]),
    resolved: new Set(["technician", "super_admin"]),
    assigned: new Set(["super_admin", "admin"]),
  },
  resolved: {
    closed: new Set(["staff_token", "super_admin", "admin"]),
    reopened: new Set(["staff_token", "super_admin", "admin"]),
  },
  closed: {
    reopened: new Set(["staff_token", "super_admin", "admin"]),
  },
  reopened: {
    assigned: new Set(["super_admin", "admin"]),
    in_progress: new Set(["technician", "super_admin"]),
  },
};

export function canTransitionStatus(
  from: TicketStatusValue,
  to: TicketStatusValue,
  actorType: UserRole | "staff_token",
): boolean {
  const allowed = TRANSITION_MATRIX[from]?.[to];
  return Boolean(allowed?.has(actorType));
}

/** Deterministic overall main-ticket status derived from child complaint-item statuses. */
export function deriveOverallTicketStatus(
  itemStatuses: readonly TicketStatusValue[],
): TicketStatusValue {
  if (itemStatuses.length === 0) return "new";
  if (itemStatuses.some((s) => s === "reopened")) return "reopened";
  if (itemStatuses.every((s) => s === "closed")) return "closed";
  if (itemStatuses.every((s) => s === "resolved" || s === "closed")) return "resolved";
  if (itemStatuses.some((s) => s === "in_progress")) return "in_progress";
  if (itemStatuses.some((s) => s === "accepted")) return "accepted";
  if (itemStatuses.every((s) => s === "on_hold" || s === "resolved" || s === "closed")) {
    return "on_hold";
  }
  if (itemStatuses.some((s) => s === "assigned" || s === "on_hold")) return "assigned";
  return "new";
}

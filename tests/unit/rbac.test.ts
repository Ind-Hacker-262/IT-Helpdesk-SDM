import { describe, expect, it } from "vitest";
import { ForbiddenError } from "@/lib/errors";
import {
  assertAnyRole,
  assertPermission,
  canTransitionStatus,
  deriveOverallTicketStatus,
  hasPermission,
} from "@/permissions";

describe("RBAC permissions", () => {
  it("grants org-wide management only to super_admin", () => {
    expect(hasPermission("super_admin", "users:manage")).toBe(true);
    expect(hasPermission("super_admin", "sla:manage")).toBe(true);
    expect(hasPermission("admin", "users:manage")).toBe(false);
    expect(hasPermission("admin", "sla:manage")).toBe(false);
    expect(hasPermission("technician", "tickets:assign")).toBe(false);
  });

  it("throws ForbiddenError when role lacks permission", () => {
    expect(() => assertPermission("technician", "qr:manage")).toThrow(ForbiddenError);
    expect(() => assertAnyRole("admin", ["super_admin"])).toThrow(ForbiddenError);
  });
});

describe("Complaint item status transitions", () => {
  it("permits valid workflow transitions and blocks arbitrary jumps", () => {
    expect(canTransitionStatus("new", "assigned", "admin")).toBe(true);
    expect(canTransitionStatus("new", "resolved", "admin")).toBe(false);
    expect(canTransitionStatus("new", "in_progress", "technician")).toBe(false);

    expect(canTransitionStatus("assigned", "accepted", "technician")).toBe(true);
    expect(canTransitionStatus("assigned", "new", "technician")).toBe(true);
    expect(canTransitionStatus("accepted", "in_progress", "technician")).toBe(true);
    expect(canTransitionStatus("in_progress", "on_hold", "technician")).toBe(true);
    expect(canTransitionStatus("in_progress", "resolved", "technician")).toBe(true);

    expect(canTransitionStatus("resolved", "closed", "staff_token")).toBe(true);
    expect(canTransitionStatus("resolved", "reopened", "staff_token")).toBe(true);
    expect(canTransitionStatus("in_progress", "closed", "staff_token")).toBe(false);
  });
});

describe("Overall main-ticket status derivation", () => {
  it("prioritizes reopened, then closed/resolved completion, then active progress", () => {
    expect(deriveOverallTicketStatus([])).toBe("new");
    expect(deriveOverallTicketStatus(["new", "new"])).toBe("new");
    expect(deriveOverallTicketStatus(["assigned", "new"])).toBe("assigned");
    expect(deriveOverallTicketStatus(["accepted", "assigned"])).toBe("accepted");
    expect(deriveOverallTicketStatus(["in_progress", "resolved"])).toBe("in_progress");
    expect(deriveOverallTicketStatus(["on_hold", "resolved"])).toBe("on_hold");
    expect(deriveOverallTicketStatus(["resolved", "closed"])).toBe("resolved");
    expect(deriveOverallTicketStatus(["closed", "closed"])).toBe("closed");
    expect(deriveOverallTicketStatus(["closed", "reopened", "in_progress"])).toBe("reopened");
  });
});

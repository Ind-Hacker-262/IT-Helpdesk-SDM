import { describe, expect, it } from "vitest";
import { ZodError } from "zod";
import { RateLimitError, toActionError, ValidationError } from "@/lib/errors";
import { assertRateLimit } from "@/lib/security/rate-limit";
import {
  generateOpaqueToken,
  generateStaffTrackingCode,
  hashToken,
  verifyTokenHash,
} from "@/lib/security/tokens";
import {
  departmentSchema,
  deviceSchema,
  rejectAssignmentSchema,
  submitComplaintSchema,
  ticketTrackingLookupSchema,
} from "@/validation/common";
import { createUserSchema, updateUserSchema } from "@/validation/advanced";

describe("Cryptographic tokens and hashing", () => {
  it("generates unique opaque tokens and verifies hashes in constant time", () => {
    const t1 = generateOpaqueToken();
    const t2 = generateOpaqueToken();
    expect(t1).not.toBe(t2);
    expect(t1.length).toBeGreaterThanOrEqual(40);

    const hashed = hashToken(t1);
    expect(hashed).not.toBe(t1);
    expect(verifyTokenHash(t1, hashed)).toBe(true);
    expect(verifyTokenHash(t2, hashed)).toBe(false);
  });

  it("formats unambiguous staff tracking codes", () => {
    const code = generateStaffTrackingCode();
    expect(code).toMatch(/^[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{4}-[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{4}-[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{4}$/);
  });
});

describe("Rate limiting", () => {
  it("blocks requests exceeding the sliding window threshold", () => {
    const key = `test-rate-${Date.now()}`;
    assertRateLimit(key, 2, 10_000);
    assertRateLimit(key, 2, 10_000);
    expect(() => assertRateLimit(key, 2, 10_000)).toThrow(RateLimitError);
  });
});

describe("Validation schemas and safe error formatting", () => {
  it("normalizes department codes and validates multi-item complaint payloads", () => {
    const dept = departmentSchema.parse({ code: "opd-1", name: "OPD Clinic" });
    expect(dept.code).toBe("OPD-1");

    const parsedTicket = submitComplaintSchema.parse({
      reporterName: "Dr. Meera Rao",
      reporterContact: "",
      departmentId: "11111111-1111-4111-8111-111111111111",
      deviceId: null,
      items: [
        { description: "Computer does not start", category: "Hardware", priority: "high" },
        { description: "Keyboard not working", category: "Peripherals", priority: "medium" },
      ],
    });
    expect(parsedTicket.items).toHaveLength(2);
    expect(parsedTicket.reporterContact).toBe("");

    const withPhone = submitComplaintSchema.parse({
      reporterName: "  Dr. <b>Meera</b>\u0007 Rao  ",
      reporterContact: "9876543210",
      departmentId: "11111111-1111-4111-8111-111111111111",
      deviceId: null,
      items: [
        { description: "<script>x</script>Monitor blank on boot", category: "Hardware", priority: "medium" },
      ],
    });
    expect(withPhone.reporterName).toBe("Dr. Meera Rao");
    expect(withPhone.items[0]?.description).toBe("xMonitor blank on boot");

    expect(
      submitComplaintSchema.safeParse({
        reporterName: "Dr. Meera Rao",
        reporterContact: "12345",
        departmentId: "11111111-1111-4111-8111-111111111111",
        items: [{ description: "Monitor blank on boot", category: "Hardware", priority: "medium" }],
      }).success,
    ).toBe(false);

    expect(
      submitComplaintSchema.safeParse({
        reporterName: "<script></script>   ",
        reporterContact: "",
        departmentId: "11111111-1111-4111-8111-111111111111",
        items: [{ description: "Monitor blank on boot", category: "Hardware", priority: "medium" }],
      }).success,
    ).toBe(false);
  });

  it("rejects invalid ticket references and short rejection reasons", () => {
    expect(
      ticketTrackingLookupSchema.safeParse({ ticketNumber: "BAD", trackingToken: "123" }).success,
    ).toBe(false);
    expect(
      rejectAssignmentSchema.safeParse({
        complaintItemId: "11111111-1111-4111-8111-111111111111",
        reason: "no",
      }).success,
    ).toBe(false);
  });

  it("masks unexpected internal errors while preserving validation field details", () => {
    const safeInternal = toActionError(new Error("ECONNREFUSED postgres://secret@db:5432"));
    expect(safeInternal.ok).toBe(false);
    expect(safeInternal.error?.message).not.toContain("secret");
    expect(safeInternal.error?.code).toBe("INTERNAL_ERROR");

    const validation = toActionError(
      new ValidationError("Bad input", { name: ["Required"] }),
    );
    expect(validation.error?.fieldErrors?.name).toEqual(["Required"]);
  });

  it("validates user creation and update schemas with phone number, role, and department", () => {
    const valid = createUserSchema.parse({
      name: "Ravi Kumar",
      phoneNumber: "+91 98765 43210",
      email: "ravi@hospital.org",
      password: "StrongPassword!1",
      role: "technician",
      departmentId: "11111111-1111-4111-8111-111111111111",
    });
    expect(valid.role).toBe("technician");

    expect(
      createUserSchema.safeParse({
        name: "Ravi",
        phoneNumber: "abc",
        email: "ravi@hospital.org",
        password: "StrongPassword!1",
        role: "super_admin",
      }).success,
    ).toBe(false);

    const updated = updateUserSchema.parse({
      name: "Dr. Anita",
      phoneNumber: "080-22334455",
      role: "super_admin",
      departmentId: null,
    });
    expect(updated.role).toBe("super_admin");
  });

  it("accepts short device and department identifiers and surfaces first Zod error message", () => {
    const dept = departmentSchema.parse({ code: "1", name: "OPD" });
    expect(dept.code).toBe("1");

    const device = deviceSchema.parse({
      assetId: "1",
      name: "PC",
      categoryId: "11111111-1111-4111-8111-111111111111",
      departmentId: "22222222-2222-4222-8222-222222222222",
      building: "Hospital",
    });
    expect(device.assetId).toBe("1");
    expect(device.name).toBe("PC");

    const parsed = deviceSchema.safeParse({
      assetId: "",
      name: "PC",
      categoryId: "11111111-1111-4111-8111-111111111111",
      departmentId: "22222222-2222-4222-8222-222222222222",
    });
    expect(parsed.success).toBe(false);
    if (!parsed.success) {
      const actionErr = toActionError(parsed.error as ZodError);
      expect(actionErr.ok).toBe(false);
      expect(actionErr.error?.message).toBe("Asset ID is required.");
      expect(actionErr.error?.fieldErrors?.assetId).toContain("Asset ID is required.");
    }
  });
});

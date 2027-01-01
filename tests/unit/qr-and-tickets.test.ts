import { describe, expect, it } from "vitest";
import {
  buildDeviceTrackHref,
  evaluateQrScanOutcome,
  formatTicketNumber,
} from "@/lib/tickets/formatting";

describe("Ticket reference formatting", () => {
  it("formats zero-padded sequential ticket numbers", () => {
    expect(formatTicketNumber(2026, 1)).toBe("TKT-2026-000001");
    expect(formatTicketNumber(2026, 42)).toBe("TKT-2026-000042");
    expect(formatTicketNumber(2027, 123456)).toBe("TKT-2027-123456");
  });

  it("builds direct tracking links with optional saved private tracking codes", () => {
    expect(buildDeviceTrackHref("TKT-2026-000001")).toBe("/track/TKT-2026-000001");
    expect(buildDeviceTrackHref("TKT-2026-000001", "ABCD-EFGH-2345")).toBe(
      "/track/TKT-2026-000001?code=ABCD-EFGH-2345",
    );
  });
});

describe("QR scan validation and inactive-device fallback", () => {
  const baseRecord = {
    qrIsActive: true,
    deviceId: "dev-1",
    deviceName: "OPD Reception PC",
    assetId: "AST-OPD-001",
    deviceStatus: "active" as const,
    departmentId: "dept-1",
    departmentName: "OPD",
    departmentIsActive: true,
  };

  it("returns device form for active QR, active device, and active department", () => {
    const res = evaluateQrScanOutcome(baseRecord);
    expect(res.kind).toBe("active_device");
  });

  it("offers department fallback when device is inactive or retired but department is active", () => {
    const inactive = evaluateQrScanOutcome({ ...baseRecord, deviceStatus: "inactive" });
    expect(inactive.kind).toBe("inactive_device_department_fallback");

    const retired = evaluateQrScanOutcome({ ...baseRecord, deviceStatus: "retired" });
    expect(retired.kind).toBe("inactive_device_department_fallback");
  });

  it("blocks complaints when both device and department are inactive", () => {
    const res = evaluateQrScanOutcome({
      ...baseRecord,
      deviceStatus: "inactive",
      departmentIsActive: false,
    });
    expect(res.kind).toBe("inactive_unavailable");
  });

  it("rejects missing or revoked QR identifiers", () => {
    expect(evaluateQrScanOutcome(null).kind).toBe("invalid_or_revoked");
    expect(evaluateQrScanOutcome({ ...baseRecord, qrIsActive: false }).kind).toBe(
      "invalid_or_revoked",
    );
  });
});

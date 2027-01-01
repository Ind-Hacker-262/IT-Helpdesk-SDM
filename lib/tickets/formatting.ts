import type { PriorityLevel, TicketStatus } from "@/components/ui/badge";
import type { TicketStatusValue } from "@/permissions";

export type DbPriority = "low" | "medium" | "high" | "critical";
export type DeviceStatus = "active" | "inactive" | "retired";

export function formatTicketNumber(year: number, sequenceValue: number): string {
  return `TKT-${year}-${String(sequenceValue).padStart(6, "0")}`;
}

export function buildDeviceTrackHref(
  ticketNumber: string,
  trackingCode?: string | null,
): string {
  const base = `/track/${encodeURIComponent(ticketNumber)}`;
  return trackingCode ? `${base}?code=${encodeURIComponent(trackingCode)}` : base;
}

export const statusDisplayMap: Record<TicketStatusValue, TicketStatus> = {
  new: "New",
  assigned: "Assigned",
  accepted: "Accepted",
  in_progress: "In Progress",
  on_hold: "On Hold",
  resolved: "Resolved",
  closed: "Closed",
  reopened: "Reopened",
};

export const PROBLEM_CATEGORIES = [
  "Hardware",
  "Software / OS",
  "Network / Internet",
  "Printer / Peripheral",
  "Power / Boot",
  "Access / Biometric",
  "Other",
] as const;

export const priorityDisplayMap: Record<DbPriority, PriorityLevel> = {
  low: "Low",
  medium: "Medium",
  high: "High",
  critical: "Critical",
};

export interface QrScanRecord {
  qrIsActive: boolean;
  deviceId: string;
  deviceName: string;
  assetId: string;
  deviceStatus: DeviceStatus;
  departmentId: string;
  departmentName: string;
  departmentIsActive: boolean;
}

export type QrScanOutcome =
  | {
      kind: "active_device";
      deviceId: string;
      deviceName: string;
      assetId: string;
      departmentId: string;
      departmentName: string;
    }
  | {
      kind: "inactive_device_department_fallback";
      deviceName: string;
      assetId: string;
      deviceStatus: DeviceStatus;
      departmentId: string;
      departmentName: string;
    }
  | {
      kind: "inactive_unavailable";
      reason: string;
    }
  | {
      kind: "invalid_or_revoked";
    };

/**
 * Pure QR scan eligibility evaluator enforcing Section 9 rules:
 * never attach complaints to inactive/retired devices, and offer general department
 * complaint fallback only when the owning department remains active.
 */
export function evaluateQrScanOutcome(record: QrScanRecord | null): QrScanOutcome {
  if (!record || !record.qrIsActive) {
    return { kind: "invalid_or_revoked" };
  }

  if (record.deviceStatus === "active") {
    if (!record.departmentIsActive) {
      return {
        kind: "inactive_unavailable",
        reason: `Department "${record.departmentName}" is currently inactive and cannot accept new complaints.`,
      };
    }
    return {
      kind: "active_device",
      deviceId: record.deviceId,
      deviceName: record.deviceName,
      assetId: record.assetId,
      departmentId: record.departmentId,
      departmentName: record.departmentName,
    };
  }

  if (record.departmentIsActive) {
    return {
      kind: "inactive_device_department_fallback",
      deviceName: record.deviceName,
      assetId: record.assetId,
      deviceStatus: record.deviceStatus,
      departmentId: record.departmentId,
      departmentName: record.departmentName,
    };
  }

  return {
    kind: "inactive_unavailable",
    reason: `Both asset ${record.assetId} (${record.deviceStatus}) and department "${record.departmentName}" are currently inactive.`,
  };
}

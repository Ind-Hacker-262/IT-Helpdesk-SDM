import { describe, expect, it } from "vitest";
import {
  addWorkingDays,
  addWorkingHours,
  evaluateSlaHealth,
  formatIsoDate,
  type SlaCalendarConfig,
} from "@/lib/sla/calculator";

const MON_FRI_CONFIG: SlaCalendarConfig = {
  workStartHhmm: "09:00",
  workEndHhmm: "17:00",
  workingDaysMask: 62, // Mon-Fri
  holidayDates: new Set(["2026-01-01"]), // Thursday holiday
};

describe("SLA working-day and holiday calculator", () => {
  it("skips weekends and holidays instead of adding calendar days", () => {
    // Wednesday 2025-12-31 10:00 -> +7 working days:
    // Thu Jan 1 (holiday - skipped), Fri Jan 2 (1), Sat/Sun (skipped),
    // Mon Jan 5 (2), Tue Jan 6 (3), Wed Jan 7 (4), Thu Jan 8 (5), Fri Jan 9 (6),
    // Sat/Sun (skipped), Mon Jan 12 (7)
    const start = new Date(2025, 11, 31, 10, 0, 0);
    const due = addWorkingDays(start, 7, MON_FRI_CONFIG);
    expect(formatIsoDate(due)).toBe("2026-01-12");
    expect(due.getHours()).toBe(10);
  });

  it("advances off-hours submissions to next business hour before adding response hours", () => {
    // Friday 18:30 -> advances to Monday 09:00 -> +4 working hours = Monday 13:00
    const fridayEvening = new Date(2026, 0, 2, 18, 30, 0);
    const responseDue = addWorkingHours(fridayEvening, 4, MON_FRI_CONFIG);
    expect(formatIsoDate(responseDue)).toBe("2026-01-05");
    expect(responseDue.getHours()).toBe(13);
    expect(responseDue.getMinutes()).toBe(0);
  });

  it("evaluates on_track, approaching, overdue, and met states accurately", () => {
    const createdAt = new Date("2026-01-05T09:00:00Z");
    const dueAt = new Date("2026-01-09T09:00:00Z");

    expect(
      evaluateSlaHealth({
        createdAt,
        dueAt,
        resolvedAt: null,
        status: "in_progress",
        warningThresholdPct: 75,
        now: new Date("2026-01-06T09:00:00Z"),
      }),
    ).toBe("on_track");

    expect(
      evaluateSlaHealth({
        createdAt,
        dueAt,
        resolvedAt: null,
        status: "in_progress",
        warningThresholdPct: 75,
        now: new Date("2026-01-08T12:00:00Z"),
      }),
    ).toBe("approaching");

    expect(
      evaluateSlaHealth({
        createdAt,
        dueAt,
        resolvedAt: null,
        status: "in_progress",
        warningThresholdPct: 75,
        now: new Date("2026-01-10T09:00:00Z"),
      }),
    ).toBe("overdue");

    expect(
      evaluateSlaHealth({
        createdAt,
        dueAt,
        resolvedAt: new Date("2026-01-10T09:00:00Z"),
        status: "resolved",
        warningThresholdPct: 75,
      }),
    ).toBe("met");
  });
});

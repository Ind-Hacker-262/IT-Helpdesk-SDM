export interface SlaCalendarConfig {
  workStartHhmm: string; // e.g. "09:00"
  workEndHhmm: string; // e.g. "17:00"
  /* Bitmask: Sun=1, Mon=2, Tue=4, Wed=8, Thu=16, Fri=32, Sat=64 */
  workingDaysMask: number;
  holidayDates: ReadonlySet<string>; // YYYY-MM-DD in local/institution calendar
}

function parseHhmm(hhmm: string): { hours: number; minutes: number } {
  const [hStr, mStr] = hhmm.split(":");
  const hours = Number(hStr);
  const minutes = Number(mStr);
  return {
    hours: Number.isFinite(hours) ? hours : 9,
    minutes: Number.isFinite(minutes) ? minutes : 0,
  };
}

export function formatIsoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function isWorkingDay(date: Date, config: SlaCalendarConfig): boolean {
  const dayBit = 1 << date.getDay();
  if ((config.workingDaysMask & dayBit) === 0) {
    return false;
  }
  return !config.holidayDates.has(formatIsoDate(date));
}

function getWorkBoundsForDay(date: Date, config: SlaCalendarConfig) {
  const startParsed = parseHhmm(config.workStartHhmm);
  const endParsed = parseHhmm(config.workEndHhmm);

  const start = new Date(date);
  start.setHours(startParsed.hours, startParsed.minutes, 0, 0);

  const end = new Date(date);
  end.setHours(endParsed.hours, endParsed.minutes, 0, 0);

  return { start, end };
}

function advanceToNextWorkingMoment(from: Date, config: SlaCalendarConfig): Date {
  let cursor = new Date(from);
  for (let guard = 0; guard < 3660; guard++) {
    if (!isWorkingDay(cursor, config)) {
      cursor.setDate(cursor.getDate() + 1);
      const { hours, minutes } = parseHhmm(config.workStartHhmm);
      cursor.setHours(hours, minutes, 0, 0);
      continue;
    }

    const { start, end } = getWorkBoundsForDay(cursor, config);
    if (cursor < start) {
      return start;
    }
    if (cursor >= end) {
      cursor = new Date(cursor);
      cursor.setDate(cursor.getDate() + 1);
      const { hours, minutes } = parseHhmm(config.workStartHhmm);
      cursor.setHours(hours, minutes, 0, 0);
      continue;
    }
    return cursor;
  }
  return cursor;
}

/** Adds business working hours while skipping non-working days, holidays, and off-hours. */
export function addWorkingHours(
  startAt: Date,
  workingHours: number,
  config: SlaCalendarConfig,
): Date {
  if (workingHours <= 0) return new Date(startAt);

  let remainingMs = workingHours * 60 * 60 * 1000;
  let cursor = advanceToNextWorkingMoment(startAt, config);

  for (let guard = 0; guard < 3660 && remainingMs > 0; guard++) {
    cursor = advanceToNextWorkingMoment(cursor, config);
    const { end } = getWorkBoundsForDay(cursor, config);
    const availableMs = end.getTime() - cursor.getTime();

    if (remainingMs <= availableMs) {
      return new Date(cursor.getTime() + remainingMs);
    }

    remainingMs -= availableMs;
    cursor = new Date(end.getTime() + 1000);
  }

  return cursor;
}

/**
 * Adds N working days (never naive calendar days), skipping weekends and configured holidays.
 * Preserves the effective start-of-day/end-of-business boundary cleanly.
 */
export function addWorkingDays(
  startAt: Date,
  workingDays: number,
  config: SlaCalendarConfig,
): Date {
  if (workingDays <= 0) return new Date(startAt);

  const cursor = advanceToNextWorkingMoment(startAt, config);
  const startMinutes = cursor.getHours() * 60 + cursor.getMinutes();
  let added = 0;

  for (let guard = 0; guard < 3660 && added < workingDays; guard++) {
    cursor.setDate(cursor.getDate() + 1);
    if (isWorkingDay(cursor, config)) {
      added += 1;
    }
  }

  const { start, end } = getWorkBoundsForDay(cursor, config);
  const target = new Date(cursor);
  target.setHours(Math.floor(startMinutes / 60), startMinutes % 60, 0, 0);
  if (target < start) return start;
  if (target > end) return end;
  return target;
}

export type SlaHealthState = "on_track" | "approaching" | "overdue" | "met";

export function evaluateSlaHealth(params: {
  createdAt: Date;
  dueAt: Date | null;
  resolvedAt: Date | null;
  status: string;
  warningThresholdPct: number;
  now?: Date;
}): SlaHealthState {
  if (!params.dueAt) return "on_track";
  if (params.status === "resolved" || params.status === "closed" || params.resolvedAt) {
    return "met";
  }

  const now = params.now ?? new Date();
  if (now.getTime() > params.dueAt.getTime()) {
    return "overdue";
  }

  const total = params.dueAt.getTime() - params.createdAt.getTime();
  if (total <= 0) return "approaching";
  const elapsed = now.getTime() - params.createdAt.getTime();
  const pct = (elapsed / total) * 100;
  return pct >= params.warningThresholdPct ? "approaching" : "on_track";
}

import { z } from "zod";
import { sanitizeText } from "@/lib/security/sanitize";
import {
  cleanMultilineRequired,
  cleanRequiredText,
  requiredPhoneSchema,
} from "@/validation/common";

export const slaPolicySchema = z.object({
  name: cleanRequiredText(2, 120, "Policy name is required."),
  departmentId: z.string().uuid().nullable().optional(),
  priority: z.enum(["low", "medium", "high", "critical"]).nullable().optional(),
  responseHours: z.coerce.number().int().min(1).max(240).default(4),
  resolutionWorkingDays: z.coerce.number().int().min(1).max(90).default(7),
  workStartHhmm: z
    .string()
    .transform(sanitizeText)
    .pipe(z.string().regex(/^\d{2}:\d{2}$/, "Use HH:MM 24-hour format."))
    .default("09:00"),
  workEndHhmm: z
    .string()
    .transform(sanitizeText)
    .pipe(z.string().regex(/^\d{2}:\d{2}$/, "Use HH:MM 24-hour format."))
    .default("17:00"),
  workingDaysMask: z.coerce.number().int().min(1).max(127).default(62),
  warningThresholdPct: z.coerce.number().int().min(10).max(95).default(75),
});

export const holidaySchema = z.object({
  holidayDate: z
    .string()
    .transform(sanitizeText)
    .pipe(z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD date format.")),
  name: cleanRequiredText(2, 120, "Holiday name is required."),
  departmentId: z.string().uuid().nullable().optional(),
});

export const slaExtensionSchema = z.object({
  complaintItemId: z.string().uuid(),
  newDueAt: cleanRequiredText(1, 64, "Select a new due date and time."),
  reason: cleanMultilineRequired(5, 500, "Extension reason is required."),
});

export const escalateItemSchema = z.object({
  ticketId: z.string().uuid(),
  complaintItemId: z.string().uuid().optional(),
  level: z.coerce.number().int().min(1).max(5).default(1),
  reason: cleanMultilineRequired(5, 500, "Escalation reason is required."),
  escalatedToUserId: z.string().transform(sanitizeText).optional().or(z.literal("")),
  escalatedToDepartmentId: z.string().uuid().optional().or(z.literal("")),
});

export const createUserSchema = z.object({
  name: cleanRequiredText(2, 120, "Name is required."),
  username: z
    .string()
    .optional()
    .default("")
    .transform(sanitizeText)
    .refine(
      (v) => v === "" || (v.length >= 3 && v.length <= 40 && /^[A-Za-z0-9_.-]+$/.test(v)),
      "Username must be 3-40 characters using letters, numbers, underscores, dots, or hyphens.",
    ),
  phoneNumber: requiredPhoneSchema,
  email: z.string().transform(sanitizeText).pipe(z.string().email("Valid email is required.")),
  password: z.string().min(8, "Password must be at least 8 characters."),
  role: z.enum(["super_admin", "admin", "technician"]),
  departmentId: z.string().uuid().nullable().optional(),
});

export const updateUserSchema = z.object({
  name: cleanRequiredText(2, 120, "Name is required."),
  phoneNumber: requiredPhoneSchema,
  role: z.enum(["super_admin", "admin", "technician"]),
  departmentId: z.string().uuid().nullable().optional(),
});

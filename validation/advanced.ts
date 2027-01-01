import { z } from "zod";

export const slaPolicySchema = z.object({
  name: z.string().trim().min(2, "Policy name is required.").max(120),
  departmentId: z.string().uuid().nullable().optional(),
  priority: z.enum(["low", "medium", "high", "critical"]).nullable().optional(),
  responseHours: z.coerce.number().int().min(1).max(240).default(4),
  resolutionWorkingDays: z.coerce.number().int().min(1).max(90).default(7),
  workStartHhmm: z
    .string()
    .regex(/^\d{2}:\d{2}$/, "Use HH:MM 24-hour format.")
    .default("09:00"),
  workEndHhmm: z
    .string()
    .regex(/^\d{2}:\d{2}$/, "Use HH:MM 24-hour format.")
    .default("17:00"),
  workingDaysMask: z.coerce.number().int().min(1).max(127).default(62),
  warningThresholdPct: z.coerce.number().int().min(10).max(95).default(75),
});

export const holidaySchema = z.object({
  holidayDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD date format."),
  name: z.string().trim().min(2, "Holiday name is required.").max(120),
  departmentId: z.string().uuid().nullable().optional(),
});

export const slaExtensionSchema = z.object({
  complaintItemId: z.string().uuid(),
  newDueAt: z.string().min(1, "Select a new due date and time."),
  reason: z.string().trim().min(5, "Extension reason is required.").max(500),
});

export const escalateItemSchema = z.object({
  ticketId: z.string().uuid(),
  complaintItemId: z.string().uuid().optional(),
  level: z.coerce.number().int().min(1).max(5).default(1),
  reason: z.string().trim().min(5, "Escalation reason is required.").max(500),
  escalatedToUserId: z.string().optional().or(z.literal("")),
  escalatedToDepartmentId: z.string().uuid().optional().or(z.literal("")),
});

export const createUserSchema = z.object({
  name: z.string().trim().min(2, "Name is required.").max(120),
  username: z
    .string()
    .trim()
    .min(3, "Username must be at least 3 characters.")
    .max(40, "Username must be at most 40 characters.")
    .regex(/^[A-Za-z0-9_.-]+$/, "Use letters, numbers, underscores, dots, or hyphens.")
    .optional()
    .or(z.literal("")),
  phoneNumber: z
    .string()
    .trim()
    .min(7, "Enter a valid phone number.")
    .max(24, "Phone number is too long.")
    .regex(/^[+0-9()\s-]+$/, "Use digits, spaces, +, (), or hyphens only."),
  email: z.string().trim().email("Valid email is required."),
  password: z.string().min(8, "Password must be at least 8 characters."),
  role: z.enum(["super_admin", "admin", "technician"]),
  departmentId: z.string().uuid().nullable().optional(),
});

export const updateUserSchema = z.object({
  name: z.string().trim().min(2, "Name is required.").max(120),
  phoneNumber: z
    .string()
    .trim()
    .min(7, "Enter a valid phone number.")
    .max(24, "Phone number is too long.")
    .regex(/^[+0-9()\s-]+$/, "Use digits, spaces, +, (), or hyphens only."),
  role: z.enum(["super_admin", "admin", "technician"]),
  departmentId: z.string().uuid().nullable().optional(),
});

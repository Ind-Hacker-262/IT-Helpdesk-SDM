import { z } from "zod";
import {
  isValidPhoneNumber,
  sanitizeMultilineText,
  sanitizeText,
} from "@/lib/security/sanitize";

export function cleanRequiredText(min: number, max: number, minMessage: string) {
  return z
    .string()
    .transform(sanitizeText)
    .pipe(z.string().min(min, minMessage).max(max));
}

export function cleanOptionalText(max: number) {
  return z
    .string()
    .optional()
    .default("")
    .transform(sanitizeText)
    .pipe(z.string().max(max));
}

export function cleanMultilineRequired(min: number, max: number, minMessage: string) {
  return z
    .string()
    .transform(sanitizeMultilineText)
    .pipe(z.string().min(min, minMessage).max(max));
}

export function cleanMultilineOptional(max: number) {
  return z
    .string()
    .optional()
    .default("")
    .transform(sanitizeMultilineText)
    .pipe(z.string().max(max));
}

export const optionalPhoneSchema = z
  .string()
  .optional()
  .default("")
  .transform(sanitizeText)
  .pipe(z.string().max(24, "Phone number is too long."))
  .refine(
    (value) => value === "" || isValidPhoneNumber(value),
    "Please enter a valid 10-digit phone number.",
  );

export const requiredPhoneSchema = z
  .string()
  .transform(sanitizeText)
  .pipe(z.string().min(1, "Phone number is required.").max(24, "Phone number is too long."))
  .refine(
    (value) => isValidPhoneNumber(value),
    "Please enter a valid 10-digit phone number.",
  );

export const loginSchema = z.object({
  email: z.string().transform(sanitizeText).pipe(z.string().email("Enter a valid email address.")),
  password: z.string().min(8, "Password must be at least 8 characters."),
});

export const departmentSchema = z.object({
  code: z
    .string()
    .transform(sanitizeText)
    .pipe(
      z
        .string()
        .min(1, "Department code is required.")
        .max(20, "Department code must be at most 20 characters.")
        .regex(/^[A-Za-z0-9_-]+$/, "Use only letters, numbers, hyphens, or underscores.")
        .transform((v) => v.toUpperCase()),
    ),
  name: cleanRequiredText(2, 120, "Department name is required."),
  description: cleanMultilineOptional(500),
  headName: cleanOptionalText(120),
  contactInfo: cleanOptionalText(160),
  isActive: z.boolean().default(true),
});

export const deviceCategorySchema = z.object({
  name: cleanRequiredText(2, 80, "Category name is required."),
  slug: z
    .string()
    .transform(sanitizeText)
    .pipe(
      z
        .string()
        .min(2)
        .max(80)
        .regex(/^[a-z0-9-]+$/),
    )
    .optional(),
  isActive: z.boolean().default(true),
});

export const deviceSchema = z.object({
  assetId: z
    .string()
    .transform(sanitizeText)
    .pipe(
      z
        .string()
        .min(1, "Asset ID is required.")
        .max(60)
        .transform((v) => v.toUpperCase()),
    ),
  name: cleanRequiredText(1, 140, "Device name is required."),
  categoryId: z.string().uuid("Select a valid device category."),
  departmentId: z.string().uuid("Select a valid department."),
  manufacturer: cleanOptionalText(100),
  model: cleanOptionalText(100),
  serialNumber: cleanOptionalText(100),
  building: cleanOptionalText(80),
  floor: cleanOptionalText(40),
  room: cleanOptionalText(60),
  locationNote: cleanOptionalText(240),
  ipAddress: cleanOptionalText(64),
  purchaseDate: cleanOptionalText(40),
  warrantyInfo: cleanOptionalText(200),
  status: z.enum(["active", "inactive", "retired"]).default("active"),
});

export const complaintItemInputSchema = z.object({
  description: cleanMultilineRequired(
    5,
    1000,
    "Describe each problem in at least 5 characters.",
  ),
  category: cleanRequiredText(2, 80, "Select a problem category."),
  priority: z.enum(["low", "medium", "high", "critical"]).default("medium"),
});

export const submitComplaintSchema = z.object({
  reporterName: cleanRequiredText(2, 120, "Your name is required."),
  reporterContact: optionalPhoneSchema,
  departmentId: z.string().uuid("Select a valid department."),
  deviceId: z.string().uuid().nullable().optional(),
  qrToken: z.string().transform(sanitizeText).pipe(z.string().min(8)).optional(),
  items: z
    .array(complaintItemInputSchema)
    .min(1, "Add at least one problem item.")
    .max(20, "Maximum 20 items per ticket."),
});

export const ticketTrackingLookupSchema = z.object({
  ticketNumber: z
    .string()
    .transform(sanitizeText)
    .pipe(
      z
        .string()
        .toUpperCase()
        .regex(/^TKT-\d{4}-\d{6}$/, "Enter a valid reference such as TKT-2026-000001."),
    ),
  trackingToken: cleanRequiredText(6, 64, "Enter the private tracking code."),
});

export const assignItemSchema = z.object({
  complaintItemId: z.string().uuid(),
  technicianId: cleanRequiredText(1, 120, "Select a technician."),
  deadlineAt: z.string().datetime().optional().or(z.literal("")),
});

export const rejectAssignmentSchema = z.object({
  complaintItemId: z.string().uuid(),
  reason: cleanMultilineRequired(5, 500, "A rejection reason is required."),
});

export const updateItemStatusSchema = z.object({
  complaintItemId: z.string().uuid(),
  status: z.enum(["accepted", "in_progress", "on_hold", "resolved"]),
  reason: cleanMultilineOptional(500).optional(),
  resolutionSummary: cleanMultilineOptional(2000).optional(),
});

export const updateItemPrioritySchema = z.object({
  complaintItemId: z.string().uuid(),
  priority: z.enum(["low", "medium", "high", "critical"]),
  reason: cleanMultilineOptional(500).optional(),
});

export const addWorkNoteSchema = z.object({
  complaintItemId: z.string().uuid(),
  visibility: z.enum(["internal", "public"]).default("internal"),
  body: cleanMultilineRequired(2, 2000, "Enter a note."),
});

export const staffTicketActionSchema = z
  .object({
    ticketNumber: z
      .string()
      .transform(sanitizeText)
      .pipe(z.string().toUpperCase().regex(/^TKT-\d{4}-\d{6}$/)),
    trackingToken: cleanRequiredText(6, 64, "Enter the private tracking code.").optional(),
    qrToken: cleanRequiredText(8, 128, "Invalid QR label.").optional(),
    complaintItemId: z.string().uuid().optional(),
    reason: cleanMultilineOptional(500).optional(),
  })
  .refine((d) => Boolean(d.trackingToken || d.qrToken), {
    message: "Verification token is required.",
  });

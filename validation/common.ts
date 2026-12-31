import { z } from "zod";

export const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email address."),
  password: z.string().min(8, "Password must be at least 8 characters."),
});

export const departmentSchema = z.object({
  code: z
    .string()
    .trim()
    .min(2, "Department code must be at least 2 characters.")
    .max(20, "Department code must be at most 20 characters.")
    .regex(/^[A-Za-z0-9_-]+$/, "Use only letters, numbers, hyphens, or underscores.")
    .transform((v) => v.toUpperCase()),
  name: z.string().trim().min(2, "Department name is required.").max(120),
  description: z.string().trim().max(500).optional().or(z.literal("")),
  headName: z.string().trim().max(120).optional().or(z.literal("")),
  contactInfo: z.string().trim().max(160).optional().or(z.literal("")),
  isActive: z.boolean().default(true),
});

export const deviceCategorySchema = z.object({
  name: z.string().trim().min(2, "Category name is required.").max(80),
  slug: z
    .string()
    .trim()
    .min(2)
    .max(80)
    .regex(/^[a-z0-9-]+$/)
    .optional(),
  isActive: z.boolean().default(true),
});

export const deviceSchema = z.object({
  assetId: z
    .string()
    .trim()
    .min(2, "Asset ID is required.")
    .max(60)
    .transform((v) => v.toUpperCase()),
  name: z.string().trim().min(2, "Device name is required.").max(140),
  categoryId: z.string().uuid("Select a valid device category."),
  departmentId: z.string().uuid("Select a valid department."),
  manufacturer: z.string().trim().max(100).optional().or(z.literal("")),
  model: z.string().trim().max(100).optional().or(z.literal("")),
  serialNumber: z.string().trim().max(100).optional().or(z.literal("")),
  building: z.string().trim().max(80).optional().or(z.literal("")),
  floor: z.string().trim().max(40).optional().or(z.literal("")),
  room: z.string().trim().max(60).optional().or(z.literal("")),
  locationNote: z.string().trim().max(240).optional().or(z.literal("")),
  ipAddress: z
    .string()
    .trim()
    .max(64)
    .optional()
    .or(z.literal("")),
  purchaseDate: z.string().trim().optional().or(z.literal("")),
  warrantyInfo: z.string().trim().max(200).optional().or(z.literal("")),
  status: z.enum(["active", "inactive", "retired"]).default("active"),
});

export const complaintItemInputSchema = z.object({
  description: z
    .string()
    .trim()
    .min(5, "Describe each problem in at least 5 characters.")
    .max(1000),
  category: z.string().trim().min(2, "Select a problem category.").max(80),
  priority: z.enum(["low", "medium", "high", "critical"]).default("medium"),
});

export const submitComplaintSchema = z.object({
  reporterName: z.string().trim().min(2, "Your name is required.").max(120),
  reporterContact: z
    .string()
    .trim()
    .min(3, "Phone extension, mobile, or email is required.")
    .max(160),
  departmentId: z.string().uuid("Select a valid department."),
  deviceId: z.string().uuid().nullable().optional(),
  qrToken: z.string().trim().min(8).optional(),
  items: z
    .array(complaintItemInputSchema)
    .min(1, "Add at least one problem item.")
    .max(20, "Maximum 20 items per ticket."),
});

export const ticketTrackingLookupSchema = z.object({
  ticketNumber: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^TKT-\d{4}-\d{6}$/, "Enter a valid reference such as TKT-2026-000001."),
  trackingToken: z.string().trim().min(6, "Enter the private tracking code."),
});

export const assignItemSchema = z.object({
  complaintItemId: z.string().uuid(),
  technicianId: z.string().min(1, "Select a technician."),
  deadlineAt: z.string().datetime().optional().or(z.literal("")),
});

export const rejectAssignmentSchema = z.object({
  complaintItemId: z.string().uuid(),
  reason: z.string().trim().min(5, "A rejection reason is required.").max(500),
});

export const updateItemStatusSchema = z.object({
  complaintItemId: z.string().uuid(),
  status: z.enum(["accepted", "in_progress", "on_hold", "resolved"]),
  reason: z.string().trim().max(500).optional(),
  resolutionSummary: z.string().trim().max(2000).optional(),
});

export const updateItemPrioritySchema = z.object({
  complaintItemId: z.string().uuid(),
  priority: z.enum(["low", "medium", "high", "critical"]),
  reason: z.string().trim().max(500).optional(),
});

export const addWorkNoteSchema = z.object({
  complaintItemId: z.string().uuid(),
  visibility: z.enum(["internal", "public"]).default("internal"),
  body: z.string().trim().min(2, "Enter a note.").max(2000),
});

export const staffTicketActionSchema = z.object({
  ticketNumber: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^TKT-\d{4}-\d{6}$/),
  trackingToken: z.string().trim().min(6),
  complaintItemId: z.string().uuid().optional(),
  reason: z.string().trim().max(500).optional(),
});

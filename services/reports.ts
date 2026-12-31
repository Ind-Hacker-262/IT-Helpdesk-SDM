import { and, desc, eq, gte, lte } from "drizzle-orm";
import ExcelJS from "exceljs";
import PDFDocument from "pdfkit";
import { getDb, schema } from "@/db";
import type { AuthenticatedActor } from "@/lib/auth/session";
import { hasPermission, type TicketStatusValue } from "@/permissions";
import type { DbPriority } from "@/lib/tickets/formatting";

export interface ReportFilter {
  from?: string;
  to?: string;
  departmentId?: string;
  status?: string;
  priority?: string;
}

export interface ReportItemRow {
  ticketNumber: string;
  itemNumber: number;
  departmentName: string;
  deviceAssetId: string;
  description: string;
  category: string;
  priority: string;
  status: string;
  isEscalated: boolean;
  technicianName: string;
  createdAt: string;
  resolutionDueAt: string;
  resolvedAt: string;
}

export async function queryReportRows(
  actor: AuthenticatedActor,
  filter: ReportFilter = {},
): Promise<ReportItemRow[]> {
  if (!process.env.DATABASE_URL) return [];
  const db = getDb();

  const canViewAll =
    hasPermission(actor.role, "reports:org") ||
    hasPermission(actor.role, "reports:operational");

  const conditions = [];
  if (!canViewAll) {
    conditions.push(eq(schema.complaintItems.assignedTechnicianId, actor.id));
  }
  if (filter.departmentId) {
    conditions.push(eq(schema.tickets.departmentId, filter.departmentId));
  }
  if (filter.status && filter.status !== "ALL") {
    conditions.push(eq(schema.complaintItems.status, filter.status as TicketStatusValue));
  }
  if (filter.priority && filter.priority !== "ALL") {
    conditions.push(eq(schema.complaintItems.priority, filter.priority as DbPriority));
  }
  if (filter.from) {
    const d = new Date(filter.from);
    if (!Number.isNaN(d.getTime())) conditions.push(gte(schema.complaintItems.createdAt, d));
  }
  if (filter.to) {
    const d = new Date(filter.to);
    if (!Number.isNaN(d.getTime())) {
      d.setHours(23, 59, 59, 999);
      conditions.push(lte(schema.complaintItems.createdAt, d));
    }
  }

  const rows = await db
    .select({
      ticketNumber: schema.tickets.ticketNumber,
      itemNumber: schema.complaintItems.itemNumber,
      departmentName: schema.departments.name,
      deviceAssetId: schema.devices.assetId,
      description: schema.complaintItems.description,
      category: schema.complaintItems.category,
      priority: schema.complaintItems.priority,
      status: schema.complaintItems.status,
      isEscalated: schema.complaintItems.isEscalated,
      technicianName: schema.user.name,
      createdAt: schema.complaintItems.createdAt,
      resolutionDueAt: schema.complaintItems.resolutionDueAt,
      resolvedAt: schema.complaintItems.resolvedAt,
    })
    .from(schema.complaintItems)
    .innerJoin(schema.tickets, eq(schema.complaintItems.ticketId, schema.tickets.id))
    .innerJoin(schema.departments, eq(schema.tickets.departmentId, schema.departments.id))
    .leftJoin(schema.devices, eq(schema.tickets.deviceId, schema.devices.id))
    .leftJoin(schema.user, eq(schema.complaintItems.assignedTechnicianId, schema.user.id))
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(desc(schema.complaintItems.createdAt))
    .limit(1000);

  return rows.map((r) => ({
    ticketNumber: r.ticketNumber,
    itemNumber: r.itemNumber,
    departmentName: r.departmentName,
    deviceAssetId: r.deviceAssetId ?? "General",
    description: r.description,
    category: r.category,
    priority: r.priority,
    status: r.status,
    isEscalated: r.isEscalated,
    technicianName: r.technicianName ?? "Unassigned",
    createdAt: r.createdAt.toISOString(),
    resolutionDueAt: r.resolutionDueAt ? r.resolutionDueAt.toISOString() : "—",
    resolvedAt: r.resolvedAt ? r.resolvedAt.toISOString() : "—",
  }));
}

export async function generateExcelReportBuffer(rows: ReportItemRow[]): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet("IT Helpdesk Report");

  sheet.columns = [
    { header: "Ticket Reference", key: "ticketNumber", width: 18 },
    { header: "Item #", key: "itemNumber", width: 8 },
    { header: "Department", key: "departmentName", width: 20 },
    { header: "Asset ID", key: "deviceAssetId", width: 16 },
    { header: "Category", key: "category", width: 18 },
    { header: "Priority", key: "priority", width: 12 },
    { header: "Status", key: "status", width: 14 },
    { header: "Escalated", key: "isEscalated", width: 10 },
    { header: "Technician", key: "technicianName", width: 20 },
    { header: "Description", key: "description", width: 42 },
    { header: "Created At", key: "createdAt", width: 24 },
    { header: "SLA Due At", key: "resolutionDueAt", width: 24 },
    { header: "Resolved At", key: "resolvedAt", width: 24 },
  ];

  sheet.getRow(1).font = { bold: true };
  for (const row of rows) {
    sheet.addRow(row);
  }

  const arrayBuffer = await workbook.xlsx.writeBuffer();
  return Buffer.from(arrayBuffer);
}

export async function generatePdfReportBuffer(rows: ReportItemRow[]): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ margin: 40, size: "A4" });
    const chunks: Buffer[] = [];
    doc.on("data", (chunk: Buffer) => chunks.push(chunk));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);

    doc.fontSize(16).text("IT Helpdesk Operational Report", { align: "left" });
    doc.fontSize(9).fillColor("#555555").text(`Generated: ${new Date().toISOString()} · Records: ${rows.length}`);
    doc.moveDown();

    if (rows.length === 0) {
      doc.fontSize(11).fillColor("#111111").text("No matching records found for the selected filters.");
    } else {
      for (const r of rows.slice(0, 200)) {
        doc
          .fontSize(10)
          .fillColor("#111111")
          .text(
            `${r.ticketNumber} #${r.itemNumber} | ${r.departmentName} (${r.deviceAssetId}) | ${r.priority.toUpperCase()} | ${r.status}${r.isEscalated ? " [ESCALATED]" : ""}`,
          );
        doc
          .fontSize(8.5)
          .fillColor("#444444")
          .text(`${r.description} — Tech: ${r.technicianName} | SLA Due: ${r.resolutionDueAt}`);
        doc.moveDown(0.5);
      }
    }

    doc.end();
  });
}

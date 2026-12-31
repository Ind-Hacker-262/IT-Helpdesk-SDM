import { NextResponse } from "next/server";
import { requireActor } from "@/lib/auth/session";
import { toJsonErrorResponse } from "@/lib/errors";
import {
  generateExcelReportBuffer,
  generatePdfReportBuffer,
  queryReportRows,
} from "@/services/reports";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const actor = await requireActor();
    const url = new URL(request.url);
    const format = url.searchParams.get("format") === "pdf" ? "pdf" : "xlsx";

    const rows = await queryReportRows(actor, {
      from: url.searchParams.get("from") ?? undefined,
      to: url.searchParams.get("to") ?? undefined,
      departmentId: url.searchParams.get("departmentId") ?? undefined,
      status: url.searchParams.get("status") ?? undefined,
      priority: url.searchParams.get("priority") ?? undefined,
    });

    const dateTag = new Date().toISOString().slice(0, 10);

    if (format === "pdf") {
      const pdfBuffer = await generatePdfReportBuffer(rows);
      return new NextResponse(new Uint8Array(pdfBuffer), {
        status: 200,
        headers: {
          "Content-Type": "application/pdf",
          "Content-Disposition": `attachment; filename="helpdesk-report-${dateTag}.pdf"`,
          "X-Content-Type-Options": "nosniff",
        },
      });
    }

    const xlsxBuffer = await generateExcelReportBuffer(rows);
    return new NextResponse(new Uint8Array(xlsxBuffer), {
      status: 200,
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="helpdesk-report-${dateTag}.xlsx"`,
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (err) {
    return toJsonErrorResponse(err);
  }
}

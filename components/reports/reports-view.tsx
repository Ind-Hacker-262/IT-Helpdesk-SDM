"use client";

import { useState } from "react";
import { Download, FileSpreadsheet, FileText } from "lucide-react";
import { GlassButton } from "@/components/glass/glass-button";
import { GlassInput, GlassSelect } from "@/components/glass/glass-input";
import { GlassPanel } from "@/components/glass/glass-panel";
import { GlassSurface } from "@/components/glass/glass-surface";
import { PriorityBadge, TicketStatusBadge } from "@/components/ui/badge";
import { ResponsiveTable, type TableColumn } from "@/components/ui/table";
import { priorityDisplayMap, statusDisplayMap, type DbPriority } from "@/lib/tickets/formatting";
import type { TicketStatusValue } from "@/permissions";
import type { ReportItemRow } from "@/services/reports";

export function ReportsView({
  initialRows,
  departments,
  initialFilters,
}: {
  initialRows: ReportItemRow[];
  departments: Array<{ id: string; name: string }>;
  initialFilters: {
    from: string;
    to: string;
    departmentId: string;
    status: string;
    priority: string;
  };
}) {
  const [from, setFrom] = useState(initialFilters.from);
  const [to, setTo] = useState(initialFilters.to);
  const [departmentId, setDepartmentId] = useState(initialFilters.departmentId);
  const [status, setStatus] = useState(initialFilters.status);
  const [priority, setPriority] = useState(initialFilters.priority);

  const exportParams = new URLSearchParams();
  if (from) exportParams.set("from", from);
  if (to) exportParams.set("to", to);
  if (departmentId) exportParams.set("departmentId", departmentId);
  if (status && status !== "ALL") exportParams.set("status", status);
  if (priority && priority !== "ALL") exportParams.set("priority", priority);

  const xlsxUrl = `/api/reports/export?format=xlsx&${exportParams.toString()}`;
  const pdfUrl = `/api/reports/export?format=pdf&${exportParams.toString()}`;

  const columns: TableColumn<ReportItemRow>[] = [
    {
      key: "ticket",
      header: "Ticket",
      cell: (r) => (
        <span className="whitespace-nowrap font-semibold tabular-nums">
          {r.ticketNumber} #{r.itemNumber}
        </span>
      ),
    },
    {
      key: "dept",
      header: "Department & Asset",
      cell: (r) => (
        <div>
          <p className="font-medium">{r.departmentName}</p>
          <p className="text-xs text-[var(--text-muted)]">{r.deviceAssetId}</p>
        </div>
      ),
    },
    {
      key: "priority",
      header: "Priority",
      cell: (r) => (
        <PriorityBadge priority={priorityDisplayMap[r.priority as DbPriority] ?? "Medium"} />
      ),
    },
    {
      key: "status",
      header: "Status",
      cell: (r) => (
        <TicketStatusBadge
          status={statusDisplayMap[r.status as TicketStatusValue] ?? "New"}
          escalated={r.isEscalated}
        />
      ),
    },
    {
      key: "tech",
      header: "Technician",
      cell: (r) => <span className="text-sm">{r.technicianName}</span>,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-[var(--text-primary)] sm:text-2xl">
            Reports &amp; Exports
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Filter operational ticket data and download Excel or PDF reports.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <a
            href={xlsxUrl}
            className="glass-surface inline-flex min-h-10 items-center gap-2 rounded-[var(--radius-sm)] px-4 text-sm font-medium text-[var(--text-primary)] hover:brightness-105"
          >
            <FileSpreadsheet className="size-4" aria-hidden="true" />
            <span>Export Excel</span>
          </a>
          <a
            href={pdfUrl}
            className="inline-flex min-h-10 items-center gap-2 rounded-[var(--radius-sm)] bg-[var(--accent-primary)] px-4 text-sm font-medium text-[var(--accent-primary-text)] hover:bg-[var(--accent-primary-hover)]"
          >
            <FileText className="size-4" aria-hidden="true" />
            <span>Export PDF</span>
          </a>
        </div>
      </div>

      <GlassPanel title="Report Filters">
        <form method="GET" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <GlassInput
            label="From Date"
            name="from"
            type="date"
            value={from}
            onChange={(e) => setFrom(e.target.value)}
          />
          <GlassInput
            label="To Date"
            name="to"
            type="date"
            value={to}
            onChange={(e) => setTo(e.target.value)}
          />
          <GlassSelect
            label="Department"
            name="departmentId"
            value={departmentId}
            onChange={(e) => setDepartmentId(e.target.value)}
          >
            <option value="">All Departments</option>
            {departments.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </GlassSelect>
          <GlassSelect
            label="Status"
            name="status"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
          >
            <option value="ALL">All Statuses</option>
            <option value="new">New</option>
            <option value="assigned">Assigned</option>
            <option value="in_progress">In Progress</option>
            <option value="on_hold">On Hold</option>
            <option value="resolved">Resolved</option>
            <option value="closed">Closed</option>
            <option value="reopened">Reopened</option>
          </GlassSelect>
          <GlassSelect
            label="Priority"
            name="priority"
            value={priority}
            onChange={(e) => setPriority(e.target.value)}
          >
            <option value="ALL">All Priorities</option>
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
            <option value="critical">Critical</option>
          </GlassSelect>
          <div className="flex items-end sm:col-span-2 lg:col-span-5">
            <GlassButton type="submit" variant="primary">
              <Download className="size-4" aria-hidden="true" />
              <span>Apply Filters</span>
            </GlassButton>
          </div>
        </form>
      </GlassPanel>

      <GlassPanel title={`Matching Records (${initialRows.length})`}>
        <ResponsiveTable
          data={initialRows}
          columns={columns}
          getRowKey={(r) => `${r.ticketNumber}-${r.itemNumber}`}
          caption="Filtered helpdesk report rows"
          emptyState={
            <GlassSurface variant="solid" className="p-8 text-center text-sm text-[var(--text-secondary)]">
              No report rows match the current filter selection.
            </GlassSurface>
          }
          renderMobileCard={(r) => (
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold tabular-nums">
                  {r.ticketNumber} #{r.itemNumber}
                </span>
                <PriorityBadge
                  priority={priorityDisplayMap[r.priority as DbPriority] ?? "Medium"}
                />
              </div>
              <p className="text-xs text-[var(--text-muted)]">
                {r.departmentName} · {r.deviceAssetId} · {r.technicianName}
              </p>
              <TicketStatusBadge
                status={statusDisplayMap[r.status as TicketStatusValue] ?? "New"}
                escalated={r.isEscalated}
              />
            </div>
          )}
        />
      </GlassPanel>
    </div>
  );
}

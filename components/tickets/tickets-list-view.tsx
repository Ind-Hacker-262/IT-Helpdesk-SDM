"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Eye, Inbox } from "lucide-react";
import { GlassInput, GlassSelect } from "@/components/glass/glass-input";
import { GlassPanel } from "@/components/glass/glass-panel";
import { GlassSurface } from "@/components/glass/glass-surface";
import { TicketStatusBadge } from "@/components/ui/badge";
import { ResponsiveTable, type TableColumn } from "@/components/ui/table";
import { statusDisplayMap } from "@/lib/tickets/formatting";
import type { TicketStatusValue } from "@/permissions";

export interface TicketListRow {
  id: string;
  ticketNumber: string;
  reporterName: string;
  departmentName: string;
  deviceAssetId: string | null;
  deviceName: string | null;
  overallStatus: TicketStatusValue;
  isEscalated: boolean;
  itemCount: number;
  createdAt: string;
}

export function TicketsListView({ tickets }: { tickets: TicketListRow[] }) {
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return tickets.filter((t) => {
      const matchesStatus = statusFilter === "ALL" || t.overallStatus === statusFilter;
      const matchesQuery =
        !q ||
        t.ticketNumber.toLowerCase().includes(q) ||
        t.reporterName.toLowerCase().includes(q) ||
        t.departmentName.toLowerCase().includes(q) ||
        (t.deviceAssetId?.toLowerCase().includes(q) ?? false);
      return matchesStatus && matchesQuery;
    });
  }, [tickets, query, statusFilter]);

  const columns: TableColumn<TicketListRow>[] = [
    {
      key: "ticket",
      header: "Ticket",
      cell: (r) => (
        <div>
          <Link
            href={`/tickets/${r.id}`}
            className="whitespace-nowrap font-semibold text-[var(--accent-primary)] hover:underline tabular-nums"
          >
            {r.ticketNumber}
          </Link>
          <p className="text-xs text-[var(--text-muted)]">
            {r.itemCount} {r.itemCount === 1 ? "item" : "items"}
          </p>
        </div>
      ),
    },
    {
      key: "dept",
      header: "Department & Asset",
      cell: (r) => (
        <div>
          <p className="font-medium">{r.departmentName}</p>
          <p className="text-xs text-[var(--text-muted)]">
            {r.deviceAssetId ?? "General Complaint"}
          </p>
        </div>
      ),
    },
    {
      key: "reporter",
      header: "Reporter",
      cell: (r) => <span className="text-sm">{r.reporterName}</span>,
    },
    {
      key: "status",
      header: "Status",
      cell: (r) => (
        <TicketStatusBadge
          status={statusDisplayMap[r.overallStatus]}
          escalated={r.isEscalated}
        />
      ),
    },
    {
      key: "action",
      header: "Action",
      className: "text-right",
      cell: (r) => (
        <Link
          href={`/tickets/${r.id}`}
          className="inline-flex min-h-9 items-center gap-1.5 rounded-[var(--radius-sm)] px-3 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--glass-bg-subtle)]"
        >
          <Eye className="size-4" aria-hidden="true" />
          <span>Open</span>
        </Link>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-[var(--text-primary)] sm:text-2xl">
          Tickets
        </h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Manage main tickets and per-item technician assignments.
        </p>
      </div>

      <GlassPanel>
        <div className="mb-4 grid gap-3 sm:grid-cols-3">
          <div className="sm:col-span-2">
            <GlassInput
              label="Search tickets"
              placeholder="Reference, reporter, department, or asset ID"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          <GlassSelect
            label="Filter by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="ALL">All statuses</option>
            <option value="new">New</option>
            <option value="assigned">Assigned</option>
            <option value="accepted">Accepted</option>
            <option value="in_progress">In Progress</option>
            <option value="on_hold">On Hold</option>
            <option value="resolved">Resolved</option>
            <option value="closed">Closed</option>
            <option value="reopened">Reopened</option>
          </GlassSelect>
        </div>

        <ResponsiveTable
          data={filtered}
          columns={columns}
          getRowKey={(r) => r.id}
          caption="Tickets list"
          emptyState={
            <GlassSurface variant="solid" className="p-8 text-center">
              <Inbox className="mx-auto size-6 text-[var(--text-muted)]" aria-hidden="true" />
              <p className="mt-2 text-sm font-medium text-[var(--text-primary)]">
                No tickets found
              </p>
              <p className="mt-1 text-xs text-[var(--text-secondary)]">
                Complaints submitted via device QR codes appear here.
              </p>
            </GlassSurface>
          }
          renderMobileCard={(r) => (
            <div className="space-y-2.5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <Link
                    href={`/tickets/${r.id}`}
                    className="font-semibold text-[var(--accent-primary)] hover:underline tabular-nums"
                  >
                    {r.ticketNumber}
                  </Link>
                  <p className="text-xs text-[var(--text-muted)]">
                    {r.departmentName} · {r.deviceAssetId ?? "General"}
                  </p>
                </div>
                <TicketStatusBadge
                  status={statusDisplayMap[r.overallStatus]}
                  escalated={r.isEscalated}
                />
              </div>
              <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
                <span>
                  {r.reporterName} · {r.itemCount} items
                </span>
                <Link
                  href={`/tickets/${r.id}`}
                  className="font-medium text-[var(--accent-primary)] hover:underline"
                >
                  Open
                </Link>
              </div>
            </div>
          )}
        />
      </GlassPanel>
    </div>
  );
}

"use client";

import { useMemo, useState, type FormEvent } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Eye,
  Inbox,
  Plus,
  Wrench,
} from "lucide-react";
import { toast } from "sonner";
import { GlassButton } from "@/components/glass/glass-button";
import { GlassDialog } from "@/components/glass/glass-dialog";
import { GlassInput, GlassSelect, GlassTextarea } from "@/components/glass/glass-input";
import { GlassPanel } from "@/components/glass/glass-panel";
import { GlassStatCard } from "@/components/glass/glass-stat-card";
import { GlassSurface } from "@/components/glass/glass-surface";
import {
  Badge,
  PriorityBadge,
  TicketStatusBadge,
  type PriorityLevel,
  type TicketStatus,
} from "@/components/ui/badge";
import { ResponsiveTable, type TableColumn } from "@/components/ui/table";

interface PreviewTicketRow {
  ticketNumber: string;
  department: string;
  deviceAssetId: string;
  itemSummary: string;
  itemCount: number;
  priority: PriorityLevel;
  status: TicketStatus;
  escalated: boolean;
  slaRemaining: string;
}

const SAMPLE_PREVIEW_TICKETS: PreviewTicketRow[] = [
  {
    ticketNumber: "TKT-2026-000001",
    department: "OPD Reception",
    deviceAssetId: "AST-OPD-014",
    itemSummary: "Desktop fails POST; Keyboard unresponsive; LAN disconnected",
    itemCount: 3,
    priority: "High",
    status: "In Progress",
    escalated: false,
    slaRemaining: "4 working days left",
  },
  {
    ticketNumber: "TKT-2026-000002",
    department: "Pharmacy",
    deviceAssetId: "AST-PHM-008",
    itemSummary: "Thermal label printer paper jam and USB drop",
    itemCount: 2,
    priority: "Critical",
    status: "Assigned",
    escalated: true,
    slaRemaining: "Response due in 2h",
  },
  {
    ticketNumber: "TKT-2026-000003",
    department: "Library",
    deviceAssetId: "AST-LIB-021",
    itemSummary: "Biometric attendance terminal offline",
    itemCount: 1,
    priority: "Medium",
    status: "New",
    escalated: false,
    slaRemaining: "6 working days left",
  },
  {
    ticketNumber: "TKT-2026-000004",
    department: "Examination",
    deviceAssetId: "AST-EXM-003",
    itemSummary: "Laser printer toner cartridge replacement completed",
    itemCount: 1,
    priority: "Low",
    status: "Resolved",
    escalated: false,
    slaRemaining: "Awaiting staff confirmation",
  },
];

/** Phase 2 Liquid Glass visual prototype for layout, primitive, and responsive verification. */
export function DashboardPrototype() {
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [selectedTicket, setSelectedTicket] = useState<PreviewTicketRow | null>(null);
  const [createOpen, setCreateOpen] = useState(false);

  const [formDept, setFormDept] = useState("");
  const [formDesc, setFormDesc] = useState("");
  const [formError, setFormError] = useState<string | undefined>(undefined);

  const filteredTickets = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return SAMPLE_PREVIEW_TICKETS.filter((row) => {
      const matchesStatus = statusFilter === "ALL" || row.status === statusFilter;
      const matchesQuery =
        q.length === 0 ||
        row.ticketNumber.toLowerCase().includes(q) ||
        row.department.toLowerCase().includes(q) ||
        row.deviceAssetId.toLowerCase().includes(q) ||
        row.itemSummary.toLowerCase().includes(q);
      return matchesStatus && matchesQuery;
    });
  }, [searchQuery, statusFilter]);

  const columns: TableColumn<PreviewTicketRow>[] = [
    {
      key: "ticket",
      header: "Ticket",
      cell: (row) => (
        <div>
          <p className="whitespace-nowrap font-semibold text-[var(--text-primary)] tabular-nums">
            {row.ticketNumber}
          </p>
          <p className="text-xs text-[var(--text-muted)]">
            {row.itemCount} {row.itemCount === 1 ? "item" : "items"}
          </p>
        </div>
      ),
    },
    {
      key: "asset",
      header: "Department & Asset",
      cell: (row) => (
        <div>
          <p className="font-medium text-[var(--text-primary)]">{row.department}</p>
          <p className="text-xs text-[var(--text-muted)]">{row.deviceAssetId}</p>
        </div>
      ),
    },
    {
      key: "summary",
      header: "Complaint Summary",
      cell: (row) => (
        <p className="max-w-xs truncate text-sm text-[var(--text-secondary)]">
          {row.itemSummary}
        </p>
      ),
    },
    {
      key: "priority",
      header: "Priority",
      cell: (row) => <PriorityBadge priority={row.priority} />,
    },
    {
      key: "status",
      header: "Status",
      cell: (row) => (
        <TicketStatusBadge status={row.status} escalated={row.escalated} />
      ),
    },
    {
      key: "actions",
      header: "Action",
      className: "text-right",
      cell: (row) => (
        <GlassButton
          size="sm"
          variant="ghost"
          onClick={() => setSelectedTicket(row)}
          aria-label={`Inspect ${row.ticketNumber}`}
        >
          <Eye className="size-4" aria-hidden="true" />
          <span>Inspect</span>
        </GlassButton>
      ),
    },
  ];

  function handlePreviewSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!formDept || formDesc.trim().length < 10) {
      setFormError("Select a department and describe the issue (at least 10 characters).");
      return;
    }
    setFormError(undefined);
    setCreateOpen(false);
    setFormDept("");
    setFormDesc("");
    toast.success("Form validation passed", {
      description: "Live ticket submission will persist to PostgreSQL in Phase 4.",
    });
  }

  return (
    <div className="space-y-6">
      {/* Header + single clear primary action */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-semibold tracking-tight text-[var(--text-primary)] sm:text-2xl">
              Operations Dashboard
            </h1>
            <Badge tone="info">Development Preview Data</Badge>
          </div>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Phase 2 Liquid Glass prototype displaying clearly labelled sample records prior to Phase 3 database integration.
          </p>
        </div>

        <GlassButton
          variant="primary"
          onClick={() => setCreateOpen(true)}
          className="w-full shrink-0 sm:w-auto"
        >
          <Plus className="size-4" aria-hidden="true" />
          <span>Create Ticket</span>
        </GlassButton>
      </div>

      {/* Stat strip */}
      <section
        aria-label="Preview queue summary"
        className="grid grid-cols-1 gap-3 min-[360px]:grid-cols-2 xl:grid-cols-4 sm:gap-3.5"
      >
        <GlassStatCard
          label="Sample Open Tickets"
          value={3}
          detail="Development preview count"
          icon={Inbox}
          tone="info"
        />
        <GlassStatCard
          label="In Progress"
          value={1}
          detail="Active technician work"
          icon={Wrench}
          tone="warning"
        />
        <GlassStatCard
          label="Escalated"
          value={1}
          detail="Flagged without losing state"
          icon={AlertTriangle}
          tone="danger"
        />
        <GlassStatCard
          label="Awaiting Confirmation"
          value={1}
          detail="Resolved sample item"
          icon={CheckCircle2}
          tone="success"
        />
      </section>

      {/* Filter & Queue Panel */}
      <GlassPanel
        title="Complaint Queue (Sample Preview)"
        description="Responsive layout switches from stacked cards on mobile to a structured table on wider screens."
      >
        <div className="mb-4 grid gap-3 sm:grid-cols-3">
          <div className="sm:col-span-2">
            <GlassInput
              label="Search tickets"
              placeholder="Search reference, department, asset ID, or issue"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          <GlassSelect
            label="Filter by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="ALL">All statuses</option>
            <option value="New">New</option>
            <option value="Assigned">Assigned</option>
            <option value="In Progress">In Progress</option>
            <option value="Resolved">Resolved</option>
          </GlassSelect>
        </div>

        <ResponsiveTable
          data={filteredTickets}
          columns={columns}
          getRowKey={(row) => row.ticketNumber}
          caption="Sample ticket queue"
          emptyState={
            <GlassSurface variant="solid" className="p-8 text-center">
              <Clock className="mx-auto size-6 text-[var(--text-muted)]" aria-hidden="true" />
              <p className="mt-2 text-sm font-medium text-[var(--text-primary)]">
                No matching preview tickets
              </p>
              <p className="mt-1 text-xs text-[var(--text-secondary)]">
                Clear your search or status filter to view all sample records.
              </p>
              <div className="mt-4">
                <GlassButton
                  size="sm"
                  onClick={() => {
                    setSearchQuery("");
                    setStatusFilter("ALL");
                  }}
                >
                  Reset Filters
                </GlassButton>
              </div>
            </GlassSurface>
          }
          renderMobileCard={(row) => (
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[var(--text-primary)] tabular-nums">
                    {row.ticketNumber}
                  </p>
                  <p className="text-xs text-[var(--text-muted)]">
                    {row.department} · {row.deviceAssetId}
                  </p>
                </div>
                <PriorityBadge priority={row.priority} />
              </div>

              <p className="text-sm text-[var(--text-secondary)]">{row.itemSummary}</p>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--glass-border)] pt-3">
                <TicketStatusBadge status={row.status} escalated={row.escalated} />
                <GlassButton
                  size="sm"
                  variant="secondary"
                  onClick={() => setSelectedTicket(row)}
                >
                  Inspect
                </GlassButton>
              </div>
            </div>
          )}
        />
      </GlassPanel>

      {/* Inspect Ticket Dialog */}
      <GlassDialog
        open={Boolean(selectedTicket)}
        onOpenChange={(open) => {
          if (!open) setSelectedTicket(null);
        }}
        title={selectedTicket ? selectedTicket.ticketNumber : "Ticket Details"}
        description={
          selectedTicket
            ? `${selectedTicket.department} (${selectedTicket.deviceAssetId})`
            : undefined
        }
        footer={
          <GlassButton variant="primary" onClick={() => setSelectedTicket(null)}>
            Close
          </GlassButton>
        }
      >
        {selectedTicket ? (
          <div className="space-y-3 text-sm">
            <div className="flex flex-wrap items-center gap-2">
              <TicketStatusBadge
                status={selectedTicket.status}
                escalated={selectedTicket.escalated}
              />
              <PriorityBadge priority={selectedTicket.priority} />
            </div>
            <div className="rounded-[var(--radius-sm)] border border-[var(--glass-border)] bg-[var(--glass-bg-subtle)] p-3">
              <p className="text-xs font-medium uppercase tracking-wider text-[var(--text-muted)]">
                Complaint Items ({selectedTicket.itemCount})
              </p>
              <p className="mt-1 text-[var(--text-primary)]">{selectedTicket.itemSummary}</p>
            </div>
            <p className="text-xs text-[var(--text-secondary)]">
              SLA indicator: {selectedTicket.slaRemaining}
            </p>
          </div>
        ) : null}
      </GlassDialog>

      {/* Create Ticket Form Dialog */}
      <GlassDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        title="Create Ticket (UI Validation Preview)"
        description="Minimal, keyboard-accessible complaint form pattern."
      >
        <form onSubmit={handlePreviewSubmit} noValidate className="space-y-4">
          <GlassSelect
            label="Department"
            required
            value={formDept}
            onChange={(e) => setFormDept(e.target.value)}
          >
            <option value="">Select department</option>
            <option value="OPD">OPD</option>
            <option value="Pharmacy">Pharmacy</option>
            <option value="Library">Library</option>
            <option value="IT">IT</option>
          </GlassSelect>
          <GlassTextarea
            label="Problem Description"
            required
            placeholder="Describe the hardware, software, or network problem"
            value={formDesc}
            onChange={(e) => setFormDesc(e.target.value)}
            error={formError}
          />
          <div className="flex flex-wrap justify-end gap-2 pt-2">
            <GlassButton variant="ghost" onClick={() => setCreateOpen(false)}>
              Cancel
            </GlassButton>
            <GlassButton type="submit" variant="primary">
              Submit Preview
            </GlassButton>
          </div>
        </form>
      </GlassDialog>
    </div>
  );
}

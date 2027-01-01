"use client";

import { useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, Inbox, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { submitPublicTicketAction } from "@/app/actions/tickets";
import { GlassButton } from "@/components/glass/glass-button";
import { GlassDialog } from "@/components/glass/glass-dialog";
import { GlassInput, GlassSelect, GlassTextarea } from "@/components/glass/glass-input";
import { GlassPanel } from "@/components/glass/glass-panel";
import { GlassSurface } from "@/components/glass/glass-surface";
import { TicketStatusBadge } from "@/components/ui/badge";
import { ResponsiveTable, type TableColumn } from "@/components/ui/table";
import { PROBLEM_CATEGORIES, statusDisplayMap } from "@/lib/tickets/formatting";
import type { TicketStatusValue } from "@/permissions";
import { submitComplaintSchema } from "@/validation/common";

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

interface DraftComplaintItem {
  description: string;
  category: string;
  priority: "low" | "medium" | "high" | "critical";
}

export function TicketsListView({
  tickets,
  departments = [],
  devices = [],
  canCreate = false,
}: {
  tickets: TicketListRow[];
  departments?: Array<{ id: string; name: string }>;
  devices?: Array<{ id: string; assetId: string; name: string; departmentId: string }>;
  canCreate?: boolean;
}) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");

  const [createOpen, setCreateOpen] = useState(false);
  const [reporterName, setReporterName] = useState("");
  const [reporterContact, setReporterContact] = useState("");
  const [departmentId, setDepartmentId] = useState(departments[0]?.id ?? "");
  const [deviceId, setDeviceId] = useState("");
  const [items, setItems] = useState<DraftComplaintItem[]>([
    { description: "", category: PROBLEM_CATEGORIES[0], priority: "medium" },
  ]);
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState<string | undefined>(undefined);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});

  const departmentDevices = useMemo(
    () => devices.filter((d) => !departmentId || d.departmentId === departmentId),
    [devices, departmentId],
  );

  function openCreateDialog() {
    setReporterName("");
    setReporterContact("");
    setDepartmentId(departments[0]?.id ?? "");
    setDeviceId("");
    setItems([{ description: "", category: PROBLEM_CATEGORIES[0], priority: "medium" }]);
    setFormError(undefined);
    setFieldErrors({});
    setCreateOpen(true);
  }

  function updateDraftItem(index: number, patch: Partial<DraftComplaintItem>) {
    setItems((prev) => prev.map((it, idx) => (idx === index ? { ...it, ...patch } : it)));
  }

  async function handleCreateSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(undefined);
    setFieldErrors({});

    const parsed = submitComplaintSchema.safeParse({
      reporterName,
      reporterContact,
      departmentId,
      deviceId: deviceId || null,
      items,
    });
    if (!parsed.success) {
      setFieldErrors(parsed.error.flatten().fieldErrors as Record<string, string[]>);
      setFormError(parsed.error.issues[0]?.message ?? "Could not create ticket.");
      return;
    }

    setBusy(true);
    const res = await submitPublicTicketAction(parsed.data);
    setBusy(false);

    if (!res.ok || !res.data) {
      setFormError(res.error?.message ?? "Could not create ticket.");
      setFieldErrors(res.error?.fieldErrors ?? {});
      return;
    }

    setCreateOpen(false);
    toast.success(`Ticket ${res.data.ticketNumber} created.`);
    router.refresh();
  }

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
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-[var(--text-primary)] sm:text-2xl">
            Tickets
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Manage main tickets and per-item technician assignments.
          </p>
        </div>
        {canCreate && departments.length > 0 ? (
          <GlassButton variant="primary" onClick={openCreateDialog}>
            <Plus className="size-4" aria-hidden="true" />
            <span>Create Ticket</span>
          </GlassButton>
        ) : null}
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

      <GlassDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        title="Create Ticket"
        description="Log a staff or department IT complaint directly into the helpdesk queue."
      >
        <form onSubmit={handleCreateSubmit} noValidate className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <GlassInput
              label="Reporter Name"
              required
              placeholder="Dr. Meera Rao"
              value={reporterName}
              error={fieldErrors.reporterName?.[0]}
              onChange={(e) => setReporterName(e.target.value)}
            />
            <GlassInput
              label="Phone Number"
              type="tel"
              autoComplete="tel"
              placeholder="Phone number"
              value={reporterContact}
              error={fieldErrors.reporterContact?.[0]}
              onChange={(e) => setReporterContact(e.target.value)}
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <GlassSelect
              label="Department"
              required
              value={departmentId}
              error={fieldErrors.departmentId?.[0]}
              onChange={(e) => {
                setDepartmentId(e.target.value);
                setDeviceId("");
              }}
            >
              {departments.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </GlassSelect>
            <GlassSelect
              label="Device (Optional)"
              value={deviceId}
              onChange={(e) => setDeviceId(e.target.value)}
            >
              <option value="">General Department Issue (No specific device)</option>
              {departmentDevices.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.assetId} — {d.name}
                </option>
              ))}
            </GlassSelect>
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-[var(--text-primary)]">
                Complaint Items ({items.length})
              </p>
              <GlassButton
                size="sm"
                onClick={() =>
                  setItems((prev) => [
                    ...prev,
                    { description: "", category: PROBLEM_CATEGORIES[0], priority: "medium" },
                  ])
                }
              >
                <Plus className="size-3.5" aria-hidden="true" />
                <span>Add Item</span>
              </GlassButton>
            </div>

            {items.map((item, idx) => (
              <div
                key={idx}
                className="space-y-2.5 rounded-[var(--radius-md)] border border-[var(--glass-border)] bg-[var(--glass-bg-subtle)] p-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold uppercase tracking-wide text-[var(--text-muted)]">
                    Item {idx + 1}
                  </span>
                  {items.length > 1 ? (
                    <button
                      type="button"
                      onClick={() => setItems((prev) => prev.filter((_, i) => i !== idx))}
                      className="inline-flex min-h-7 items-center gap-1 rounded px-2 text-xs text-[var(--status-danger-text)] hover:bg-[var(--status-danger-bg)]"
                    >
                      <Trash2 className="size-3" aria-hidden="true" />
                      <span>Remove</span>
                    </button>
                  ) : null}
                </div>
                <GlassTextarea
                  label="Problem Description"
                  required
                  rows={2}
                  placeholder="Describe the hardware, software, or network issue"
                  value={item.description}
                  onChange={(e) => updateDraftItem(idx, { description: e.target.value })}
                />
                <div className="grid gap-3 sm:grid-cols-2">
                  <GlassSelect
                    label="Category"
                    value={item.category}
                    onChange={(e) => updateDraftItem(idx, { category: e.target.value })}
                  >
                    {PROBLEM_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </GlassSelect>
                  <GlassSelect
                    label="Priority"
                    value={item.priority}
                    onChange={(e) =>
                      updateDraftItem(idx, {
                        priority: e.target.value as DraftComplaintItem["priority"],
                      })
                    }
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                    <option value="critical">Critical</option>
                  </GlassSelect>
                </div>
              </div>
            ))}
          </div>

          {formError ? (
            <p
              role="alert"
              className="rounded-[var(--radius-sm)] border border-[var(--status-danger-border)] bg-[var(--status-danger-bg)] px-3 py-2 text-xs font-medium text-[var(--status-danger-text)]"
            >
              {formError}
            </p>
          ) : null}

          <div className="flex justify-end gap-2 pt-2">
            <GlassButton variant="ghost" onClick={() => setCreateOpen(false)}>
              Cancel
            </GlassButton>
            <GlassButton type="submit" variant="primary" loading={busy}>
              Create Ticket
            </GlassButton>
          </div>
        </form>
      </GlassDialog>
    </div>
  );
}

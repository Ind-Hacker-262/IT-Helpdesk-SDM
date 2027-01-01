"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Check,
  Clock,
  MessageSquarePlus,
  PauseCircle,
  Play,
  ShieldAlert,
  UserPlus,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import {
  escalateTicketAction,
  extendSlaAction,
} from "@/app/actions/advanced";
import {
  addWorkNoteAction,
  assignItemAction,
  rejectAssignmentAction,
  transitionItemStatusAction,
  updateItemPriorityAction,
} from "@/app/actions/tickets";
import { GlassButton } from "@/components/glass/glass-button";
import { GlassDialog } from "@/components/glass/glass-dialog";
import { GlassInput, GlassSelect, GlassTextarea } from "@/components/glass/glass-input";
import { GlassPanel } from "@/components/glass/glass-panel";
import { GlassSurface } from "@/components/glass/glass-surface";
import { PriorityBadge, TicketStatusBadge } from "@/components/ui/badge";
import {
  priorityDisplayMap,
  statusDisplayMap,
  type DbPriority,
} from "@/lib/tickets/formatting";
import type { TicketStatusValue, UserRole } from "@/permissions";

export interface TicketDetailProps {
  actorId: string;
  actorRole: UserRole;
  canAssign: boolean;
  canChangePriority: boolean;
  canEscalate: boolean;
  canExtendSla: boolean;
  technicians: Array<{ id: string; name: string }>;
  ticket: {
    id: string;
    ticketNumber: string;
    reporterName: string;
    reporterContact: string;
    departmentName: string;
    deviceAssetId: string | null;
    deviceName: string | null;
    overallStatus: TicketStatusValue;
    isEscalated: boolean;
    createdAt: string;
  };
  items: Array<{
    id: string;
    itemNumber: number;
    description: string;
    category: string;
    priority: DbPriority;
    status: TicketStatusValue;
    isEscalated: boolean;
    assignedTechnicianId: string | null;
    assignedTechnicianName: string | null;
    resolutionSummary: string | null;
  }>;
  notes: Array<{
    id: string;
    complaintItemId: string;
    authorName: string;
    visibility: "internal" | "public";
    body: string;
    createdAt: string;
  }>;
  assignments: Array<{
    id: string;
    complaintItemId: string;
    technicianName: string;
    decisionStatus: "pending" | "accepted" | "rejected" | "reassigned";
    rejectionReason: string | null;
    createdAt: string;
  }>;
  history: Array<{
    id: string;
    newStatus: TicketStatusValue;
    actorLabel: string;
    reason: string | null;
    createdAt: string;
  }>;
}

export function TicketDetailView({
  actorId,
  actorRole,
  canAssign,
  canChangePriority,
  canEscalate,
  canExtendSla,
  technicians,
  ticket,
  items,
  notes,
  assignments,
  history,
}: TicketDetailProps) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  const [assignItemId, setAssignItemId] = useState<string | null>(null);
  const [selectedTechId, setSelectedTechId] = useState(technicians[0]?.id ?? "");

  const [rejectItemId, setRejectItemId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState("");

  const [holdItemId, setHoldItemId] = useState<string | null>(null);
  const [holdReason, setHoldReason] = useState("");

  const [resolveItemId, setResolveItemId] = useState<string | null>(null);
  const [resolutionText, setResolutionText] = useState("");

  const [noteItemId, setNoteItemId] = useState<string | null>(null);
  const [noteVisibility, setNoteVisibility] = useState<"internal" | "public">("internal");
  const [noteBody, setNoteBody] = useState("");

  const [escalateItemId, setEscalateItemId] = useState<string | null>(null);
  const [escalateReason, setEscalateReason] = useState("");

  const [extendItemId, setExtendItemId] = useState<string | null>(null);
  const [extendDueAt, setExtendDueAt] = useState("");
  const [extendReason, setExtendReason] = useState("");

  async function runAction(fn: () => Promise<{ ok: boolean; error?: { message: string } }>, msg: string) {
    setBusy(true);
    const res = await fn();
    setBusy(false);
    if (!res.ok) {
      toast.error(res.error?.message ?? "Action failed.");
      return false;
    }
    toast.success(msg);
    router.refresh();
    return true;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Link
            href="/tickets"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--accent-primary)] hover:underline"
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            <span>Back to Tickets</span>
          </Link>
          <h1 className="mt-2 text-xl font-semibold tracking-tight text-[var(--text-primary)] sm:text-2xl tabular-nums">
            {ticket.ticketNumber}
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            {ticket.departmentName}
            {ticket.deviceAssetId ? ` · ${ticket.deviceName} (${ticket.deviceAssetId})` : " · General Complaint"}
            {" · "}Reported by {ticket.reporterName}
            {ticket.reporterContact ? ` (${ticket.reporterContact})` : ""}
          </p>
        </div>
        <TicketStatusBadge
          status={statusDisplayMap[ticket.overallStatus]}
          escalated={ticket.isEscalated}
        />
      </div>

      <GlassPanel title={`Complaint Items (${items.length})`}>
        <div className="space-y-4">
          {items.map((item) => {
            const isOwner = item.assignedTechnicianId === actorId;
            const canWork = actorRole === "super_admin" || isOwner;
            const itemNotes = notes.filter((n) => n.complaintItemId === item.id);
            const itemAssignments = assignments.filter((a) => a.complaintItemId === item.id);

            return (
              <GlassSurface key={item.id} variant="solid" className="space-y-3 p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                      Item #{item.itemNumber} · {item.category}
                    </p>
                    <p className="mt-1 text-sm font-medium text-[var(--text-primary)]">
                      {item.description}
                    </p>
                    <p className="mt-1 text-xs text-[var(--text-secondary)]">
                      Technician:{" "}
                      <strong>{item.assignedTechnicianName ?? "Unassigned"}</strong>
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <PriorityBadge priority={priorityDisplayMap[item.priority]} />
                    <TicketStatusBadge
                      status={statusDisplayMap[item.status]}
                      escalated={item.isEscalated}
                    />
                  </div>
                </div>

                {item.resolutionSummary ? (
                  <div className="rounded-[var(--radius-sm)] border border-[var(--status-success-border)] bg-[var(--status-success-bg)] p-3 text-xs text-[var(--status-success-text)]">
                    <p className="font-semibold">Resolution Summary</p>
                    <p className="mt-0.5">{item.resolutionSummary}</p>
                  </div>
                ) : null}

                {/* Item Action Bar */}
                <div className="flex flex-wrap items-center gap-2 border-t border-[var(--glass-border)] pt-3">
                  {canAssign &&
                  ["new", "assigned", "accepted", "in_progress", "on_hold", "reopened"].includes(
                    item.status,
                  ) ? (
                    <GlassButton
                      size="sm"
                      variant="secondary"
                      onClick={() => setAssignItemId(item.id)}
                    >
                      <UserPlus className="size-3.5" aria-hidden="true" />
                      <span>
                        {item.assignedTechnicianId ? "Reassign" : "Assign Technician"}
                      </span>
                    </GlassButton>
                  ) : null}

                  {canChangePriority ? (
                    <label className="inline-flex items-center gap-1.5 text-xs text-[var(--text-secondary)]">
                      <span>Priority:</span>
                      <select
                        aria-label={`Priority for item ${item.itemNumber}`}
                        value={item.priority}
                        disabled={busy}
                        onChange={(e) => {
                          void runAction(
                            () =>
                              updateItemPriorityAction(ticket.id, {
                                complaintItemId: item.id,
                                priority: e.target.value,
                              }),
                            "Priority updated.",
                          );
                        }}
                        className="min-h-8 rounded-[var(--radius-sm)] border border-[var(--glass-border-strong)] bg-[var(--glass-bg-solid)] px-2 text-xs text-[var(--text-primary)]"
                      >
                        <option value="low">Low</option>
                        <option value="medium">Medium</option>
                        <option value="high">High</option>
                        <option value="critical">Critical</option>
                      </select>
                    </label>
                  ) : null}

                  {canWork && item.status === "assigned" ? (
                    <>
                      <GlassButton
                        size="sm"
                        variant="primary"
                        loading={busy}
                        onClick={() => {
                          void runAction(
                            () =>
                              transitionItemStatusAction(ticket.id, {
                                complaintItemId: item.id,
                                status: "accepted",
                              }),
                            "Assignment accepted.",
                          );
                        }}
                      >
                        <Check className="size-3.5" aria-hidden="true" />
                        <span>Accept</span>
                      </GlassButton>
                      <GlassButton
                        size="sm"
                        variant="danger"
                        onClick={() => setRejectItemId(item.id)}
                      >
                        <XCircle className="size-3.5" aria-hidden="true" />
                        <span>Reject</span>
                      </GlassButton>
                    </>
                  ) : null}

                  {canWork &&
                  (item.status === "accepted" ||
                    item.status === "on_hold" ||
                    item.status === "reopened") ? (
                    <GlassButton
                      size="sm"
                      variant="primary"
                      loading={busy}
                      onClick={() => {
                        void runAction(
                          () =>
                            transitionItemStatusAction(ticket.id, {
                              complaintItemId: item.id,
                              status: "in_progress",
                            }),
                          "Item moved to In Progress.",
                        );
                      }}
                    >
                      <Play className="size-3.5" aria-hidden="true" />
                      <span>Start Work</span>
                    </GlassButton>
                  ) : null}

                  {canWork &&
                  (item.status === "accepted" || item.status === "in_progress") ? (
                    <GlassButton
                      size="sm"
                      variant="secondary"
                      onClick={() => setHoldItemId(item.id)}
                    >
                      <PauseCircle className="size-3.5" aria-hidden="true" />
                      <span>Put On Hold</span>
                    </GlassButton>
                  ) : null}

                  {canWork &&
                  (item.status === "in_progress" || item.status === "on_hold") ? (
                    <GlassButton
                      size="sm"
                      variant="primary"
                      onClick={() => setResolveItemId(item.id)}
                    >
                      <Check className="size-3.5" aria-hidden="true" />
                      <span>Resolve</span>
                    </GlassButton>
                  ) : null}

                  {(canAssign || canWork) ? (
                    <GlassButton
                      size="sm"
                      variant="ghost"
                      onClick={() => setNoteItemId(item.id)}
                    >
                      <MessageSquarePlus className="size-3.5" aria-hidden="true" />
                      <span>Add Note</span>
                    </GlassButton>
                  ) : null}

                  {canExtendSla && !["resolved", "closed"].includes(item.status) ? (
                    <GlassButton
                      size="sm"
                      variant="ghost"
                      onClick={() => setExtendItemId(item.id)}
                    >
                      <Clock className="size-3.5" aria-hidden="true" />
                      <span>Extend SLA</span>
                    </GlassButton>
                  ) : null}

                  {canEscalate && !["resolved", "closed"].includes(item.status) ? (
                    <GlassButton
                      size="sm"
                      variant="danger"
                      onClick={() => setEscalateItemId(item.id)}
                    >
                      <ShieldAlert className="size-3.5" aria-hidden="true" />
                      <span>Escalate</span>
                    </GlassButton>
                  ) : null}
                </div>

                {itemNotes.length > 0 ? (
                  <div className="space-y-1.5 border-t border-[var(--glass-border)] pt-2.5 text-xs">
                    <p className="font-semibold text-[var(--text-muted)]">Work Notes</p>
                    {itemNotes.map((n) => (
                      <p key={n.id} className="text-[var(--text-secondary)]">
                        <span className="font-semibold uppercase text-[10px] text-[var(--text-muted)]">
                          [{n.visibility}]{" "}
                        </span>
                        <strong>{n.authorName}:</strong> {n.body}
                      </p>
                    ))}
                  </div>
                ) : null}

                {itemAssignments.length > 0 ? (
                  <div className="space-y-1 border-t border-[var(--glass-border)] pt-2 text-xs text-[var(--text-muted)]">
                    <p className="font-semibold">Assignment History</p>
                    {itemAssignments.map((a) => (
                      <p key={a.id}>
                        {a.technicianName} — {a.decisionStatus}
                        {a.rejectionReason ? ` (${a.rejectionReason})` : ""}
                      </p>
                    ))}
                  </div>
                ) : null}
              </GlassSurface>
            );
          })}
        </div>
      </GlassPanel>

      <GlassPanel title="Ticket Status History">
        <ol className="space-y-2 text-sm">
          {history.map((h) => (
            <li
              key={h.id}
              className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[var(--glass-border)] pb-2 last:border-b-0"
            >
              <div>
                <span className="font-medium">{statusDisplayMap[h.newStatus]}</span>
                <span className="text-[var(--text-secondary)]">
                  {" "}
                  by {h.actorLabel}
                  {h.reason ? ` — ${h.reason}` : ""}
                </span>
              </div>
              <span className="text-xs text-[var(--text-muted)]">
                {new Date(h.createdAt).toLocaleString()}
              </span>
            </li>
          ))}
        </ol>
      </GlassPanel>

      {/* Assign Technician Dialog */}
      <GlassDialog
        open={Boolean(assignItemId)}
        onOpenChange={(o) => !o && setAssignItemId(null)}
        title="Assign Technician"
        footer={
          <>
            <GlassButton variant="ghost" onClick={() => setAssignItemId(null)}>
              Cancel
            </GlassButton>
            <GlassButton
              variant="primary"
              loading={busy}
              disabled={!selectedTechId}
              onClick={async () => {
                if (!assignItemId) return;
                const ok = await runAction(
                  () =>
                    assignItemAction(ticket.id, {
                      complaintItemId: assignItemId,
                      technicianId: selectedTechId,
                    }),
                  "Technician assigned.",
                );
                if (ok) setAssignItemId(null);
              }}
            >
              Assign Technician
            </GlassButton>
          </>
        }
      >
        <GlassSelect
          label="Technician"
          required
          value={selectedTechId}
          onChange={(e) => setSelectedTechId(e.target.value)}
        >
          {technicians.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
            </option>
          ))}
        </GlassSelect>
      </GlassDialog>

      {/* Reject Assignment Dialog */}
      <GlassDialog
        open={Boolean(rejectItemId)}
        onOpenChange={(o) => !o && setRejectItemId(null)}
        title="Reject Assignment"
        description="A reason is mandatory when declining an assignment."
        footer={
          <>
            <GlassButton variant="ghost" onClick={() => setRejectItemId(null)}>
              Cancel
            </GlassButton>
            <GlassButton
              variant="danger"
              loading={busy}
              onClick={async () => {
                if (!rejectItemId) return;
                const ok = await runAction(
                  () =>
                    rejectAssignmentAction(ticket.id, {
                      complaintItemId: rejectItemId,
                      reason: rejectReason,
                    }),
                  "Assignment rejected.",
                );
                if (ok) {
                  setRejectItemId(null);
                  setRejectReason("");
                }
              }}
            >
              Confirm Rejection
            </GlassButton>
          </>
        }
      >
        <GlassTextarea
          label="Rejection Reason"
          required
          value={rejectReason}
          onChange={(e) => setRejectReason(e.target.value)}
          placeholder="Example: Assigned to network specialist; hardware vendor support needed"
        />
      </GlassDialog>

      {/* Put On Hold Dialog */}
      <GlassDialog
        open={Boolean(holdItemId)}
        onOpenChange={(o) => !o && setHoldItemId(null)}
        title="Place Item On Hold"
        footer={
          <>
            <GlassButton variant="ghost" onClick={() => setHoldItemId(null)}>
              Cancel
            </GlassButton>
            <GlassButton
              variant="primary"
              loading={busy}
              onClick={async () => {
                if (!holdItemId) return;
                const ok = await runAction(
                  () =>
                    transitionItemStatusAction(ticket.id, {
                      complaintItemId: holdItemId,
                      status: "on_hold",
                      reason: holdReason,
                    }),
                  "Item placed on hold.",
                );
                if (ok) {
                  setHoldItemId(null);
                  setHoldReason("");
                }
              }}
            >
              Save Hold Status
            </GlassButton>
          </>
        }
      >
        <GlassTextarea
          label="Hold Reason"
          required
          value={holdReason}
          onChange={(e) => setHoldReason(e.target.value)}
          placeholder="Example: Waiting for replacement power supply unit"
        />
      </GlassDialog>

      {/* Resolve Dialog */}
      <GlassDialog
        open={Boolean(resolveItemId)}
        onOpenChange={(o) => !o && setResolveItemId(null)}
        title="Resolve Complaint Item"
        footer={
          <>
            <GlassButton variant="ghost" onClick={() => setResolveItemId(null)}>
              Cancel
            </GlassButton>
            <GlassButton
              variant="primary"
              loading={busy}
              onClick={async () => {
                if (!resolveItemId) return;
                const ok = await runAction(
                  () =>
                    transitionItemStatusAction(ticket.id, {
                      complaintItemId: resolveItemId,
                      status: "resolved",
                      resolutionSummary: resolutionText,
                    }),
                  "Item marked resolved.",
                );
                if (ok) {
                  setResolveItemId(null);
                  setResolutionText("");
                }
              }}
            >
              Mark Resolved
            </GlassButton>
          </>
        }
      >
        <GlassTextarea
          label="Resolution Details"
          required
          value={resolutionText}
          onChange={(e) => setResolutionText(e.target.value)}
          placeholder="Describe the fix applied and verification completed"
        />
      </GlassDialog>

      {/* Add Work Note Dialog */}
      <GlassDialog
        open={Boolean(noteItemId)}
        onOpenChange={(o) => !o && setNoteItemId(null)}
        title="Add Work Note"
        footer={
          <>
            <GlassButton variant="ghost" onClick={() => setNoteItemId(null)}>
              Cancel
            </GlassButton>
            <GlassButton
              variant="primary"
              loading={busy}
              onClick={async () => {
                if (!noteItemId) return;
                const ok = await runAction(
                  () =>
                    addWorkNoteAction(ticket.id, {
                      complaintItemId: noteItemId,
                      visibility: noteVisibility,
                      body: noteBody,
                    }),
                  "Work note added.",
                );
                if (ok) {
                  setNoteItemId(null);
                  setNoteBody("");
                }
              }}
            >
              Save Note
            </GlassButton>
          </>
        }
      >
        <div className="space-y-3">
          <GlassSelect
            label="Visibility"
            value={noteVisibility}
            onChange={(e) =>
              setNoteVisibility(e.target.value as "internal" | "public")
            }
          >
            <option value="internal">Internal (IT staff only)</option>
            <option value="public">Public (Visible on staff ticket tracker)</option>
          </GlassSelect>
          <GlassTextarea
            label="Note"
            required
            value={noteBody}
            onChange={(e) => setNoteBody(e.target.value)}
          />
        </div>
      </GlassDialog>

      {/* Extend SLA Dialog */}
      <GlassDialog
        open={Boolean(extendItemId)}
        onOpenChange={(o) => !o && setExtendItemId(null)}
        title="Extend SLA Deadline"
        footer={
          <>
            <GlassButton variant="ghost" onClick={() => setExtendItemId(null)}>
              Cancel
            </GlassButton>
            <GlassButton
              variant="primary"
              loading={busy}
              onClick={async () => {
                if (!extendItemId) return;
                const ok = await runAction(
                  () =>
                    extendSlaAction(ticket.id, {
                      complaintItemId: extendItemId,
                      newDueAt: extendDueAt,
                      reason: extendReason,
                    }),
                  "SLA deadline extended.",
                );
                if (ok) {
                  setExtendItemId(null);
                  setExtendDueAt("");
                  setExtendReason("");
                }
              }}
            >
              Save Extension
            </GlassButton>
          </>
        }
      >
        <div className="space-y-3">
          <GlassInput
            label="New Due Date & Time"
            type="datetime-local"
            required
            value={extendDueAt}
            onChange={(e) => setExtendDueAt(e.target.value)}
          />
          <GlassTextarea
            label="Extension Reason"
            required
            value={extendReason}
            onChange={(e) => setExtendReason(e.target.value)}
          />
        </div>
      </GlassDialog>

      {/* Escalate Dialog */}
      <GlassDialog
        open={Boolean(escalateItemId)}
        onOpenChange={(o) => !o && setEscalateItemId(null)}
        title="Escalate Complaint Item"
        description="Marks the item and ticket as Escalated while preserving the current work status."
        footer={
          <>
            <GlassButton variant="ghost" onClick={() => setEscalateItemId(null)}>
              Cancel
            </GlassButton>
            <GlassButton
              variant="danger"
              loading={busy}
              onClick={async () => {
                if (!escalateItemId) return;
                const ok = await runAction(
                  () =>
                    escalateTicketAction(ticket.id, {
                      ticketId: ticket.id,
                      complaintItemId: escalateItemId,
                      level: 1,
                      reason: escalateReason,
                    }),
                  "Ticket escalated.",
                );
                if (ok) {
                  setEscalateItemId(null);
                  setEscalateReason("");
                }
              }}
            >
              Confirm Escalation
            </GlassButton>
          </>
        }
      >
        <GlassTextarea
          label="Escalation Reason"
          required
          value={escalateReason}
          onChange={(e) => setEscalateReason(e.target.value)}
        />
      </GlassDialog>
    </div>
  );
}

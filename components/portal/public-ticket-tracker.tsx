"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import {
  confirmPublicTicketAction,
  reopenPublicTicketAction,
} from "@/app/actions/tickets";
import { GlassButton } from "@/components/glass/glass-button";
import { GlassDialog } from "@/components/glass/glass-dialog";
import { GlassTextarea } from "@/components/glass/glass-input";
import { GlassPanel } from "@/components/glass/glass-panel";
import { GlassSurface } from "@/components/glass/glass-surface";
import { PriorityBadge, TicketStatusBadge } from "@/components/ui/badge";
import {
  priorityDisplayMap,
  statusDisplayMap,
  type DbPriority,
} from "@/lib/tickets/formatting";
import type { TicketStatusValue } from "@/permissions";

export interface PublicTicketData {
  ticket: {
    id: string;
    ticketNumber: string;
    reporterName?: string;
    departmentName: string;
    deviceName: string | null;
    deviceAssetId: string | null;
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
    resolutionSummary: string | null;
    technicianName: string | null;
  }>;
  publicNotes: Array<{
    id: string;
    complaintItemId: string;
    authorName: string;
    body: string;
    createdAt: string;
  }>;
  history: Array<{
    id: string;
    previousStatus: TicketStatusValue | null;
    newStatus: TicketStatusValue;
    actorLabel: string;
    reason: string | null;
    createdAt: string;
  }>;
}

export function PublicTicketTracker({
  data,
  trackingCode,
  qrToken,
}: {
  data: PublicTicketData;
  trackingCode?: string;
  qrToken?: string;
}) {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [reopenItemId, setReopenItemId] = useState<string | null>(null);
  const [reopenOpen, setReopenOpen] = useState(false);
  const [reopenReason, setReopenReason] = useState("");
  const [reopenError, setReopenError] = useState<string | undefined>(undefined);
  const [reopening, setReopening] = useState(false);

  async function handleConfirmResolution() {
    setConfirming(true);
    const res = await confirmPublicTicketAction({
      ticketNumber: data.ticket.ticketNumber,
      trackingToken: trackingCode,
      qrToken,
    });
    setConfirming(false);

    if (!res.ok) {
      toast.error(res.error?.message ?? "Could not confirm resolution.");
      return;
    }

    toast.success("Ticket confirmed and closed.");
    router.refresh();
  }

  async function handleReopenSubmit() {
    if (reopenReason.trim().length < 5) {
      setReopenError("Please explain why the issue needs to be reopened (at least 5 characters).");
      return;
    }
    setReopenError(undefined);
    setReopening(true);
    const res = await reopenPublicTicketAction({
      ticketNumber: data.ticket.ticketNumber,
      trackingToken: trackingCode,
      qrToken,
      complaintItemId: reopenItemId ?? undefined,
      reason: reopenReason.trim(),
    });
    setReopening(false);

    if (!res.ok) {
      setReopenError(res.error?.message ?? "Unable to reopen issue.");
      return;
    }

    setReopenOpen(false);
    setReopenReason("");
    setReopenItemId(null);
    toast.success("Ticket reopened for IT review.");
    router.refresh();
  }

  const canConfirm = data.ticket.overallStatus === "resolved";
  const canReopenAny =
    data.ticket.overallStatus === "resolved" || data.ticket.overallStatus === "closed";

  return (
    <div className="space-y-6">
      <GlassPanel
        title={data.ticket.ticketNumber}
        description={`${data.ticket.departmentName}${data.ticket.deviceAssetId ? ` · ${data.ticket.deviceName} (${data.ticket.deviceAssetId})` : " · General Department Complaint"}`}
        action={
          <TicketStatusBadge
            status={statusDisplayMap[data.ticket.overallStatus]}
            escalated={data.ticket.isEscalated}
          />
        }
      >
        <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-[var(--text-secondary)]">
          {data.ticket.reporterName ? (
            <p>
              Reported by <strong className="text-[var(--text-primary)]">{data.ticket.reporterName}</strong>
            </p>
          ) : (
            <p>Scan updates reflect live progress on this asset.</p>
          )}
          <div className="flex flex-wrap gap-2">
            {canConfirm ? (
              <GlassButton
                variant="primary"
                loading={confirming}
                onClick={handleConfirmResolution}
              >
                <CheckCircle2 className="size-4" aria-hidden="true" />
                <span>Confirm Resolution</span>
              </GlassButton>
            ) : null}
            {canReopenAny ? (
              <GlassButton
                variant="secondary"
                onClick={() => {
                  setReopenItemId(null);
                  setReopenOpen(true);
                }}
              >
                <RotateCcw className="size-4" aria-hidden="true" />
                <span>Reopen Ticket</span>
              </GlassButton>
            ) : null}
          </div>
        </div>
      </GlassPanel>

      <GlassPanel title={`Complaint Items (${data.items.length})`}>
        <div className="space-y-3">
          {data.items.map((item) => {
            const itemNotes = data.publicNotes.filter((n) => n.complaintItemId === item.id);
            const itemCanReopen = item.status === "resolved" || item.status === "closed";
            return (
              <GlassSurface key={item.id} variant="solid" className="space-y-3 p-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                      Item #{item.itemNumber} · {item.category}
                    </p>
                    <p className="mt-1 text-sm font-medium text-[var(--text-primary)]">
                      {item.description}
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

                {item.technicianName ? (
                  <p className="text-xs text-[var(--text-secondary)]">
                    Assigned technician: <strong>{item.technicianName}</strong>
                  </p>
                ) : null}

                {item.resolutionSummary ? (
                  <div className="rounded-[var(--radius-sm)] border border-[var(--status-success-border)] bg-[var(--status-success-bg)] p-3 text-xs text-[var(--status-success-text)]">
                    <p className="font-semibold">Resolution Details</p>
                    <p className="mt-0.5">{item.resolutionSummary}</p>
                  </div>
                ) : null}

                {itemNotes.length > 0 ? (
                  <div className="space-y-1.5 border-t border-[var(--glass-border)] pt-2.5">
                    <p className="text-xs font-semibold text-[var(--text-muted)]">Updates</p>
                    {itemNotes.map((note) => (
                      <p key={note.id} className="text-xs text-[var(--text-secondary)]">
                        <strong>{note.authorName}:</strong> {note.body}
                      </p>
                    ))}
                  </div>
                ) : null}

                {itemCanReopen ? (
                  <div className="pt-1">
                    <GlassButton
                      size="sm"
                      variant="ghost"
                      onClick={() => {
                        setReopenItemId(item.id);
                        setReopenOpen(true);
                      }}
                    >
                      <RotateCcw className="size-3.5" aria-hidden="true" />
                      <span>Reopen Item #{item.itemNumber}</span>
                    </GlassButton>
                  </div>
                ) : null}
              </GlassSurface>
            );
          })}
        </div>
      </GlassPanel>

      <GlassPanel title="Status Timeline">
        {data.history.length === 0 ? (
          <p className="text-sm text-[var(--text-secondary)]">No status updates recorded yet.</p>
        ) : (
          <ol className="space-y-2.5 text-sm">
            {data.history.map((entry) => (
              <li
                key={entry.id}
                className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[var(--glass-border)] pb-2 last:border-b-0"
              >
                <div>
                  <span className="font-medium text-[var(--text-primary)]">
                    {statusDisplayMap[entry.newStatus]}
                  </span>
                  <span className="text-[var(--text-secondary)]">
                    {" "}
                    by {entry.actorLabel}
                    {entry.reason ? ` — ${entry.reason}` : ""}
                  </span>
                </div>
                <span className="text-xs text-[var(--text-muted)]">
                  {new Date(entry.createdAt).toLocaleString()}
                </span>
              </li>
            ))}
          </ol>
        )}
      </GlassPanel>

      <GlassDialog
        open={reopenOpen}
        onOpenChange={setReopenOpen}
        title="Reopen Complaint"
        description="Describe why the problem persists so IT can resume work."
        footer={
          <>
            <GlassButton variant="ghost" onClick={() => setReopenOpen(false)}>
              Cancel
            </GlassButton>
            <GlassButton variant="primary" loading={reopening} onClick={handleReopenSubmit}>
              Confirm Reopen
            </GlassButton>
          </>
        }
      >
        <GlassTextarea
          label="Reason for Reopening"
          required
          value={reopenReason}
          onChange={(e) => setReopenReason(e.target.value)}
          error={reopenError}
          placeholder="Example: Printer continues to jam after paper tray replacement"
        />
      </GlassDialog>
    </div>
  );
}

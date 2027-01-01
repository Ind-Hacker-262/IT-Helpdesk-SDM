"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, PlusCircle, SearchCheck } from "lucide-react";
import { GlassButton } from "@/components/glass/glass-button";
import { GlassPanel } from "@/components/glass/glass-panel";
import { GlassSurface } from "@/components/glass/glass-surface";
import { ComplaintSubmissionForm } from "@/components/portal/complaint-submission-form";
import {
  PublicTicketTracker,
  type PublicTicketData,
} from "@/components/portal/public-ticket-tracker";
import { TicketStatusBadge } from "@/components/ui/badge";
import { statusDisplayMap } from "@/lib/tickets/formatting";

export function ScanDevicePortal({
  departmentId,
  departmentName,
  deviceId,
  deviceLabel,
  qrToken,
  currentTicket,
}: {
  departmentId: string;
  departmentName: string;
  deviceId: string;
  deviceLabel: string;
  qrToken: string;
  currentTicket: PublicTicketData | null;
}) {
  const router = useRouter();
  const [, startTransition] = useTransition();
  const [viewMode, setViewMode] = useState<"options" | "status" | "form">(
    currentTicket ? "options" : "form",
  );

  function openStatusView() {
    startTransition(() => {
      router.refresh();
      setViewMode("status");
    });
  }

  if (viewMode === "status" && currentTicket) {
    return (
      <div className="space-y-4">
        <GlassButton variant="ghost" onClick={() => setViewMode("options")}>
          <ArrowLeft className="size-4" aria-hidden="true" />
          <span>Back to Options</span>
        </GlassButton>
        <PublicTicketTracker data={currentTicket} qrToken={qrToken} />
      </div>
    );
  }

  if (!currentTicket || viewMode === "form") {
    return (
      <ComplaintSubmissionForm
        departmentId={departmentId}
        departmentName={departmentName}
        deviceId={deviceId}
        deviceLabel={deviceLabel}
        qrToken={qrToken}
        onBack={currentTicket ? () => setViewMode("options") : undefined}
        onViewStatus={openStatusView}
      />
    );
  }

  return (
    <GlassPanel title={deviceLabel} description={`Department: ${departmentName}`}>
      <div className="space-y-5">
        <GlassSurface variant="solid" className="p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-[var(--text-muted)]">
                Current Active Complaint
              </p>
              <p className="mt-0.5 text-sm font-medium text-[var(--text-secondary)]">
                {currentTicket.items.length}{" "}
                {currentTicket.items.length === 1 ? "item logged" : "items logged"}
              </p>
            </div>
            <TicketStatusBadge
              status={statusDisplayMap[currentTicket.ticket.overallStatus]}
              escalated={currentTicket.ticket.isEscalated}
            />
          </div>
        </GlassSurface>

        <div className="grid gap-3 sm:grid-cols-2">
          <GlassButton
            variant="primary"
            onClick={openStatusView}
            className="min-h-12 w-full justify-between px-4 py-3 text-sm font-semibold"
          >
            <span className="inline-flex items-center gap-2">
              <SearchCheck className="size-4 shrink-0" aria-hidden="true" />
              <span>See Status of Current Ticket</span>
            </span>
            <ArrowRight className="size-4 shrink-0" aria-hidden="true" />
          </GlassButton>

          <GlassButton
            variant="secondary"
            onClick={() => setViewMode("form")}
            className="min-h-12 w-full justify-between px-4 py-3 text-sm font-semibold"
          >
            <span className="inline-flex items-center gap-2">
              <PlusCircle className="size-4 shrink-0" aria-hidden="true" />
              <span>Raise Another Complaint</span>
            </span>
            <ArrowRight className="size-4 shrink-0" aria-hidden="true" />
          </GlassButton>
        </div>
      </div>
    </GlassPanel>
  );
}

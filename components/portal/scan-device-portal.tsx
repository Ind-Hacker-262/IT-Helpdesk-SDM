"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, PlusCircle, SearchCheck } from "lucide-react";
import { GlassButton } from "@/components/glass/glass-button";
import { GlassPanel } from "@/components/glass/glass-panel";
import { GlassSurface } from "@/components/glass/glass-surface";
import { ComplaintSubmissionForm } from "@/components/portal/complaint-submission-form";
import { TicketStatusBadge } from "@/components/ui/badge";
import { buildDeviceTrackHref, statusDisplayMap } from "@/lib/tickets/formatting";
import type { ActiveDeviceTicketSummary } from "@/services/qr";

interface StoredDeviceTicket {
  ticketNumber: string;
  trackingCode: string;
}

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
  currentTicket: ActiveDeviceTicketSummary | null;
}) {
  const [savedTicket, setSavedTicket] = useState<StoredDeviceTicket | null>(null);
  const [showForm, setShowForm] = useState(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(`sdm_device_ticket:${deviceId}`);
      if (!raw) return;
      const parsed = JSON.parse(raw) as Partial<StoredDeviceTicket>;
      if (parsed.ticketNumber && parsed.trackingCode) {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setSavedTicket({
          ticketNumber: parsed.ticketNumber,
          trackingCode: parsed.trackingCode,
        });
      }
    } catch {
      // Ignore storage failures
    }
  }, [deviceId]);

  const activeTicketNumber =
    currentTicket?.ticketNumber ?? savedTicket?.ticketNumber ?? null;

  if (!activeTicketNumber || showForm) {
    return (
      <ComplaintSubmissionForm
        departmentId={departmentId}
        departmentName={departmentName}
        deviceId={deviceId}
        deviceLabel={deviceLabel}
        qrToken={qrToken}
        onBack={activeTicketNumber ? () => setShowForm(false) : undefined}
      />
    );
  }

  const matchingCode =
    savedTicket?.ticketNumber === activeTicketNumber
      ? savedTicket.trackingCode
      : null;
  const trackHref = buildDeviceTrackHref(activeTicketNumber, matchingCode);

  return (
    <GlassPanel
      title={deviceLabel}
      description={`Department: ${departmentName}`}
    >
      <div className="space-y-5">
        <GlassSurface variant="solid" className="p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-[var(--text-muted)]">
                Active Ticket Found
              </p>
              <p className="mt-0.5 text-base font-semibold text-[var(--text-primary)] tabular-nums">
                {activeTicketNumber}
              </p>
            </div>
            {currentTicket ? (
              <TicketStatusBadge
                status={statusDisplayMap[currentTicket.overallStatus]}
                escalated={currentTicket.isEscalated}
              />
            ) : null}
          </div>
        </GlassSurface>

        <div className="grid gap-3 sm:grid-cols-2">
          <Link
            href={trackHref}
            className="glass-btn-motion inline-flex min-h-12 items-center justify-between gap-3 rounded-[var(--radius-sm)] bg-[var(--accent-primary)] px-4 py-3 text-sm font-semibold text-[var(--accent-primary-text)] hover:bg-[var(--accent-primary-hover)]"
          >
            <span className="inline-flex items-center gap-2">
              <SearchCheck className="size-4 shrink-0" aria-hidden="true" />
              <span>See Status of Current Ticket</span>
            </span>
            <ArrowRight className="size-4 shrink-0" aria-hidden="true" />
          </Link>

          <GlassButton
            variant="secondary"
            onClick={() => setShowForm(true)}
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

"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { CheckCircle2, Copy, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { submitPublicTicketAction } from "@/app/actions/tickets";
import { GlassButton } from "@/components/glass/glass-button";
import { GlassInput, GlassSelect, GlassTextarea } from "@/components/glass/glass-input";
import { GlassPanel } from "@/components/glass/glass-panel";
import { GlassSurface } from "@/components/glass/glass-surface";
import { buildDeviceTrackHref, PROBLEM_CATEGORIES } from "@/lib/tickets/formatting";
import { submitComplaintSchema } from "@/validation/common";

interface ItemDraft {
  id: string;
  description: string;
  category: string;
  priority: "low" | "medium" | "high" | "critical";
}

export interface ComplaintSubmissionFormProps {
  departmentId: string;
  departmentName: string;
  deviceId: string | null;
  deviceLabel?: string;
  qrToken?: string;
  onBack?: () => void;
}

export function ComplaintSubmissionForm({
  departmentId,
  departmentName,
  deviceId,
  deviceLabel,
  qrToken,
  onBack,
}: ComplaintSubmissionFormProps) {
  const [reporterName, setReporterName] = useState("");
  const [reporterContact, setReporterContact] = useState("");
  const [items, setItems] = useState<ItemDraft[]>([
    { id: "item-1", description: "", category: "Hardware", priority: "medium" },
  ]);
  const [formError, setFormError] = useState<string | undefined>(undefined);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const [pending, setPending] = useState(false);
  const [receipt, setReceipt] = useState<{
    ticketNumber: string;
    trackingCode: string;
    itemCount: number;
  } | null>(null);

  function addItem() {
    if (items.length >= 20) return;
    setItems((prev) => [
      ...prev,
      {
        id: `item-${Date.now()}-${prev.length + 1}`,
        description: "",
        category: "Hardware",
        priority: "medium",
      },
    ]);
  }

  function removeItem(id: string) {
    if (items.length <= 1) return;
    setItems((prev) => prev.filter((item) => item.id !== id));
  }

  function updateItem(id: string, patch: Partial<ItemDraft>) {
    setItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, ...patch } : item)),
    );
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(undefined);
    setFieldErrors({});

    const parsed = submitComplaintSchema.safeParse({
      reporterName,
      reporterContact,
      departmentId,
      deviceId,
      qrToken,
      items: items.map((i) => ({
        description: i.description,
        category: i.category,
        priority: i.priority,
      })),
    });

    if (!parsed.success) {
      const flattened = parsed.error.flatten().fieldErrors as Record<string, string[]>;
      setFieldErrors(flattened);
      setFormError(parsed.error.issues[0]?.message ?? "Please review the highlighted fields.");
      return;
    }

    setPending(true);
    const res = await submitPublicTicketAction(parsed.data);
    setPending(false);

    if (!res.ok || !res.data) {
      setFieldErrors(res.error?.fieldErrors ?? {});
      setFormError(res.error?.message ?? "Could not submit your complaint.");
      return;
    }

    if (deviceId) {
      try {
        window.localStorage.setItem(
          `sdm_device_ticket:${deviceId}`,
          JSON.stringify({
            ticketNumber: res.data.ticketNumber,
            trackingCode: res.data.trackingCode,
          }),
        );
      } catch {
        // Ignore storage errors in restricted browser modes
      }
    }

    setReceipt({
      ticketNumber: res.data.ticketNumber,
      trackingCode: res.data.trackingCode,
      itemCount: res.data.itemCount,
    });
    toast.success(`Ticket ${res.data.ticketNumber} created.`);
  }

  if (receipt) {
    const trackHref = buildDeviceTrackHref(receipt.ticketNumber, receipt.trackingCode);
    return (
      <GlassPanel
        title="Complaint Submitted"
        description="Save your ticket reference and private tracking code to check progress or confirm resolution."
      >
        <div className="space-y-4">
          <div className="flex items-start gap-3 rounded-[var(--radius-sm)] border border-[var(--status-success-border)] bg-[var(--status-success-bg)] p-4">
            <CheckCircle2
              className="mt-0.5 size-5 shrink-0 text-[var(--status-success-text)]"
              aria-hidden="true"
            />
            <div className="min-w-0 space-y-1 text-sm text-[var(--status-success-text)]">
              <p className="font-semibold">
                Reference: <span className="tabular-nums">{receipt.ticketNumber}</span>
              </p>
              <p>
                Private Tracking Code:{" "}
                <strong className="font-mono tracking-wide">{receipt.trackingCode}</strong>
              </p>
              <p className="text-xs opacity-90">
                Recorded {receipt.itemCount} {receipt.itemCount === 1 ? "problem item" : "problem items"} under {departmentName}.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <GlassButton
              variant="secondary"
              onClick={() => {
                void navigator.clipboard.writeText(
                  `Ticket: ${receipt.ticketNumber}\nTracking Code: ${receipt.trackingCode}`,
                );
                toast.success("Reference and tracking code copied.");
              }}
            >
              <Copy className="size-4" aria-hidden="true" />
              <span>Copy Details</span>
            </GlassButton>
            <Link
              href={trackHref}
              className="inline-flex min-h-10 items-center justify-center rounded-[var(--radius-sm)] bg-[var(--accent-primary)] px-4 py-2 text-sm font-medium text-[var(--accent-primary-text)] hover:bg-[var(--accent-primary-hover)]"
            >
              Track Ticket Status
            </Link>
          </div>
        </div>
      </GlassPanel>
    );
  }

  return (
    <GlassPanel
      title={deviceId ? "Report Device Problem" : "General Department Complaint"}
      description={
        deviceId && deviceLabel
          ? `Submitting against ${deviceLabel} in ${departmentName}.`
          : `Submitting a general IT complaint for ${departmentName}.`
      }
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <GlassInput
            label="Your Name"
            name="reporterName"
            required
            placeholder="Dr. / Prof. / Staff Name"
            value={reporterName}
            error={fieldErrors.reporterName?.[0]}
            onChange={(e) => setReporterName(e.target.value)}
          />
          <GlassInput
            label="Phone Number"
            name="reporterContact"
            type="tel"
            autoComplete="tel"
            placeholder="Phone number"
            value={reporterContact}
            error={fieldErrors.reporterContact?.[0]}
            onChange={(e) => setReporterContact(e.target.value)}
          />
        </div>

        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-[var(--text-primary)]">
              Problem Items ({items.length})
            </h3>
            <GlassButton size="sm" variant="secondary" pill onClick={addItem}>
              <Plus className="size-4" aria-hidden="true" />
              <span>Add Another Problem</span>
            </GlassButton>
          </div>

          {items.map((item, index) => (
            <GlassSurface key={item.id} variant="solid" className="space-y-3 p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  Item #{index + 1}
                </span>
                {items.length > 1 ? (
                  <GlassButton
                    size="sm"
                    variant="ghost"
                    aria-label={`Remove item ${index + 1}`}
                    onClick={() => removeItem(item.id)}
                  >
                    <Trash2 className="size-4" aria-hidden="true" />
                    <span>Remove</span>
                  </GlassButton>
                ) : null}
              </div>

              <GlassTextarea
                label="Problem Description"
                required
                rows={3}
                placeholder="Describe what is not working"
                value={item.description}
                onChange={(e) => updateItem(item.id, { description: e.target.value })}
              />

              <div className="grid gap-3 sm:grid-cols-2">
                <GlassSelect
                  label="Category"
                  required
                  value={item.category}
                  onChange={(e) => updateItem(item.id, { category: e.target.value })}
                >
                  {PROBLEM_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </GlassSelect>
                <GlassSelect
                  label="Urgency"
                  required
                  value={item.priority}
                  onChange={(e) =>
                    updateItem(item.id, {
                      priority: e.target.value as ItemDraft["priority"],
                    })
                  }
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                  <option value="critical">Critical</option>
                </GlassSelect>
              </div>
            </GlassSurface>
          ))}
        </div>

        {formError ? (
          <p
            role="alert"
            className="rounded-[var(--radius-sm)] border border-[var(--status-danger-border)] bg-[var(--status-danger-bg)] px-3.5 py-2.5 text-xs font-medium text-[var(--status-danger-text)]"
          >
            {formError}
          </p>
        ) : null}

        <div className="flex flex-wrap items-center justify-end gap-3 pt-1">
          {onBack ? (
            <GlassButton
              variant="ghost"
              onClick={onBack}
              className="w-full sm:w-auto"
            >
              Back
            </GlassButton>
          ) : null}
          <GlassButton
            type="submit"
            variant="primary"
            loading={pending}
            className="w-full sm:w-auto"
          >
            Submit Complaint
          </GlassButton>
        </div>
      </form>
    </GlassPanel>
  );
}

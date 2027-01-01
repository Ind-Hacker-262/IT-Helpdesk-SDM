"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { GlassButton } from "@/components/glass/glass-button";
import { GlassInput } from "@/components/glass/glass-input";
import { sanitizeText } from "@/lib/security/sanitize";

/** Navigates staff to the token-verified ticket tracker after client format checks. */
export function TrackLookupForm({ initialTicketNumber = "" }: { initialTicketNumber?: string }) {
  const router = useRouter();
  const [ticketNumber, setTicketNumber] = useState(initialTicketNumber);
  const [trackingCode, setTrackingCode] = useState("");
  const [errors, setErrors] = useState<{ ticketNumber?: string; trackingCode?: string }>({});

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextErrors: { ticketNumber?: string; trackingCode?: string } = {};
    const trimmedTicket = sanitizeText(ticketNumber).toUpperCase();
    const trimmedCode = sanitizeText(trackingCode);

    if (!/^TKT-\d{4}-\d{6}$/.test(trimmedTicket)) {
      nextErrors.ticketNumber = "Enter a valid reference such as TKT-2026-000001.";
    }
    if (trimmedCode.length < 6) {
      nextErrors.trackingCode = "Enter the tracking code provided upon submission.";
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      return;
    }

    router.push(`/track/${encodeURIComponent(trimmedTicket)}?code=${encodeURIComponent(trimmedCode)}`);
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      <GlassInput
        label="Ticket Reference"
        name="ticketNumber"
        required
        placeholder="TKT-2026-000001"
        autoComplete="off"
        value={ticketNumber}
        onChange={(e) => setTicketNumber(e.target.value)}
        error={errors.ticketNumber}
        helperText="Format: TKT-YYYY-000001"
      />
      <GlassInput
        label="Tracking Code"
        name="trackingCode"
        type="password"
        required
        placeholder="Enter private tracking code"
        autoComplete="off"
        value={trackingCode}
        onChange={(e) => setTrackingCode(e.target.value)}
        error={errors.trackingCode}
      />
      <div className="pt-1">
        <GlassButton type="submit" variant="primary" className="w-full sm:w-auto">
          Track Ticket
        </GlassButton>
      </div>
    </form>
  );
}

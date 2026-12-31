import Link from "next/link";
import { headers } from "next/headers";
import { ArrowLeft } from "lucide-react";
import { BrandLogo } from "@/components/brand/brand-logo";
import { DeveloperFooter } from "@/components/brand/developer-footer";
import { GlassPanel } from "@/components/glass/glass-panel";
import { ThemeToggle } from "@/components/glass/theme-toggle";
import {
  PublicTicketTracker,
  type PublicTicketData,
} from "@/components/portal/public-ticket-tracker";
import { TrackLookupForm } from "@/components/portal/track-lookup-form";
import { assertRateLimit } from "@/lib/security/rate-limit";
import { getPublicTicketByTracking } from "@/services/tickets";

export const dynamic = "force-dynamic";

export default async function PublicTicketDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ ticketNumber: string }>;
  searchParams: Promise<{ code?: string }>;
}) {
  const { ticketNumber } = await params;
  const { code } = await searchParams;
  const decodedTicket = decodeURIComponent(ticketNumber).toUpperCase();

  let ticketData: PublicTicketData | null = null;
  let errorMessage: string | null = null;

  if (code) {
    try {
      const hdrs = await headers();
      const ip = hdrs.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
      assertRateLimit(`ticket:track:${ip}`, 30, 60_000);
      const result = await getPublicTicketByTracking({
        ticketNumber: decodedTicket,
        trackingToken: code,
      });
      ticketData = {
        ticket: {
          ...result.ticket,
          createdAt: result.ticket.createdAt.toISOString(),
        },
        items: result.items,
        publicNotes: result.publicNotes.map((n) => ({
          ...n,
          createdAt: n.createdAt.toISOString(),
        })),
        history: result.history.map((h) => ({
          ...h,
          createdAt: h.createdAt.toISOString(),
        })),
      };
    } catch (err) {
      errorMessage =
        err instanceof Error
          ? err.message
          : "Unable to verify ticket tracking reference.";
    }
  }

  return (
    <div className="flex min-h-dvh w-full flex-col overflow-x-clip">
      <header className="border-b border-[var(--glass-border)] bg-[var(--glass-bg)] backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-4xl items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <Link href="/">
              <BrandLogo variant="compact" />
            </Link>
            <Link
              href="/"
              className="hidden items-center gap-1.5 text-sm font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] sm:inline-flex"
            >
              <ArrowLeft className="size-4" aria-hidden="true" />
              <span>Home</span>
            </Link>
          </div>
          <ThemeToggle />
        </div>
      </header>

      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8 sm:px-6">
        {ticketData && code ? (
          <PublicTicketTracker data={ticketData} trackingCode={code} />
        ) : (
          <GlassPanel
            title={`Track ${decodedTicket}`}
            description="Enter your private tracking code to inspect ticket status."
          >
            {errorMessage ? (
              <p
                role="alert"
                className="mb-4 rounded-[var(--radius-sm)] border border-[var(--status-danger-border)] bg-[var(--status-danger-bg)] px-3.5 py-2.5 text-xs font-medium text-[var(--status-danger-text)]"
              >
                {errorMessage}
              </p>
            ) : null}
            <TrackLookupForm initialTicketNumber={decodedTicket} />
          </GlassPanel>
        )}
      </main>
      <DeveloperFooter />
    </div>
  );
}

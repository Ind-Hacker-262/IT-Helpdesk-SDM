import Link from "next/link";
import { ArrowRight, QrCode, Search, ShieldCheck } from "lucide-react";
import { GlassPanel } from "@/components/glass/glass-panel";
import { GlassSurface } from "@/components/glass/glass-surface";
import { ThemeToggle } from "@/components/glass/theme-toggle";
import { TrackLookupForm } from "@/components/portal/track-lookup-form";

export default function HomePage() {
  return (
    <div className="min-h-dvh w-full overflow-x-clip">
      <header className="border-b border-[var(--glass-border)] bg-[var(--glass-bg)] backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-[var(--radius-sm)] bg-[var(--accent-primary)] text-[var(--accent-primary-text)]">
              <QrCode className="size-4" aria-hidden="true" />
            </span>
            <span className="truncate text-sm font-semibold tracking-tight text-[var(--text-primary)]">
              IT Helpdesk
            </span>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <ThemeToggle />
            <Link
              href="/dashboard"
              className="glass-surface inline-flex min-h-10 items-center gap-1.5 rounded-full px-4 text-sm font-medium text-[var(--text-primary)] transition-all hover:brightness-105"
            >
              <span>Operations Console</span>
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-12">
        <div className="max-w-2xl">
          <h1 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)] sm:text-3xl">
            IT Support &amp; Asset Ticketing
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)] sm:text-base">
            Scan a registered equipment QR label to report one or more issues, or track an existing ticket using your reference and tracking code.
          </p>
        </div>

        <div className="mt-8 grid gap-6 md:grid-cols-12">
          <div className="md:col-span-7">
            <GlassPanel
              title="Track an Existing Ticket"
              description="Enter the ticket reference and the private tracking code issued when your complaint was submitted."
            >
              <TrackLookupForm />
            </GlassPanel>
          </div>

          <div className="space-y-4 md:col-span-5">
            <GlassSurface className="p-5">
              <div className="flex items-start gap-3">
                <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-[var(--radius-sm)] bg-[var(--accent-primary-soft)] text-[var(--accent-primary)]">
                  <QrCode className="size-4" aria-hidden="true" />
                </span>
                <div>
                  <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                    Reporting an Equipment Issue
                  </h2>
                  <p className="mt-1 text-sm text-[var(--text-secondary)]">
                    Use your phone camera to scan the QR sticker on the workstation, printer, or network device. No staff account is required to submit a complaint.
                  </p>
                </div>
              </div>
            </GlassSurface>

            <GlassSurface className="p-5">
              <div className="flex items-start gap-3">
                <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-[var(--radius-sm)] bg-[var(--status-neutral-bg)] text-[var(--status-neutral-text)]">
                  <ShieldCheck className="size-4" aria-hidden="true" />
                </span>
                <div>
                  <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                    IT Staff &amp; Administrators
                  </h2>
                  <p className="mt-1 text-sm text-[var(--text-secondary)]">
                    Review incoming complaints, assign technicians, manage devices and QR labels, and monitor SLA compliance.
                  </p>
                  <div className="mt-3 flex flex-wrap items-center gap-4">
                    <Link
                      href="/login"
                      className="inline-flex min-h-10 items-center gap-1.5 text-sm font-medium text-[var(--accent-primary)] hover:underline"
                    >
                      <span>Operator Sign In</span>
                    </Link>
                    <Link
                      href="/dashboard"
                      className="inline-flex min-h-10 items-center gap-1.5 text-sm font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:underline"
                    >
                      <Search className="size-4" aria-hidden="true" />
                      <span>Open Dashboard Preview</span>
                    </Link>
                  </div>
                </div>
              </div>
            </GlassSurface>
          </div>
        </div>
      </main>
    </div>
  );
}

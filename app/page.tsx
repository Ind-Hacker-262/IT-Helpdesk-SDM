import Link from "next/link";
import { ArrowRight, QrCode, Search, ShieldCheck } from "lucide-react";
import { BrandLogo } from "@/components/brand/brand-logo";
import { DeveloperFooter } from "@/components/brand/developer-footer";
import { GlassPanel } from "@/components/glass/glass-panel";
import { GlassSurface } from "@/components/glass/glass-surface";
import { ThemeToggle } from "@/components/glass/theme-toggle";
import { TrackLookupForm } from "@/components/portal/track-lookup-form";

export default function HomePage() {
  return (
    <div className="flex min-h-dvh w-full flex-col overflow-x-clip">
      <header className="border-b border-[var(--glass-border)] bg-[var(--glass-bg)] backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-3 px-4 sm:px-6">
          <Link href="/" className="flex min-w-0 items-center gap-2.5">
            <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-[var(--radius-sm)] bg-[var(--accent-primary)] text-[var(--accent-primary-text)]">
              <QrCode className="size-4" aria-hidden="true" />
            </span>
            <span className="truncate text-sm font-semibold tracking-tight text-[var(--text-primary)]">
              SDM IT Helpdesk
            </span>
          </Link>
          <div className="flex shrink-0 items-center gap-2">
            <ThemeToggle />
            <Link
              href="/dashboard"
              className="glass-btn-motion glass-surface inline-flex min-h-10 items-center gap-1.5 rounded-full px-3 text-xs font-medium text-[var(--text-primary)] sm:px-4 sm:text-sm"
            >
              <span className="sm:hidden">Console</span>
              <span className="hidden sm:inline">Operations Console</span>
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6 sm:px-6 sm:py-10">
        <div className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
          <div className="order-2 max-w-xl md:order-1">
            <h1 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)] sm:text-3xl">
              IT Support &amp; Asset Ticketing
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)] sm:text-base">
              Scan a registered equipment QR label to report one or more issues, or track an existing ticket using your reference and tracking code.
            </p>
          </div>
          <BrandLogo className="order-1 md:order-2 md:max-w-xs lg:max-w-sm" />
        </div>

        <div className="mt-7 grid gap-5 sm:mt-8 sm:gap-6 md:grid-cols-12">
          <div className="md:col-span-7">
            <GlassPanel
              title="Track an Existing Ticket"
              description="Enter the ticket reference and the private tracking code issued when your complaint was submitted."
            >
              <TrackLookupForm />
            </GlassPanel>
          </div>

          <div className="space-y-4 md:col-span-5">
            <GlassSurface className="glass-interactive p-5">
              <div className="flex items-start gap-3">
                <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-[var(--radius-sm)] bg-[var(--accent-primary-soft)] text-[var(--accent-primary)]">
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

            <GlassSurface className="glass-interactive p-5">
              <div className="flex items-start gap-3">
                <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-[var(--radius-sm)] bg-[var(--status-neutral-bg)] text-[var(--status-neutral-text)]">
                  <ShieldCheck className="size-4" aria-hidden="true" />
                </span>
                <div className="min-w-0 flex-1">
                  <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                    IT Staff &amp; Administrators
                  </h2>
                  <p className="mt-1 text-sm text-[var(--text-secondary)]">
                    Review incoming complaints, assign technicians, manage devices and QR labels, and monitor SLA compliance.
                  </p>
                  <div className="mt-3.5 flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center">
                    <Link
                      href="/login"
                      className="glass-btn-motion inline-flex min-h-11 items-center justify-center rounded-full bg-[var(--accent-primary)] px-4 text-sm font-medium text-[var(--accent-primary-text)] shadow-sm hover:bg-[var(--accent-primary-hover)]"
                    >
                      Operator Sign In
                    </Link>
                    <Link
                      href="/dashboard"
                      className="glass-btn-motion glass-surface inline-flex min-h-11 items-center justify-center gap-1.5 rounded-full px-4 text-sm font-medium text-[var(--text-primary)]"
                    >
                      <Search className="size-4" aria-hidden="true" />
                      <span>Dashboard Preview</span>
                    </Link>
                  </div>
                </div>
              </div>
            </GlassSurface>
          </div>
        </div>
      </main>
      <DeveloperFooter />
    </div>
  );
}

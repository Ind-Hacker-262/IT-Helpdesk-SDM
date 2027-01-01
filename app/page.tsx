import Link from "next/link";
import { ArrowRight, QrCode, ShieldCheck } from "lucide-react";
import { BrandLogo } from "@/components/brand/brand-logo";
import { GlassPanel } from "@/components/glass/glass-panel";
import { GlassSurface } from "@/components/glass/glass-surface";
import { ThemeToggle } from "@/components/glass/theme-toggle";
import {
  DeviceCylinder,
  DeviceMorphShowcase,
  DiagonalDeviceField,
  FinalCta,
  GiantWordmarkFooter,
  HowItWorksSteps,
  PremotioHero,
  SmoothScroll,
  TravellingHeadline,
} from "@/components/portal/premotio-scroll-landing";
import { TrackLookupForm } from "@/components/portal/track-lookup-form";

/**
 * Landing page: Premotio-style pinned scroll choreography (staircase hero,
 * morphing device-card formations, diagonal card field, travelling headline,
 * numbered steps) in the existing Liquid Glass system, with the functional
 * ticket-tracking / QR / operator entry points kept intact below.
 */
export default function HomePage() {
  return (
    <div className="flex min-h-dvh w-full flex-col overflow-x-clip">
      <SmoothScroll />
      <div className="fixed inset-x-0 top-3 z-40 px-3 sm:top-4 sm:px-4">
        <header className="glass-surface-elevated flex h-14 w-full items-center justify-between gap-2 rounded-full px-4 sm:h-[4.5rem] sm:px-6">
          <Link href="/" className="flex min-w-0 items-center gap-2">
            <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-[var(--accent-primary)] text-[var(--accent-primary-text)] shadow-xs">
              <QrCode className="size-4" aria-hidden="true" />
            </span>
            <span className="truncate text-xs font-semibold tracking-tight text-[var(--text-primary)] sm:text-sm">
              SDM IT Helpdesk
            </span>
          </Link>
          <nav aria-label="Landing" className="hidden items-center gap-6 text-sm font-medium text-[var(--text-secondary)] md:flex">
            <a href="#devices" className="hover:text-[var(--text-primary)]">Devices</a>
            <a href="#how" className="hover:text-[var(--text-primary)]">How it works</a>
            <a href="#track" className="hover:text-[var(--text-primary)]">Track ticket</a>
          </nav>
          <div className="flex shrink-0 items-center gap-2">
            <ThemeToggle />
            <Link
              href="/dashboard"
              className="glass-btn-motion inline-flex min-h-11 items-center gap-1.5 rounded-full bg-[var(--text-primary)] px-3.5 text-xs font-semibold text-[var(--bg-canvas-elevated)] shadow-sm sm:px-4 sm:text-sm"
            >
              <span className="sm:hidden">Console</span>
              <span className="hidden sm:inline">Operations Console</span>
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </div>
        </header>
      </div>

      <main className="w-full flex-1">
        <PremotioHero />

        <div id="devices" className="scroll-mt-20">
          <DeviceMorphShowcase />
        </div>

        <DeviceCylinder />

        <DiagonalDeviceField />
        <TravellingHeadline />

        <div id="how" className="scroll-mt-20">
          <HowItWorksSteps />
        </div>

        {/* Functional entry points — unchanged behaviour, glass styling */}
        <section id="track" className="premotio-stage w-full scroll-mt-24 px-5 py-20 sm:px-10 sm:py-28"><div className="mx-auto w-full max-w-6xl">
          <div className="mb-8 flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
            <div>
              <h2 className="text-4xl font-medium tracking-tight text-[var(--text-primary)] sm:text-6xl">
                Track. Report. Sign in.
              </h2>
              <p className="mt-3 max-w-xl text-base leading-relaxed text-[var(--text-secondary)]">
                Already raised a complaint? Track it here. New issue? Scan the
                QR sticker on the device — no staff account required.
              </p>
            </div>
            <BrandLogo className="md:max-w-xs" />
          </div>

          <div className="grid gap-5 sm:gap-6 md:grid-cols-12">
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
                    <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                      Reporting an Equipment Issue
                    </h3>
                    <p className="mt-1 text-sm text-[var(--text-secondary)]">
                      Use your phone camera to scan the QR sticker on the
                      workstation, printer, scanner, camera or network device.
                      No staff account is required to submit a complaint.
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
                    <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                      IT Staff &amp; Administrators
                    </h3>
                    <p className="mt-1 text-sm text-[var(--text-secondary)]">
                      Review incoming complaints, assign technicians, manage
                      devices and QR labels, and monitor SLA compliance.
                    </p>
                    <div className="mt-3.5">
                      <Link
                        href="/login"
                        className="glass-btn-motion inline-flex min-h-11 w-full items-center justify-center rounded-full bg-[var(--accent-primary)] px-5 text-sm font-medium text-[var(--accent-primary-text)] shadow-sm hover:bg-[var(--accent-primary-hover)] sm:w-auto"
                      >
                        Operator Sign In
                      </Link>
                    </div>
                  </div>
                </div>
              </GlassSurface>
            </div>
          </div>
        </div></section>

        <FinalCta />
      </main>

      <GiantWordmarkFooter />
    </div>
  );
}

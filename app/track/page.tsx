import Link from "next/link";
import { ArrowLeft, QrCode } from "lucide-react";
import { DeveloperFooter } from "@/components/brand/developer-footer";
import { GlassPanel } from "@/components/glass/glass-panel";
import { ThemeToggle } from "@/components/glass/theme-toggle";

export default function TrackIndexPage() {
  return (
    <div className="flex min-h-dvh w-full flex-col overflow-x-clip">
      <header className="border-b border-[var(--glass-border)] bg-[var(--glass-bg)] backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-4xl items-center justify-between gap-3 px-4 sm:px-6">
          <Link
            href="/"
            className="glass-surface inline-flex min-h-10 items-center gap-2 rounded-full px-4 text-sm font-medium text-[var(--text-primary)]"
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            <span>SDM IT Helpdesk</span>
          </Link>
          <ThemeToggle />
        </div>
      </header>
      <main className="mx-auto w-full max-w-lg flex-1 px-4 py-10 sm:px-6">
        <GlassPanel
          title="Scan Device QR to Track"
          description="Point your phone camera at the QR label on the IT device to view the current ticket status or submit a new complaint."
        >
          <div className="space-y-4">
            <div className="flex items-start gap-3 rounded-[var(--radius-sm)] border border-[var(--glass-border)] bg-[var(--glass-bg-subtle)] p-4 text-sm text-[var(--text-secondary)]">
              <QrCode
                className="mt-0.5 size-5 shrink-0 text-[var(--accent-primary)]"
                aria-hidden="true"
              />
              <p>
                No ticket reference or tracking code is needed — scanning the
                asset QR sticker opens both status updates and new complaint
                submission directly.
              </p>
            </div>
            <div className="flex flex-wrap gap-2.5">
              <Link
                href="/"
                className="glass-btn-motion inline-flex min-h-10 items-center justify-center rounded-[var(--radius-sm)] bg-[var(--accent-primary)] px-4 text-sm font-medium text-[var(--accent-primary-text)]"
              >
                Back to Home
              </Link>
              <Link
                href="/login"
                className="glass-btn-motion glass-surface inline-flex min-h-10 items-center justify-center rounded-[var(--radius-sm)] px-4 text-sm font-medium text-[var(--text-primary)]"
              >
                Operator Sign In
              </Link>
            </div>
          </div>
        </GlassPanel>
      </main>
      <DeveloperFooter />
    </div>
  );
}

import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { DeveloperFooter } from "@/components/brand/developer-footer";
import { GlassPanel } from "@/components/glass/glass-panel";
import { ThemeToggle } from "@/components/glass/theme-toggle";
import { TrackLookupForm } from "@/components/portal/track-lookup-form";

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
          title="Track Ticket"
          description="Enter your ticket reference and private tracking code."
        >
          <TrackLookupForm />
        </GlassPanel>
      </main>
      <DeveloperFooter />
    </div>
  );
}

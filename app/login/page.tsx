import Link from "next/link";
import { ArrowLeft, Shield } from "lucide-react";
import { BrandLogo } from "@/components/brand/brand-logo";
import { DeveloperFooter } from "@/components/brand/developer-footer";
import { GlassPanel } from "@/components/glass/glass-panel";
import { ThemeToggle } from "@/components/glass/theme-toggle";
import { LoginForm } from "@/components/auth/login-form";

export default function LoginPage() {
  return (
    <div className="flex min-h-dvh w-full flex-col overflow-x-clip">
      <header className="border-b border-[var(--glass-border)] bg-[var(--glass-bg)] backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-4 px-4 sm:px-6">
          <Link
            href="/"
            className="glass-surface inline-flex min-h-10 items-center gap-2 rounded-full px-4 text-sm font-medium text-[var(--text-primary)] transition-all hover:brightness-105"
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            <span>Staff Portal</span>
          </Link>
          <ThemeToggle />
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-4 py-10 sm:py-14">
        <div className="mb-5 flex justify-center">
          <BrandLogo variant="banner" className="max-w-xs" />
        </div>
        <GlassPanel
          title="Operator Sign In"
          description="Sign in with your IT Helpdesk administrator or technician account."
        >
          <div className="mb-4 flex items-center gap-2.5 rounded-[var(--radius-sm)] border border-[var(--glass-border)] bg-[var(--glass-bg-subtle)] px-3 py-2 text-xs text-[var(--text-secondary)]">
            <Shield className="size-4 shrink-0 text-[var(--accent-primary)]" aria-hidden="true" />
            <span>
              Staff reporting or tracking a ticket via QR code do not need an account.
            </span>
          </div>
          <LoginForm />
        </GlassPanel>
      </main>
      <DeveloperFooter />
    </div>
  );
}

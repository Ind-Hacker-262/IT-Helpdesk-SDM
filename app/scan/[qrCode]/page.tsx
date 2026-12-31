import Link from "next/link";
import { AlertTriangle, ArrowLeft, QrCode } from "lucide-react";
import { BrandLogo } from "@/components/brand/brand-logo";
import { DeveloperFooter } from "@/components/brand/developer-footer";
import { GlassPanel } from "@/components/glass/glass-panel";
import { ThemeToggle } from "@/components/glass/theme-toggle";
import { ComplaintSubmissionForm } from "@/components/portal/complaint-submission-form";
import { resolveQrScan } from "@/services/qr";

export const dynamic = "force-dynamic";

export default async function ScanQrPage({
  params,
}: {
  params: Promise<{ qrCode: string }>;
}) {
  const { qrCode } = await params;
  const { outcome, generalSupportRoute } = await resolveQrScan(qrCode);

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

      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
        {outcome.kind === "active_device" ? (
          <ComplaintSubmissionForm
            departmentId={outcome.departmentId}
            departmentName={outcome.departmentName}
            deviceId={outcome.deviceId}
            deviceLabel={`${outcome.deviceName} (${outcome.assetId})`}
            qrToken={qrCode}
          />
        ) : outcome.kind === "inactive_device_department_fallback" ? (
          <div className="space-y-5">
            <div
              role="status"
              className="flex items-start gap-3 rounded-[var(--radius-md)] border border-[var(--status-warning-border)] bg-[var(--status-warning-bg)] p-4 text-sm text-[var(--status-warning-text)]"
            >
              <AlertTriangle className="mt-0.5 size-5 shrink-0" aria-hidden="true" />
              <div className="space-y-1">
                <p className="font-semibold">
                  Scanned device {outcome.assetId} ({outcome.deviceName}) is {outcome.deviceStatus}.
                </p>
                <p>
                  Complaints cannot be logged against an inactive or retired asset. Because{" "}
                  <strong>{outcome.departmentName}</strong> is active, you may submit a general department complaint below.
                </p>
              </div>
            </div>

            <ComplaintSubmissionForm
              departmentId={outcome.departmentId}
              departmentName={outcome.departmentName}
              deviceId={null}
              qrToken={qrCode}
            />
          </div>
        ) : outcome.kind === "inactive_unavailable" ? (
          <GlassPanel title="Device & Department Unavailable">
            <div className="space-y-3 text-sm text-[var(--text-secondary)]">
              <p>{outcome.reason}</p>
              {generalSupportRoute ? (
                <Link
                  href={generalSupportRoute}
                  className="inline-flex min-h-10 items-center font-medium text-[var(--accent-primary)] hover:underline"
                >
                  Go to General Support Route
                </Link>
              ) : null}
            </div>
          </GlassPanel>
        ) : (
          <GlassPanel title="Invalid or Revoked QR Code">
            <div className="space-y-4 text-sm text-[var(--text-secondary)]">
              <div className="flex items-start gap-3 rounded-[var(--radius-sm)] border border-[var(--status-danger-border)] bg-[var(--status-danger-bg)] p-3.5 text-[var(--status-danger-text)]">
                <QrCode className="mt-0.5 size-5 shrink-0" aria-hidden="true" />
                <p>
                  This QR label is either unrecognized or has been revoked by IT Administration. Please contact the IT Helpdesk directly for an updated asset label.
                </p>
              </div>
              {generalSupportRoute ? (
                <Link
                  href={generalSupportRoute}
                  className="inline-flex min-h-10 items-center font-medium text-[var(--accent-primary)] hover:underline"
                >
                  Continue to General Support
                </Link>
              ) : null}
            </div>
          </GlassPanel>
        )}
      </main>
      <DeveloperFooter />
    </div>
  );
}

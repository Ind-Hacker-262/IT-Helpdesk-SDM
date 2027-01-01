import Link from "next/link";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { ArrowLeft, ExternalLink } from "lucide-react";
import { DeviceDetailActions } from "@/components/devices/device-detail-actions";
import { GlassPanel } from "@/components/glass/glass-panel";
import { QrStickerPreview } from "@/components/qr/qr-sticker-preview";
import { Badge, TicketStatusBadge } from "@/components/ui/badge";
import { getCurrentActor } from "@/lib/auth/session";
import { statusDisplayMap } from "@/lib/tickets/formatting";
import { hasPermission } from "@/permissions";
import { getDeviceDetail } from "@/services/devices";
import { buildScanUrl, renderQrDataUrl } from "@/services/qr";

export const dynamic = "force-dynamic";

export default async function DeviceDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const hdrs = await headers();
  const host = hdrs.get("x-forwarded-host") ?? hdrs.get("host");
  const proto = hdrs.get("x-forwarded-proto") ?? "http";
  const baseUrl = host ? `${proto}://${host}` : undefined;

  const [actor, detail] = await Promise.all([
    getCurrentActor(),
    getDeviceDetail(id),
  ]);
  if (!detail) {
    notFound();
  }

  const { device, qrHistory, ticketHistory } = detail;
  const activeQr = qrHistory.find((q) => q.isActive) ?? null;
  const activeQrScanUrl = activeQr ? buildScanUrl(activeQr.qrToken, baseUrl) : null;
  const activeQrDataUrl = activeQrScanUrl ? await renderQrDataUrl(activeQrScanUrl) : null;
  const canManage = actor ? hasPermission(actor.role, "devices:manage") : false;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link
            href="/devices"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--accent-primary)] hover:underline"
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            <span>Back to Devices</span>
          </Link>
          <div className="mt-2 flex flex-wrap items-center gap-2.5">
            <h1 className="text-xl font-semibold tracking-tight text-[var(--text-primary)] sm:text-2xl">
              {device.name} <span className="font-mono text-base text-[var(--text-muted)]">({device.assetId})</span>
            </h1>
            <Badge tone={device.status === "active" ? "success" : "warning"}>{device.status}</Badge>
          </div>
        </div>
        <DeviceDetailActions
          deviceId={device.id}
          currentStatus={device.status}
          activeQrId={activeQr?.id ?? null}
          canManage={canManage}
        />
      </div>

      <GlassPanel title="Asset Metadata">
        <dl className="grid gap-4 text-sm sm:grid-cols-3">
          <div>
            <dt className="text-xs font-medium text-[var(--text-muted)]">Category</dt>
            <dd className="mt-0.5 font-medium">{device.categoryName}</dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-[var(--text-muted)]">Department</dt>
            <dd className="mt-0.5 font-medium">{device.departmentName}</dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-[var(--text-muted)]">Location</dt>
            <dd className="mt-0.5">
              {[device.building, device.floor, device.room, device.locationNote]
                .filter(Boolean)
                .join(" · ") || "Not specified"}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-[var(--text-muted)]">Manufacturer / Model</dt>
            <dd className="mt-0.5">
              {[device.manufacturer, device.model].filter(Boolean).join(" ") || "Not specified"}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-[var(--text-muted)]">Serial Number</dt>
            <dd className="mt-0.5 font-mono">{device.serialNumber ?? "Not specified"}</dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-[var(--text-muted)]">IP Address</dt>
            <dd className="mt-0.5 font-mono">{device.ipAddress ?? "Not specified"}</dd>
          </div>
        </dl>
      </GlassPanel>

      <GlassPanel title="Active QR Code">
        {activeQr && activeQrDataUrl && activeQrScanUrl ? (
          <div className="flex flex-col items-start gap-5 sm:flex-row sm:items-center">
            <div className="w-48 shrink-0">
              <QrStickerPreview
                qr={{
                  id: activeQr.id,
                  assetId: device.assetId,
                  deviceName: device.name,
                  departmentName: device.departmentName,
                  publicCode: activeQr.publicCode,
                  scanUrl: activeQrScanUrl,
                  dataUrl: activeQrDataUrl,
                }}
              />
            </div>
            <div className="min-w-0 space-y-2.5 text-sm">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-base font-semibold text-[var(--text-primary)]">
                  {activeQr.publicCode}
                </span>
                <Badge tone="success">Active</Badge>
              </div>
              <p className="text-xs text-[var(--text-secondary)]">
                Scan this QR code or click it to enlarge and verify the public complaint form.
              </p>
              <a
                href={activeQrScanUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--accent-primary)] hover:underline"
              >
                <ExternalLink className="size-3.5" aria-hidden="true" />
                <span>Open QR Scan Page</span>
              </a>
            </div>
          </div>
        ) : (
          <p className="text-sm text-[var(--text-secondary)]">
            No active QR code yet. Use Generate QR above to issue one for this device.
          </p>
        )}
      </GlassPanel>

      <GlassPanel title={`QR Identifier History (${qrHistory.length})`}>
        {qrHistory.length === 0 ? (
          <p className="text-sm text-[var(--text-secondary)]">No QR codes generated yet.</p>
        ) : (
          <ul className="space-y-2.5 text-sm">
            {qrHistory.map((qr) => (
              <li
                key={qr.id}
                className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--glass-border)] pb-2 last:border-b-0"
              >
                <div>
                  <span className="font-mono font-semibold">{qr.publicCode}</span>
                  {qr.revokeReason ? (
                    <span className="ml-2 text-xs text-[var(--text-muted)]">
                      — {qr.revokeReason}
                    </span>
                  ) : null}
                </div>
                <Badge tone={qr.isActive ? "success" : "neutral"}>
                  {qr.isActive ? "Active" : "Revoked"}
                </Badge>
              </li>
            ))}
          </ul>
        )}
      </GlassPanel>

      <GlassPanel title={`Ticket History (${ticketHistory.length})`}>
        {ticketHistory.length === 0 ? (
          <p className="text-sm text-[var(--text-secondary)]">No complaints logged against this asset.</p>
        ) : (
          <ul className="space-y-2.5 text-sm">
            {ticketHistory.map((t) => (
              <li
                key={t.id}
                className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--glass-border)] pb-2 last:border-b-0"
              >
                <div>
                  <Link
                    href={`/tickets/${t.id}`}
                    className="font-semibold text-[var(--accent-primary)] hover:underline"
                  >
                    {t.ticketNumber}
                  </Link>
                  <span className="ml-2 text-xs text-[var(--text-secondary)]">
                    by {t.reporterName}
                  </span>
                </div>
                <TicketStatusBadge
                  status={statusDisplayMap[t.overallStatus]}
                  escalated={t.isEscalated}
                />
              </li>
            ))}
          </ul>
        )}
      </GlassPanel>
    </div>
  );
}

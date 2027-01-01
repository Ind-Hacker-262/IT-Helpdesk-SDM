"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Download, QrCode, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import {
  generateQrAction,
  updateDeviceStatusAction,
} from "@/app/actions/devices";
import { GlassButton } from "@/components/glass/glass-button";

export function DeviceDetailActions({
  deviceId,
  currentStatus,
  activeQrId,
  canManage,
}: {
  deviceId: string;
  currentStatus: "active" | "inactive" | "retired";
  activeQrId: string | null;
  canManage: boolean;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function handleGenerateQr() {
    setBusy(true);
    const res = await generateQrAction(
      deviceId,
      activeQrId ? "Regenerated from device page" : undefined,
    );
    setBusy(false);
    if (!res.ok || !res.data) {
      toast.error(res.error?.message ?? "Could not generate QR.");
      return;
    }
    toast.success(`Active QR ${res.data.publicCode} generated.`);
    router.refresh();
  }

  async function handleStatus(status: "active" | "inactive" | "retired") {
    setBusy(true);
    const res = await updateDeviceStatusAction(deviceId, status);
    setBusy(false);
    if (!res.ok) {
      toast.error(res.error?.message ?? "Could not update status.");
      return;
    }
    toast.success(`Device marked ${status}.`);
    router.refresh();
  }

  if (!canManage && !activeQrId) return null;

  return (
    <div className="flex flex-wrap items-center gap-2">
      {activeQrId ? (
        <a
          href={`/api/qr/${activeQrId}/svg`}
          className="glass-btn-motion glass-surface inline-flex min-h-10 items-center gap-1.5 rounded-[var(--radius-sm)] px-3.5 text-sm font-medium text-[var(--text-primary)]"
        >
          <Download className="size-4" aria-hidden="true" />
          <span>Download QR SVG</span>
        </a>
      ) : null}

      {canManage ? (
        <>
          <GlassButton variant="primary" loading={busy} onClick={handleGenerateQr}>
            {activeQrId ? (
              <RefreshCw className="size-4" aria-hidden="true" />
            ) : (
              <QrCode className="size-4" aria-hidden="true" />
            )}
            <span>{activeQrId ? "Regenerate QR" : "Generate QR"}</span>
          </GlassButton>

          {currentStatus !== "active" ? (
            <GlassButton
              variant="secondary"
              loading={busy}
              onClick={() => handleStatus("active")}
            >
              Activate
            </GlassButton>
          ) : (
            <GlassButton
              variant="ghost"
              loading={busy}
              onClick={() => handleStatus("inactive")}
            >
              Deactivate
            </GlassButton>
          )}
        </>
      ) : null}
    </div>
  );
}

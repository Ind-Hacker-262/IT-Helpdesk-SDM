"use client";

import { useState } from "react";
import { Download, ExternalLink, Maximize2 } from "lucide-react";
import { GlassButton } from "@/components/glass/glass-button";
import { GlassDialog } from "@/components/glass/glass-dialog";

export interface QrStickerData {
  id: string;
  assetId: string;
  deviceName: string;
  departmentName: string;
  publicCode: string;
  scanUrl: string;
  dataUrl: string;
}

export function QrStickerPreview({
  qr,
  size = "md",
}: {
  qr: QrStickerData;
  size?: "sm" | "md";
}) {
  const [open, setOpen] = useState(false);
  const imgSizeClass = size === "sm" ? "size-36" : "size-40";

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={`View full QR code for ${qr.assetId} (${qr.publicCode})`}
        className="group relative flex w-full flex-col items-center justify-center rounded-[var(--radius-sm)] border border-[var(--glass-border)] bg-white p-3 transition hover:border-[var(--accent-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)]"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={qr.dataUrl}
          alt={`QR code for ${qr.assetId}`}
          width={160}
          height={160}
          className={imgSizeClass}
        />
        <span className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 group-hover:text-[var(--accent-primary)] print:hidden">
          <Maximize2 className="size-3" aria-hidden="true" />
          <span>Click to enlarge</span>
        </span>
      </button>

      <GlassDialog
        open={open}
        onOpenChange={setOpen}
        title={`${qr.assetId} — ${qr.deviceName}`}
        description={`${qr.departmentName} · ${qr.publicCode}`}
        footer={
          <>
            <GlassButton variant="ghost" onClick={() => setOpen(false)}>
              Close
            </GlassButton>
            <a
              href={`/api/qr/${qr.id}/svg`}
              className="glass-btn-motion glass-surface inline-flex min-h-10 items-center gap-1.5 rounded-[var(--radius-sm)] px-3.5 text-sm font-medium text-[var(--text-primary)]"
            >
              <Download className="size-4" aria-hidden="true" />
              <span>Download SVG</span>
            </a>
            <a
              href={qr.scanUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="glass-btn-motion inline-flex min-h-10 items-center gap-1.5 rounded-[var(--radius-sm)] bg-[var(--accent-primary)] px-4 text-sm font-medium text-[var(--accent-primary-text)]"
            >
              <ExternalLink className="size-4" aria-hidden="true" />
              <span>Open Scan Form</span>
            </a>
          </>
        }
      >
        <div className="flex flex-col items-center gap-3">
          <div className="rounded-[var(--radius-md)] border border-[var(--glass-border)] bg-white p-4 shadow-sm">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={qr.dataUrl}
              alt={`Enlarged QR code for ${qr.assetId}`}
              width={256}
              height={256}
              className="size-56 sm:size-64"
            />
          </div>
          <p className="w-full break-all rounded-[var(--radius-sm)] border border-[var(--glass-border)] bg-[var(--glass-bg-subtle)] px-3 py-2 text-center font-mono text-xs text-[var(--text-secondary)]">
            {qr.scanUrl}
          </p>
        </div>
      </GlassDialog>
    </>
  );
}

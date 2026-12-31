import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { GlassSurface } from "./glass-surface";

export interface GlassStatCardProps {
  label: string;
  value: string | number;
  detail?: string;
  icon: LucideIcon;
  tone?: "neutral" | "info" | "success" | "warning" | "danger";
  className?: string;
}

const toneIconStyles: Record<NonNullable<GlassStatCardProps["tone"]>, string> = {
  neutral:
    "bg-[var(--status-neutral-bg)] text-[var(--status-neutral-text)] border-[var(--status-neutral-border)]",
  info: "bg-[var(--status-info-bg)] text-[var(--status-info-text)] border-[var(--status-info-border)]",
  success:
    "bg-[var(--status-success-bg)] text-[var(--status-success-text)] border-[var(--status-success-border)]",
  warning:
    "bg-[var(--status-warning-bg)] text-[var(--status-warning-text)] border-[var(--status-warning-border)]",
  danger:
    "bg-[var(--status-danger-bg)] text-[var(--status-danger-text)] border-[var(--status-danger-border)]",
};

/** Clean operational metric card without decorative clutter. */
export function GlassStatCard({
  label,
  value,
  detail,
  icon: Icon,
  tone = "neutral",
  className,
}: GlassStatCardProps) {
  return (
    <GlassSurface className={cn("p-4 sm:p-5", className)}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium uppercase tracking-wider text-[var(--text-muted)]">
            {label}
          </p>
          <p className="mt-2 text-2xl font-semibold tracking-tight text-[var(--text-primary)] tabular-nums">
            {value}
          </p>
          {detail ? (
            <p className="mt-1 text-xs text-[var(--text-secondary)]">{detail}</p>
          ) : null}
        </div>
        <span
          className={cn(
            "inline-flex size-10 shrink-0 items-center justify-center rounded-[var(--radius-sm)] border",
            toneIconStyles[tone],
          )}
        >
          <Icon className="size-5" aria-hidden="true" />
        </span>
      </div>
    </GlassSurface>
  );
}

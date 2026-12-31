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
    <GlassSurface className={cn("group glass-interactive glass-enter p-3.5 sm:p-5", className)}>
      <div className="flex items-start justify-between gap-2 sm:gap-3">
        <div className="min-w-0 flex-1">
          <p className="break-words text-[11px] font-medium uppercase leading-tight tracking-wider text-[var(--text-muted)] sm:text-xs">
            {label}
          </p>
          <p className="mt-2 text-xl font-semibold tracking-tight text-[var(--text-primary)] tabular-nums sm:text-2xl">
            {value}
          </p>
          {detail ? (
            <p className="mt-1 text-xs leading-snug text-[var(--text-secondary)]">{detail}</p>
          ) : null}
        </div>
        <span
          className={cn(
            "inline-flex size-8 shrink-0 items-center justify-center rounded-[var(--radius-sm)] border transition-transform duration-200 group-hover:scale-105 sm:size-10",
            toneIconStyles[tone],
          )}
        >
          <Icon className="size-4 sm:size-5" aria-hidden="true" />
        </span>
      </div>
    </GlassSurface>
  );
}

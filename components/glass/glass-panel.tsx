import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { GlassSurface, type GlassVariant } from "./glass-surface";

export interface GlassPanelProps {
  title?: string;
  description?: string;
  action?: ReactNode;
  variant?: GlassVariant;
  interactive?: boolean;
  className?: string;
  bodyClassName?: string;
  children: ReactNode;
}

/** Structured Liquid Glass content section with optional header, hover shine line, and single primary action slot. */
export function GlassPanel({
  title,
  description,
  action,
  variant = "base",
  interactive = true,
  className,
  bodyClassName,
  children,
}: GlassPanelProps) {
  const hasHeader = Boolean(title || description || action);

  return (
    <GlassSurface
      variant={variant}
      className={cn(
        "overflow-hidden",
        interactive && "glass-interactive",
        className,
      )}
    >
      {hasHeader ? (
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--glass-border)] px-4 py-3.5 sm:px-5">
          <div className="min-w-0">
            {title ? (
              <h2 className="text-base font-semibold tracking-tight text-[var(--text-primary)]">
                {title}
              </h2>
            ) : null}
            {description ? (
              <p className="mt-0.5 text-sm text-[var(--text-secondary)]">
                {description}
              </p>
            ) : null}
          </div>
          {action ? <div className="shrink-0">{action}</div> : null}
        </div>
      ) : null}
      <div className={cn("p-4 sm:p-5", bodyClassName)}>{children}</div>
    </GlassSurface>
  );
}

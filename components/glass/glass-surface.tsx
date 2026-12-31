import type { HTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/utils";

export type GlassVariant = "base" | "elevated" | "solid";

export interface GlassSurfaceProps extends HTMLAttributes<HTMLDivElement> {
  variant?: GlassVariant;
  children: ReactNode;
}

const variantClassMap: Record<GlassVariant, string> = {
  base: "glass-surface",
  elevated: "glass-surface-elevated",
  solid: "glass-surface-solid",
};

/** Foundational Liquid Glass container with controlled translucency and solid fallback for dense data. */
export function GlassSurface({
  variant = "base",
  className,
  children,
  ...props
}: GlassSurfaceProps) {
  return (
    <div
      className={cn(
        "rounded-[var(--radius-md)] transition-colors duration-150",
        variantClassMap[variant],
        className,
      )}
      {...props}
    >
      {children}
    </div>
  );
}

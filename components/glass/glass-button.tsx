import { forwardRef, type ButtonHTMLAttributes } from "react";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

export type GlassButtonVariant = "primary" | "secondary" | "ghost" | "danger";
export type GlassButtonSize = "sm" | "md" | "lg";

export interface GlassButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: GlassButtonVariant;
  size?: GlassButtonSize;
  pill?: boolean;
  loading?: boolean;
}

const variantClasses: Record<GlassButtonVariant, string> = {
  primary:
    "bg-[var(--accent-primary)] text-[var(--accent-primary-text)] border border-white/25 shadow-[inset_0_1px_0_rgba(255,255,255,0.35),0_8px_20px_rgba(21,88,184,0.28)] hover:bg-[var(--accent-primary-hover)] hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.45),0_12px_26px_rgba(21,88,184,0.36)]",
  secondary:
    "glass-surface text-[var(--text-primary)] hover:border-[var(--glass-border-strong)] hover:shadow-[var(--glass-highlight),var(--glass-shadow-lg)]",
  ghost:
    "bg-transparent text-[var(--text-secondary)] border border-transparent hover:bg-[var(--glass-bg-subtle)] hover:text-[var(--text-primary)]",
  danger:
    "bg-[var(--status-danger-bg)] text-[var(--status-danger-text)] border border-[var(--status-danger-border)] hover:brightness-95",
};

const sizeClasses: Record<GlassButtonSize, string> = {
  sm: "min-h-10 px-3.5 py-2 text-sm",
  md: "min-h-11 px-4.5 py-2.5 text-sm",
  lg: "min-h-12 px-6 py-3 text-base",
};

/** Accessible tactile button with specular shine hover animation and mobile-friendly touch targets. */
export const GlassButton = forwardRef<HTMLButtonElement, GlassButtonProps>(
  function GlassButton(
    {
      variant = "secondary",
      size = "md",
      pill = false,
      loading = false,
      disabled,
      type = "button",
      className,
      children,
      ...props
    },
    ref,
  ) {
    return (
      <button
        ref={ref}
        type={type}
        disabled={disabled || loading}
        aria-busy={loading || undefined}
        className={cn(
          "glass-btn-motion inline-flex items-center justify-center gap-2 font-medium disabled:pointer-events-none disabled:opacity-55 cursor-pointer",
          pill ? "rounded-full" : "rounded-[var(--radius-sm)]",
          variantClasses[variant],
          sizeClasses[size],
          className,
        )}
        {...props}
      >
        {loading ? <Loader2 className="size-4 shrink-0 animate-spin" aria-hidden="true" /> : null}
        {children}
      </button>
    );
  },
);

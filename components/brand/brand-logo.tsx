import Image from "next/image";
import { cn } from "@/lib/utils";

export interface BrandLogoProps {
  variant?: "compact" | "banner";
  className?: string;
}

/** Displays the official SDM IT Helpdesk logo cleanly on both light and dark Liquid Glass themes. */
export function BrandLogo({ variant = "compact", className }: BrandLogoProps) {
  if (variant === "banner") {
    return (
      <div
        className={cn(
          "glass-surface inline-block w-full max-w-md overflow-hidden rounded-[var(--radius-lg)] p-2",
          className,
        )}
      >
        <div className="overflow-hidden rounded-[var(--radius-md)] bg-white">
          <Image
            src="/sdm-it-helpdesk-logo.jpg"
            alt="SDM Shri Dharmasthala Manjunatheshwara IT Helpdesk Ticketing and Support System"
            width={1600}
            height={900}
            priority
            className="h-auto w-full object-contain"
          />
        </div>
      </div>
    );
  }

  return (
    <div
      className={cn(
        "inline-flex shrink-0 items-center overflow-hidden rounded-[var(--radius-sm)] border border-[var(--glass-border-strong)] bg-white px-1.5 py-0.5 shadow-xs",
        className,
      )}
    >
      <Image
        src="/sdm-it-helpdesk-logo.jpg"
        alt="SDM IT Helpdesk"
        width={240}
        height={135}
        priority
        className="h-8 w-auto object-contain sm:h-9"
      />
    </div>
  );
}

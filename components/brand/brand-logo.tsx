import Image from "next/image";
import { cn } from "@/lib/utils";

/** Displays the official SDM IT Helpdesk logo cleanly on both light and dark Liquid Glass themes. */
export function BrandLogo({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "glass-surface glass-interactive inline-block w-full max-w-md overflow-hidden rounded-[var(--radius-lg)] p-2",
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

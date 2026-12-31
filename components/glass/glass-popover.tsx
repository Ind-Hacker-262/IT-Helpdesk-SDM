"use client";

import type { ReactNode } from "react";
import * as Popover from "@radix-ui/react-popover";
import { cn } from "@/lib/utils";

export interface GlassPopoverProps {
  trigger: ReactNode;
  children: ReactNode;
  align?: "start" | "center" | "end";
  sideOffset?: number;
  className?: string;
}

/** Accessible frosted popover surface for compact menus and notification previews. */
export function GlassPopover({
  trigger,
  children,
  align = "end",
  sideOffset = 8,
  className,
}: GlassPopoverProps) {
  return (
    <Popover.Root>
      <Popover.Trigger asChild>{trigger}</Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          align={align}
          sideOffset={sideOffset}
          collisionPadding={12}
          className={cn(
            "glass-surface-elevated z-50 w-72 max-w-[calc(100vw-1.5rem)] rounded-[var(--radius-md)] p-3.5 text-sm text-[var(--text-primary)]",
            className,
          )}
        >
          {children}
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}

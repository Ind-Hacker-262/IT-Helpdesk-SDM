import { cn } from "@/lib/utils";

export function DeveloperFooter({ className }: { className?: string }) {
  return (
    <footer
      className={cn(
        "border-t border-[var(--glass-border)] px-4 py-4 text-center text-xs text-[var(--text-muted)] sm:px-6",
        className,
      )}
    >
      <span>SDM IT Helpdesk &middot; Developed by </span>
      <strong className="font-semibold text-[var(--text-secondary)]">Darshan Rao</strong>
    </footer>
  );
}

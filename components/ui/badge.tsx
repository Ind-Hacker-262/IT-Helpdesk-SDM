import type { ReactNode } from "react";
import {
  AlertCircle,
  AlertTriangle,
  ArrowDown,
  ArrowRight,
  ArrowUp,
  CheckCircle2,
  CircleDot,
  Clock,
  PauseCircle,
  RotateCcw,
  ShieldAlert,
  UserCheck,
  Wrench,
} from "lucide-react";
import { cn } from "@/lib/utils";

export type BadgeTone = "neutral" | "info" | "success" | "warning" | "danger";

export interface StatusBadgeProps {
  tone?: BadgeTone;
  icon?: ReactNode;
  children: ReactNode;
  className?: string;
}

const toneClasses: Record<BadgeTone, string> = {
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

/** Accessible semantic badge pairing color, border, icon, and text label. */
export function Badge({ tone = "neutral", icon, children, className }: StatusBadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap",
        toneClasses[tone],
        className,
      )}
    >
      {icon}
      <span>{children}</span>
    </span>
  );
}

export type TicketStatus =
  | "New"
  | "Assigned"
  | "Accepted"
  | "In Progress"
  | "On Hold"
  | "Resolved"
  | "Closed"
  | "Reopened";

export type PriorityLevel = "Low" | "Medium" | "High" | "Critical";

const statusMeta: Record<TicketStatus, { tone: BadgeTone; Icon: typeof CircleDot }> = {
  New: { tone: "info", Icon: CircleDot },
  Assigned: { tone: "info", Icon: UserCheck },
  Accepted: { tone: "info", Icon: Clock },
  "In Progress": { tone: "warning", Icon: Wrench },
  "On Hold": { tone: "neutral", Icon: PauseCircle },
  Resolved: { tone: "success", Icon: CheckCircle2 },
  Closed: { tone: "neutral", Icon: CheckCircle2 },
  Reopened: { tone: "danger", Icon: RotateCcw },
};

const priorityMeta: Record<PriorityLevel, { tone: BadgeTone; Icon: typeof ArrowDown }> = {
  Low: { tone: "neutral", Icon: ArrowDown },
  Medium: { tone: "info", Icon: ArrowRight },
  High: { tone: "warning", Icon: ArrowUp },
  Critical: { tone: "danger", Icon: AlertTriangle },
};

export function TicketStatusBadge({
  status,
  escalated = false,
}: {
  status: TicketStatus;
  escalated?: boolean;
}) {
  const meta = statusMeta[status];
  const Icon = meta.Icon;
  return (
    <span className="inline-flex flex-wrap items-center gap-1.5">
      <Badge tone={meta.tone} icon={<Icon className="size-3.5 shrink-0" aria-hidden="true" />}>
        {status}
      </Badge>
      {escalated ? (
        <Badge
          tone="danger"
          icon={<ShieldAlert className="size-3.5 shrink-0" aria-hidden="true" />}
        >
          Escalated
        </Badge>
      ) : null}
    </span>
  );
}

export function PriorityBadge({ priority }: { priority: PriorityLevel }) {
  const meta = priorityMeta[priority];
  const Icon = meta.Icon;
  return (
    <Badge tone={meta.tone} icon={<Icon className="size-3.5 shrink-0" aria-hidden="true" />}>
      {priority}
    </Badge>
  );
}

export function SlaWarningBadge({ label }: { label: string }) {
  return (
    <Badge
      tone="warning"
      icon={<AlertCircle className="size-3.5 shrink-0" aria-hidden="true" />}
    >
      {label}
    </Badge>
  );
}

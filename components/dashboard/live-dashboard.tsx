"use client";

import Link from "next/link";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Inbox,
  PauseCircle,
  RotateCcw,
  ShieldAlert,
  Wrench,
} from "lucide-react";
import {
  Bar,
  BarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { GlassPanel } from "@/components/glass/glass-panel";
import { GlassStatCard } from "@/components/glass/glass-stat-card";
import { GlassSurface } from "@/components/glass/glass-surface";
import { PriorityBadge, TicketStatusBadge } from "@/components/ui/badge";
import { priorityDisplayMap, statusDisplayMap, type DbPriority } from "@/lib/tickets/formatting";
import type { TicketStatusValue } from "@/permissions";
import type { DashboardMetrics } from "@/services/dashboard";

export function LiveDashboard({ metrics }: { metrics: DashboardMetrics }) {
  if (metrics.mode === "technician") {
    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-semibold tracking-tight text-[var(--text-primary)] sm:text-2xl">
              Technician Dashboard
            </h1>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">
              Live assignment workload and SLA status from PostgreSQL.
            </p>
          </div>
          <Link
            href="/technician/queue"
            className="inline-flex min-h-10 items-center rounded-[var(--radius-sm)] bg-[var(--accent-primary)] px-4 text-sm font-medium text-[var(--accent-primary-text)] hover:bg-[var(--accent-primary-hover)]"
          >
            Open My Queue
          </Link>
        </div>

        <section className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
          <GlassStatCard label="Pending Acceptance" value={metrics.totals.pendingAcceptance} icon={Clock} tone="info" />
          <GlassStatCard label="Assigned Work" value={metrics.totals.assigned} icon={Inbox} tone="info" />
          <GlassStatCard label="In Progress" value={metrics.totals.inProgress} icon={Wrench} tone="warning" />
          <GlassStatCard label="On Hold" value={metrics.totals.onHold} icon={PauseCircle} tone="neutral" />
          <GlassStatCard label="Resolved" value={metrics.totals.resolved} icon={CheckCircle2} tone="success" />
          <GlassStatCard label="Overdue" value={metrics.totals.overdue} icon={AlertTriangle} tone="danger" />
        </section>

        <GlassPanel title="Recent Assigned Items">
          {metrics.recentItems.length === 0 ? (
            <p className="text-sm text-[var(--text-secondary)]">No assigned items yet.</p>
          ) : (
            <div className="space-y-2.5">
              {metrics.recentItems.map((item) => (
                <GlassSurface key={item.itemId} variant="solid" className="flex flex-wrap items-center justify-between gap-2 p-3.5">
                  <div className="min-w-0">
                    <Link
                      href={`/tickets/${item.ticketId}`}
                      className="font-semibold text-[var(--accent-primary)] hover:underline tabular-nums"
                    >
                      {item.ticketNumber}
                    </Link>
                    <p className="truncate text-sm text-[var(--text-secondary)]">{item.description}</p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <PriorityBadge priority={priorityDisplayMap[item.priority as DbPriority] ?? "Medium"} />
                    <TicketStatusBadge
                      status={statusDisplayMap[item.status as TicketStatusValue] ?? "New"}
                      escalated={item.isEscalated}
                    />
                  </div>
                </GlassSurface>
              ))}
            </div>
          )}
        </GlassPanel>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-[var(--text-primary)] sm:text-2xl">
            Operations Dashboard
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Real-time ticket, SLA, and department metrics from PostgreSQL.
          </p>
        </div>
        <Link
          href="/tickets"
          className="inline-flex min-h-10 items-center rounded-[var(--radius-sm)] bg-[var(--accent-primary)] px-4 text-sm font-medium text-[var(--accent-primary-text)] hover:bg-[var(--accent-primary-hover)]"
        >
          Manage Tickets
        </Link>
      </div>

      <section className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-5">
        <GlassStatCard label="Total Tickets" value={metrics.totals.total} icon={Inbox} tone="neutral" />
        <GlassStatCard label="New" value={metrics.totals.new} icon={Clock} tone="info" />
        <GlassStatCard label="In Progress" value={metrics.totals.inProgress} icon={Wrench} tone="warning" />
        <GlassStatCard label="Escalated" value={metrics.totals.escalated} icon={ShieldAlert} tone="danger" />
        <GlassStatCard label="Overdue Items" value={metrics.totals.overdue} icon={AlertTriangle} tone="danger" />
      </section>

      <section className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-5">
        <GlassStatCard label="Assigned" value={metrics.totals.assigned} icon={Inbox} tone="info" />
        <GlassStatCard label="On Hold" value={metrics.totals.onHold} icon={PauseCircle} tone="neutral" />
        <GlassStatCard label="Resolved" value={metrics.totals.resolved} icon={CheckCircle2} tone="success" />
        <GlassStatCard label="Closed" value={metrics.totals.closed} icon={CheckCircle2} tone="neutral" />
        <GlassStatCard label="Reopened" value={metrics.totals.reopened} icon={RotateCcw} tone="danger" />
      </section>

      {metrics.byDepartment.length > 0 ? (
        <GlassPanel title="Department Complaint Volume">
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={metrics.byDepartment}>
                <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="count" fill="#1558b8" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </GlassPanel>
      ) : null}

      <GlassPanel title="Recent Tickets">
        {metrics.recentTickets.length === 0 ? (
          <p className="text-sm text-[var(--text-secondary)]">No tickets created yet.</p>
        ) : (
          <div className="space-y-2.5">
            {metrics.recentTickets.map((t) => (
              <GlassSurface key={t.id} variant="solid" className="flex flex-wrap items-center justify-between gap-2 p-3.5">
                <div>
                  <Link
                    href={`/tickets/${t.id}`}
                    className="font-semibold text-[var(--accent-primary)] hover:underline tabular-nums"
                  >
                    {t.ticketNumber}
                  </Link>
                  <p className="text-xs text-[var(--text-muted)]">
                    {t.departmentName} · {t.deviceAssetId ?? "General"}
                  </p>
                </div>
                <TicketStatusBadge
                  status={statusDisplayMap[t.overallStatus as TicketStatusValue] ?? "New"}
                  escalated={t.isEscalated}
                />
              </GlassSurface>
            ))}
          </div>
        )}
      </GlassPanel>
    </div>
  );
}

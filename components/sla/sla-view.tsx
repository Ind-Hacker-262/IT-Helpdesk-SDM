"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertTriangle, Calendar, Clock, Plus, ShieldAlert } from "lucide-react";
import { toast } from "sonner";
import {
  createHolidayAction,
  createSlaPolicyAction,
  runAutoEscalationSweepAction,
} from "@/app/actions/advanced";
import { GlassButton } from "@/components/glass/glass-button";
import { GlassDialog } from "@/components/glass/glass-dialog";
import { GlassInput, GlassSelect } from "@/components/glass/glass-input";
import { GlassPanel } from "@/components/glass/glass-panel";
import { GlassSurface } from "@/components/glass/glass-surface";
import { Badge, PriorityBadge, TicketStatusBadge } from "@/components/ui/badge";
import { priorityDisplayMap, statusDisplayMap, type DbPriority } from "@/lib/tickets/formatting";
import type { TicketStatusValue } from "@/permissions";

export interface SlaViewProps {
  canManageSla: boolean;
  canEscalate: boolean;
  departments: Array<{ id: string; name: string }>;
  policies: Array<{
    id: string;
    name: string;
    departmentName: string | null;
    priority: DbPriority | null;
    responseHours: number;
    resolutionWorkingDays: number;
    workStartHhmm: string;
    workEndHhmm: string;
    warningThresholdPct: number;
  }>;
  holidays: Array<{
    id: string;
    holidayDate: string;
    name: string;
    departmentName: string | null;
  }>;
  overdueItems: Array<{
    id: string;
    ticketId: string;
    ticketNumber: string;
    itemNumber: number;
    description: string;
    priority: DbPriority;
    status: TicketStatusValue;
    isEscalated: boolean;
    resolutionDueAt: string | null;
    technicianName: string | null;
  }>;
  escalations: Array<{
    id: string;
    ticketId: string;
    ticketNumber: string;
    level: number;
    reason: string;
    isAutomatic: boolean;
    createdAt: string;
  }>;
}

export function SlaView({
  canManageSla,
  canEscalate,
  departments,
  policies,
  holidays,
  overdueItems,
  escalations,
}: SlaViewProps) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  const [policyOpen, setPolicyOpen] = useState(false);
  const [policyName, setPolicyName] = useState("");
  const [policyDept, setPolicyDept] = useState("");
  const [policyPriority, setPolicyPriority] = useState("");
  const [responseHours, setResponseHours] = useState("4");
  const [resolutionWorkingDays, setResolutionWorkingDays] = useState("7");

  const [holidayOpen, setHolidayOpen] = useState(false);
  const [holidayDate, setHolidayDate] = useState("");
  const [holidayName, setHolidayName] = useState("");

  async function handleSweep() {
    setBusy(true);
    const res = await runAutoEscalationSweepAction();
    setBusy(false);
    if (!res.ok || !res.data) {
      toast.error(res.error?.message ?? "Sweep failed.");
      return;
    }
    toast.success(`Escalation sweep completed: ${res.data.escalatedCount} item(s) flagged.`);
    router.refresh();
  }

  async function handleCreatePolicy(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    const res = await createSlaPolicyAction({
      name: policyName,
      departmentId: policyDept || null,
      priority: policyPriority || null,
      responseHours: Number(responseHours),
      resolutionWorkingDays: Number(resolutionWorkingDays),
    });
    setBusy(false);
    if (!res.ok) {
      toast.error(res.error?.message ?? "Could not create SLA policy.");
      return;
    }
    setPolicyOpen(false);
    setPolicyName("");
    toast.success("SLA policy created.");
    router.refresh();
  }

  async function handleCreateHoliday(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    const res = await createHolidayAction({
      holidayDate,
      name: holidayName,
      departmentId: null,
    });
    setBusy(false);
    if (!res.ok) {
      toast.error(res.error?.message ?? "Could not add holiday.");
      return;
    }
    setHolidayOpen(false);
    setHolidayDate("");
    setHolidayName("");
    toast.success("Holiday added.");
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-[var(--text-primary)] sm:text-2xl">
            SLA &amp; Escalations
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Working-day SLA targets, holiday exclusions, overdue items, and escalation audit trail.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {canEscalate ? (
            <GlassButton variant="secondary" loading={busy} onClick={handleSweep}>
              <ShieldAlert className="size-4" aria-hidden="true" />
              <span>Run Overdue Sweep</span>
            </GlassButton>
          ) : null}
          {canManageSla ? (
            <>
              <GlassButton variant="secondary" onClick={() => setHolidayOpen(true)}>
                <Calendar className="size-4" aria-hidden="true" />
                <span>Add Holiday</span>
              </GlassButton>
              <GlassButton variant="primary" onClick={() => setPolicyOpen(true)}>
                <Plus className="size-4" aria-hidden="true" />
                <span>New Policy</span>
              </GlassButton>
            </>
          ) : null}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <GlassPanel title={`Configured SLA Policies (${policies.length})`}>
          {policies.length === 0 ? (
            <p className="text-sm text-[var(--text-secondary)]">
              No SLA policies loaded. Default fallback is 7 working days (Mon–Fri, 09:00–17:00).
            </p>
          ) : (
            <div className="space-y-3">
              {policies.map((p) => (
                <GlassSurface key={p.id} variant="solid" className="space-y-1.5 p-3.5 text-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold">{p.name}</span>
                    <Badge tone="info">{p.resolutionWorkingDays} working days</Badge>
                  </div>
                  <p className="text-xs text-[var(--text-secondary)]">
                    Scope: {p.departmentName ?? "All departments"} · Priority:{" "}
                    {p.priority ?? "All"} · Response: {p.responseHours}h · Hours:{" "}
                    {p.workStartHhmm}–{p.workEndHhmm}
                  </p>
                </GlassSurface>
              ))}
            </div>
          )}
        </GlassPanel>

        <GlassPanel title={`Holiday Calendar (${holidays.length})`}>
          {holidays.length === 0 ? (
            <p className="text-sm text-[var(--text-secondary)]">
              No holidays configured. Add institutional holidays so SLA deadlines skip them automatically.
            </p>
          ) : (
            <ul className="space-y-2 text-sm">
              {holidays.map((h) => (
                <li
                  key={h.id}
                  className="flex items-center justify-between gap-2 border-b border-[var(--glass-border)] pb-2 last:border-b-0"
                >
                  <span className="font-medium">{h.name}</span>
                  <span className="font-mono text-xs text-[var(--text-muted)]">
                    {h.holidayDate}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </GlassPanel>
      </div>

      <GlassPanel title={`Overdue Complaint Items (${overdueItems.length})`}>
        {overdueItems.length === 0 ? (
          <div className="flex items-center gap-2 text-sm text-[var(--text-secondary)]">
            <Clock className="size-4 text-[var(--status-success-text)]" aria-hidden="true" />
            <span>No active overdue items.</span>
          </div>
        ) : (
          <div className="space-y-3">
            {overdueItems.map((item) => (
              <GlassSurface key={item.id} variant="solid" className="space-y-2 p-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <Link
                      href={`/tickets/${item.ticketId}`}
                      className="font-semibold text-[var(--accent-primary)] hover:underline tabular-nums"
                    >
                      {item.ticketNumber} · Item #{item.itemNumber}
                    </Link>
                    <p className="mt-0.5 text-sm">{item.description}</p>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    <PriorityBadge priority={priorityDisplayMap[item.priority]} />
                    <TicketStatusBadge
                      status={statusDisplayMap[item.status]}
                      escalated={item.isEscalated}
                    />
                  </div>
                </div>
                <p className="text-xs text-[var(--status-danger-text)]">
                  <AlertTriangle className="mr-1 inline size-3.5" aria-hidden="true" />
                  Due:{" "}
                  {item.resolutionDueAt
                    ? new Date(item.resolutionDueAt).toLocaleString()
                    : "Unset"}{" "}
                  · Tech: {item.technicianName ?? "Unassigned"}
                </p>
              </GlassSurface>
            ))}
          </div>
        )}
      </GlassPanel>

      <GlassPanel title={`Recent Escalations (${escalations.length})`}>
        {escalations.length === 0 ? (
          <p className="text-sm text-[var(--text-secondary)]">No escalations recorded.</p>
        ) : (
          <ul className="space-y-2.5 text-sm">
            {escalations.map((e) => (
              <li
                key={e.id}
                className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[var(--glass-border)] pb-2 last:border-b-0"
              >
                <div>
                  <Link
                    href={`/tickets/${e.ticketId}`}
                    className="font-semibold text-[var(--accent-primary)] hover:underline"
                  >
                    {e.ticketNumber}
                  </Link>{" "}
                  <Badge tone="danger">Level {e.level}</Badge>{" "}
                  <span className="text-xs text-[var(--text-secondary)]">
                    {e.isAutomatic ? "(Auto) " : ""}
                    {e.reason}
                  </span>
                </div>
                <span className="text-xs text-[var(--text-muted)]">
                  {new Date(e.createdAt).toLocaleString()}
                </span>
              </li>
            ))}
          </ul>
        )}
      </GlassPanel>

      <GlassDialog open={policyOpen} onOpenChange={setPolicyOpen} title="New SLA Policy">
        <form onSubmit={handleCreatePolicy} className="space-y-3.5">
          <GlassInput
            label="Policy Name"
            required
            placeholder="Critical Clinical Asset SLA"
            value={policyName}
            onChange={(e) => setPolicyName(e.target.value)}
          />
          <div className="grid gap-3 sm:grid-cols-2">
            <GlassSelect
              label="Department (Optional)"
              value={policyDept}
              onChange={(e) => setPolicyDept(e.target.value)}
            >
              <option value="">All Departments</option>
              {departments.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </GlassSelect>
            <GlassSelect
              label="Priority (Optional)"
              value={policyPriority}
              onChange={(e) => setPolicyPriority(e.target.value)}
            >
              <option value="">All Priorities</option>
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
              <option value="critical">Critical</option>
            </GlassSelect>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <GlassInput
              label="Response Target (Working Hours)"
              type="number"
              min={1}
              required
              value={responseHours}
              onChange={(e) => setResponseHours(e.target.value)}
            />
            <GlassInput
              label="Resolution Target (Working Days)"
              type="number"
              min={1}
              required
              value={resolutionWorkingDays}
              onChange={(e) => setResolutionWorkingDays(e.target.value)}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <GlassButton variant="ghost" onClick={() => setPolicyOpen(false)}>
              Cancel
            </GlassButton>
            <GlassButton type="submit" variant="primary" loading={busy}>
              Save Policy
            </GlassButton>
          </div>
        </form>
      </GlassDialog>

      <GlassDialog open={holidayOpen} onOpenChange={setHolidayOpen} title="Add Holiday">
        <form onSubmit={handleCreateHoliday} className="space-y-3.5">
          <GlassInput
            label="Date"
            type="date"
            required
            value={holidayDate}
            onChange={(e) => setHolidayDate(e.target.value)}
          />
          <GlassInput
            label="Holiday Name"
            required
            placeholder="Republic Day"
            value={holidayName}
            onChange={(e) => setHolidayName(e.target.value)}
          />
          <div className="flex justify-end gap-2 pt-2">
            <GlassButton variant="ghost" onClick={() => setHolidayOpen(false)}>
              Cancel
            </GlassButton>
            <GlassButton type="submit" variant="primary" loading={busy}>
              Save Holiday
            </GlassButton>
          </div>
        </form>
      </GlassDialog>
    </div>
  );
}

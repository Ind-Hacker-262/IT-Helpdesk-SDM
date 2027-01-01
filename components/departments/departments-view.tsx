"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Building2, Edit3, Plus } from "lucide-react";
import { toast } from "sonner";
import {
  createDepartmentAction,
  toggleDepartmentActiveAction,
  updateDepartmentAction,
} from "@/app/actions/departments";
import { GlassButton } from "@/components/glass/glass-button";
import { GlassDialog } from "@/components/glass/glass-dialog";
import { GlassInput, GlassTextarea } from "@/components/glass/glass-input";
import { GlassPanel } from "@/components/glass/glass-panel";
import { GlassSurface } from "@/components/glass/glass-surface";
import { Badge } from "@/components/ui/badge";
import { ResponsiveTable, type TableColumn } from "@/components/ui/table";
import { departmentSchema } from "@/validation/common";

export interface DepartmentRow {
  id: string;
  code: string;
  name: string;
  description: string | null;
  headName: string | null;
  contactInfo: string | null;
  isActive: boolean;
}

export function DepartmentsView({
  departments,
  canManage,
}: {
  departments: DepartmentRow[];
  canManage: boolean;
}) {
  const router = useRouter();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<DepartmentRow | null>(null);

  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [headName, setHeadName] = useState("");
  const [contactInfo, setContactInfo] = useState("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState<string | undefined>(undefined);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const [pending, setPending] = useState(false);

  function openCreate() {
    setEditing(null);
    setCode("");
    setName("");
    setHeadName("");
    setContactInfo("");
    setDescription("");
    setError(undefined);
    setFieldErrors({});
    setDialogOpen(true);
  }

  function openEdit(row: DepartmentRow) {
    setEditing(row);
    setCode(row.code);
    setName(row.name);
    setHeadName(row.headName ?? "");
    setContactInfo(row.contactInfo ?? "");
    setDescription(row.description ?? "");
    setError(undefined);
    setFieldErrors({});
    setDialogOpen(true);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(undefined);
    setFieldErrors({});

    const parsed = departmentSchema.safeParse({
      code,
      name,
      headName,
      contactInfo,
      description,
      isActive: editing ? editing.isActive : true,
    });
    if (!parsed.success) {
      setFieldErrors(parsed.error.flatten().fieldErrors as Record<string, string[]>);
      setError(parsed.error.issues[0]?.message ?? "Could not save department.");
      return;
    }

    setPending(true);
    const res = editing
      ? await updateDepartmentAction(editing.id, parsed.data)
      : await createDepartmentAction(parsed.data);
    setPending(false);

    if (!res.ok) {
      setError(res.error?.message ?? "Could not save department.");
      setFieldErrors(res.error?.fieldErrors ?? {});
      return;
    }

    setDialogOpen(false);
    toast.success(editing ? "Department updated." : "Department created.");
    router.refresh();
  }

  async function handleToggle(row: DepartmentRow) {
    const res = await toggleDepartmentActiveAction(row.id, !row.isActive);
    if (!res.ok) {
      toast.error(res.error?.message ?? "Could not update status.");
      return;
    }
    toast.success(`${row.name} ${row.isActive ? "deactivated" : "activated"}.`);
    router.refresh();
  }

  const columns: TableColumn<DepartmentRow>[] = [
    {
      key: "code",
      header: "Code",
      cell: (r) => <span className="font-mono font-semibold">{r.code}</span>,
    },
    {
      key: "name",
      header: "Department",
      cell: (r) => (
        <div>
          <p className="font-medium">{r.name}</p>
          {r.description ? (
            <p className="text-xs text-[var(--text-muted)]">{r.description}</p>
          ) : null}
        </div>
      ),
    },
    {
      key: "head",
      header: "Department Head",
      cell: (r) => <span className="text-sm text-[var(--text-secondary)]">{r.headName ?? "—"}</span>,
    },
    {
      key: "status",
      header: "Status",
      cell: (r) => (
        <Badge tone={r.isActive ? "success" : "neutral"}>
          {r.isActive ? "Active" : "Inactive"}
        </Badge>
      ),
    },
    {
      key: "actions",
      header: "Actions",
      className: "text-right",
      cell: (r) =>
        canManage ? (
          <div className="inline-flex items-center gap-1.5">
            <GlassButton size="sm" variant="ghost" onClick={() => openEdit(r)}>
              <Edit3 className="size-3.5" aria-hidden="true" />
              <span>Edit</span>
            </GlassButton>
            <GlassButton size="sm" variant="secondary" onClick={() => handleToggle(r)}>
              {r.isActive ? "Deactivate" : "Activate"}
            </GlassButton>
          </div>
        ) : null,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-[var(--text-primary)] sm:text-2xl">
            Departments
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Configurable hospital and academic departments linked to devices and tickets.
          </p>
        </div>
        {canManage ? (
          <GlassButton variant="primary" onClick={openCreate} className="w-full sm:w-auto">
            <Plus className="size-4" aria-hidden="true" />
            <span>Add Department</span>
          </GlassButton>
        ) : null}
      </div>

      <GlassPanel>
        <ResponsiveTable
          data={departments}
          columns={columns}
          getRowKey={(r) => r.id}
          caption="Departments list"
          emptyState={
            <GlassSurface variant="solid" className="p-8 text-center">
              <Building2 className="mx-auto size-6 text-[var(--text-muted)]" aria-hidden="true" />
              <p className="mt-2 text-sm font-medium text-[var(--text-primary)]">
                No departments configured
              </p>
              <p className="mt-1 text-xs text-[var(--text-secondary)]">
                Connect PostgreSQL and run seed or add a department above.
              </p>
            </GlassSurface>
          }
          renderMobileCard={(r) => (
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-semibold text-[var(--text-primary)]">
                    {r.name} <span className="font-mono text-xs text-[var(--text-muted)]">({r.code})</span>
                  </p>
                  {r.headName ? (
                    <p className="text-xs text-[var(--text-secondary)]">Head: {r.headName}</p>
                  ) : null}
                </div>
                <Badge tone={r.isActive ? "success" : "neutral"}>
                  {r.isActive ? "Active" : "Inactive"}
                </Badge>
              </div>
              {canManage ? (
                <div className="flex flex-wrap gap-2 border-t border-[var(--glass-border)] pt-2.5">
                  <GlassButton size="sm" variant="ghost" onClick={() => openEdit(r)}>
                    Edit
                  </GlassButton>
                  <GlassButton size="sm" variant="secondary" onClick={() => handleToggle(r)}>
                    {r.isActive ? "Deactivate" : "Activate"}
                  </GlassButton>
                </div>
              ) : null}
            </div>
          )}
        />
      </GlassPanel>

      <GlassDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        title={editing ? `Edit ${editing.name}` : "Add Department"}
      >
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <GlassInput
              label="Code"
              required
              placeholder="OPD"
              value={code}
              error={fieldErrors.code?.[0]}
              onChange={(e) => setCode(e.target.value)}
            />
            <GlassInput
              label="Department Name"
              required
              placeholder="Outpatient Department"
              value={name}
              error={fieldErrors.name?.[0]}
              onChange={(e) => setName(e.target.value)}
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <GlassInput
              label="Department Head"
              placeholder="Optional"
              value={headName}
              onChange={(e) => setHeadName(e.target.value)}
            />
            <GlassInput
              label="Contact Info"
              placeholder="Optional"
              value={contactInfo}
              onChange={(e) => setContactInfo(e.target.value)}
            />
          </div>
          <GlassTextarea
            label="Description"
            rows={2}
            placeholder="Optional"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
          {error ? (
            <p role="alert" className="text-xs font-medium text-[var(--status-danger-text)]">
              {error}
            </p>
          ) : null}
          <div className="flex justify-end gap-2 pt-2">
            <GlassButton variant="ghost" onClick={() => setDialogOpen(false)}>
              Cancel
            </GlassButton>
            <GlassButton type="submit" variant="primary" loading={pending}>
              Save Changes
            </GlassButton>
          </div>
        </form>
      </GlassDialog>
    </div>
  );
}

"use client";

import { useMemo, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Edit3, Plus, Users } from "lucide-react";
import { toast } from "sonner";
import {
  createOperatorUserAction,
  toggleOperatorActiveAction,
  updateOperatorUserAction,
} from "@/app/actions/advanced";
import { GlassButton } from "@/components/glass/glass-button";
import { GlassDialog } from "@/components/glass/glass-dialog";
import { GlassInput, GlassSelect } from "@/components/glass/glass-input";
import { GlassPanel } from "@/components/glass/glass-panel";
import { GlassSurface } from "@/components/glass/glass-surface";
import { Badge } from "@/components/ui/badge";
import { ResponsiveTable, type TableColumn } from "@/components/ui/table";
import { createUserSchema, updateUserSchema } from "@/validation/advanced";

export interface ManagedUserRow {
  id: string;
  name: string;
  email: string;
  phoneNumber: string | null;
  role: "super_admin" | "admin" | "technician";
  isActive: boolean;
  departmentId: string | null;
  departmentName: string | null;
}

const ROLE_LABELS: Record<ManagedUserRow["role"], string> = {
  super_admin: "Super Admin",
  admin: "Admin",
  technician: "Technician",
};

export function UsersView({
  users,
  departments,
  canManage,
}: {
  users: ManagedUserRow[];
  departments: Array<{ id: string; name: string }>;
  canManage: boolean;
}) {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("ALL");

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<ManagedUserRow | null>(null);
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState<string | undefined>(undefined);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});

  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<ManagedUserRow["role"]>("technician");
  const [departmentId, setDepartmentId] = useState("");
  const [password, setPassword] = useState("");

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter((u) => {
      const matchesRole = roleFilter === "ALL" || u.role === roleFilter;
      const matchesQuery =
        !q ||
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        (u.phoneNumber?.toLowerCase().includes(q) ?? false) ||
        (u.departmentName?.toLowerCase().includes(q) ?? false);
      return matchesRole && matchesQuery;
    });
  }, [users, search, roleFilter]);

  function openCreate() {
    setEditing(null);
    setName("");
    setUsername("");
    setPhoneNumber("");
    setEmail("");
    setRole("technician");
    setDepartmentId(departments[0]?.id ?? "");
    setPassword("");
    setFormError(undefined);
    setFieldErrors({});
    setDialogOpen(true);
  }

  function openEdit(u: ManagedUserRow) {
    setEditing(u);
    setName(u.name);
    setPhoneNumber(u.phoneNumber ?? "");
    setEmail(u.email);
    setRole(u.role);
    setDepartmentId(u.departmentId ?? "");
    setPassword("");
    setFormError(undefined);
    setFieldErrors({});
    setDialogOpen(true);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(undefined);
    setFieldErrors({});

    const parsed = editing
      ? updateUserSchema.safeParse({
          name,
          phoneNumber,
          role,
          departmentId: departmentId || null,
        })
      : createUserSchema.safeParse({
          name,
          username,
          phoneNumber,
          email,
          password,
          role,
          departmentId: departmentId || null,
        });

    if (!parsed.success) {
      setFieldErrors(parsed.error.flatten().fieldErrors as Record<string, string[]>);
      setFormError(parsed.error.issues[0]?.message ?? "Could not save user.");
      return;
    }

    setBusy(true);
    const res = editing
      ? await updateOperatorUserAction(editing.id, parsed.data)
      : await createOperatorUserAction(parsed.data);

    setBusy(false);

    if (!res.ok) {
      setFormError(res.error?.message ?? "Could not save user.");
      setFieldErrors(res.error?.fieldErrors ?? {});
      return;
    }

    setDialogOpen(false);
    toast.success(editing ? "User updated." : `${ROLE_LABELS[role]} account created.`);
    router.refresh();
  }

  async function handleToggleActive(u: ManagedUserRow) {
    const res = await toggleOperatorActiveAction(u.id, !u.isActive);
    if (!res.ok) {
      toast.error(res.error?.message ?? "Could not update account status.");
      return;
    }
    toast.success(`${u.name} ${u.isActive ? "deactivated" : "activated"}.`);
    router.refresh();
  }

  const columns: TableColumn<ManagedUserRow>[] = [
    {
      key: "name",
      header: "User",
      cell: (u) => (
        <div>
          <p className="font-semibold text-[var(--text-primary)]">{u.name}</p>
          <p className="text-xs text-[var(--text-muted)]">{u.email}</p>
        </div>
      ),
    },
    {
      key: "phone",
      header: "Phone Number",
      cell: (u) => (
        <span className="font-mono text-sm text-[var(--text-secondary)]">
          {u.phoneNumber ?? "—"}
        </span>
      ),
    },
    {
      key: "role",
      header: "Role",
      cell: (u) => (
        <Badge tone={u.role === "super_admin" ? "info" : "neutral"}>
          {ROLE_LABELS[u.role]}
        </Badge>
      ),
    },
    {
      key: "department",
      header: "Department",
      cell: (u) => (
        <span className="text-sm text-[var(--text-secondary)]">
          {u.departmentName ?? "All / Unassigned"}
        </span>
      ),
    },
    {
      key: "status",
      header: "Status",
      cell: (u) => (
        <Badge tone={u.isActive ? "success" : "neutral"}>
          {u.isActive ? "Active" : "Inactive"}
        </Badge>
      ),
    },
    {
      key: "actions",
      header: "Actions",
      className: "text-right",
      cell: (u) =>
        canManage ? (
          <div className="inline-flex items-center gap-1.5">
            <GlassButton size="sm" variant="ghost" onClick={() => openEdit(u)}>
              <Edit3 className="size-3.5" aria-hidden="true" />
              <span>Edit</span>
            </GlassButton>
            <GlassButton
              size="sm"
              variant="secondary"
              onClick={() => handleToggleActive(u)}
            >
              {u.isActive ? "Deactivate" : "Activate"}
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
            Users &amp; Roles
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Create and manage Super Admin, Admin, and Technician accounts with contact and department assignments.
          </p>
        </div>

        {canManage ? (
          <GlassButton variant="primary" onClick={openCreate} className="w-full sm:w-auto">
            <Plus className="size-4" aria-hidden="true" />
            <span>Add User</span>
          </GlassButton>
        ) : null}
      </div>

      <GlassPanel>
        <div className="mb-4 grid gap-3 sm:grid-cols-3">
          <div className="sm:col-span-2">
            <GlassInput
              label="Search users"
              placeholder="Name, phone number, email, or department"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <GlassSelect
            label="Filter by role"
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
          >
            <option value="ALL">All roles</option>
            <option value="super_admin">Super Admin</option>
            <option value="admin">Admin</option>
            <option value="technician">Technician</option>
          </GlassSelect>
        </div>

        <ResponsiveTable
          data={filteredUsers}
          columns={columns}
          getRowKey={(u) => u.id}
          caption="System operator users"
          emptyState={
            <GlassSurface variant="solid" className="p-8 text-center">
              <Users className="mx-auto size-6 text-[var(--text-muted)]" aria-hidden="true" />
              <p className="mt-2 text-sm font-medium text-[var(--text-primary)]">
                No matching users
              </p>
              <p className="mt-1 text-xs text-[var(--text-secondary)]">
                Add a Super Admin, Admin, or Technician account using the button above.
              </p>
            </GlassSurface>
          }
          renderMobileCard={(u) => (
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-semibold text-[var(--text-primary)]">{u.name}</p>
                  <p className="truncate text-xs text-[var(--text-muted)]">{u.email}</p>
                  <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                    {u.phoneNumber ?? "No phone"} · {u.departmentName ?? "Unassigned"}
                  </p>
                </div>
                <Badge tone={u.isActive ? "success" : "neutral"}>
                  {u.isActive ? "Active" : "Inactive"}
                </Badge>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--glass-border)] pt-2.5">
                <Badge tone={u.role === "super_admin" ? "info" : "neutral"}>
                  {ROLE_LABELS[u.role]}
                </Badge>
                {canManage ? (
                  <div className="flex gap-1.5">
                    <GlassButton size="sm" variant="ghost" onClick={() => openEdit(u)}>
                      Edit
                    </GlassButton>
                    <GlassButton
                      size="sm"
                      variant="secondary"
                      onClick={() => handleToggleActive(u)}
                    >
                      {u.isActive ? "Deactivate" : "Activate"}
                    </GlassButton>
                  </div>
                ) : null}
              </div>
            </div>
          )}
        />
      </GlassPanel>

      <GlassDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        title={editing ? `Edit ${editing.name}` : "Create User"}
        description="Assign role and department access for Super Admin, Admin, or Technician."
      >
        <form onSubmit={handleSubmit} noValidate className="space-y-3.5">
          <div className="grid gap-3 sm:grid-cols-2">
            <GlassInput
              label="Full Name"
              required
              placeholder="Dr. / Staff Name"
              value={name}
              error={fieldErrors.name?.[0]}
              onChange={(e) => setName(e.target.value)}
            />
            <GlassInput
              label="Phone Number"
              type="tel"
              required
              placeholder="+91 98765 43210"
              value={phoneNumber}
              error={fieldErrors.phoneNumber?.[0]}
              onChange={(e) => setPhoneNumber(e.target.value)}
            />
          </div>

          <GlassInput
            label="Email Address"
            type="email"
            required
            disabled={Boolean(editing)}
            placeholder="user@institution.edu"
            value={email}
            error={fieldErrors.email?.[0]}
            onChange={(e) => setEmail(e.target.value)}
          />

          <div className="grid gap-3 sm:grid-cols-2">
            <GlassSelect
              label="Role"
              required
              value={role}
              onChange={(e) => setRole(e.target.value as ManagedUserRow["role"])}
            >
              <option value="super_admin">Super Admin</option>
              <option value="admin">Admin</option>
              <option value="technician">Technician</option>
            </GlassSelect>
            <GlassSelect
              label="Department"
              value={departmentId}
              onChange={(e) => setDepartmentId(e.target.value)}
            >
              <option value="">All / No Specific Department</option>
              {departments.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </GlassSelect>
          </div>

          {!editing ? (
            <div className="grid gap-3 sm:grid-cols-2">
              <GlassInput
                label="Username (Optional)"
                placeholder="darshan"
                value={username}
                error={fieldErrors.username?.[0]}
                onChange={(e) => setUsername(e.target.value)}
              />
              <GlassInput
                label="Initial Password"
                type="password"
                required
                placeholder="Minimum 8 characters"
                value={password}
                error={fieldErrors.password?.[0]}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
          ) : null}

          {formError ? (
            <p
              role="alert"
              className="rounded-[var(--radius-sm)] border border-[var(--status-danger-border)] bg-[var(--status-danger-bg)] px-3 py-2 text-xs font-medium text-[var(--status-danger-text)]"
            >
              {formError}
            </p>
          ) : null}

          <div className="flex justify-end gap-2 pt-2">
            <GlassButton variant="ghost" onClick={() => setDialogOpen(false)}>
              Cancel
            </GlassButton>
            <GlassButton type="submit" variant="primary" loading={busy}>
              {editing ? "Save Changes" : "Create User"}
            </GlassButton>
          </div>
        </form>
      </GlassDialog>
    </div>
  );
}

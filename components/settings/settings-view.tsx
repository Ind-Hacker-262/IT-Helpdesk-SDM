"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { LogOut, Plus, UserCog } from "lucide-react";
import { toast } from "sonner";
import {
  createOperatorUserAction,
  toggleOperatorActiveAction,
  updateSystemSettingAction,
} from "@/app/actions/advanced";
import { GlassButton } from "@/components/glass/glass-button";
import { GlassDialog } from "@/components/glass/glass-dialog";
import { GlassInput, GlassSelect } from "@/components/glass/glass-input";
import { GlassPanel } from "@/components/glass/glass-panel";
import { GlassSurface } from "@/components/glass/glass-surface";
import { Badge } from "@/components/ui/badge";
import { signOut } from "@/lib/auth/client";

export interface SettingsViewProps {
  actorName: string;
  actorEmail: string;
  actorRole: string;
  canManageUsers: boolean;
  users: Array<{
    id: string;
    name: string;
    email: string;
    role: "super_admin" | "admin" | "technician";
    isActive: boolean;
    departmentName: string | null;
  }>;
  departments: Array<{ id: string; name: string }>;
  generalSupportRoute: string;
}

export function SettingsView({
  actorName,
  actorEmail,
  actorRole,
  canManageUsers,
  users,
  departments,
  generalSupportRoute,
}: SettingsViewProps) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [userOpen, setUserOpen] = useState(false);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<"super_admin" | "admin" | "technician">("technician");
  const [departmentId, setDepartmentId] = useState("");
  const [supportPath, setSupportPath] = useState(generalSupportRoute);

  async function handleSignOut() {
    await signOut();
    router.push("/login");
    router.refresh();
  }

  async function handleCreateUser(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    const res = await createOperatorUserAction({
      name,
      email,
      password,
      role,
      departmentId: departmentId || null,
    });
    setBusy(false);

    if (!res.ok) {
      toast.error(res.error?.message ?? "Could not create user.");
      return;
    }

    setUserOpen(false);
    setName("");
    setEmail("");
    setPassword("");
    toast.success("Operator account created.");
    router.refresh();
  }

  async function handleToggleUser(id: string, isActive: boolean) {
    const res = await toggleOperatorActiveAction(id, isActive);
    if (!res.ok) {
      toast.error(res.error?.message ?? "Failed to update account status.");
      return;
    }
    toast.success(isActive ? "Account activated." : "Account deactivated.");
    router.refresh();
  }

  async function handleSaveSupportRoute(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    const res = await updateSystemSettingAction("general_support_route", {
      path: supportPath.trim() || null,
    });
    setBusy(false);
    if (!res.ok) {
      toast.error(res.error?.message ?? "Could not save setting.");
      return;
    }
    toast.success("General support fallback setting saved.");
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-[var(--text-primary)] sm:text-2xl">
            Settings &amp; Account
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Session profile, operator accounts, and system configuration.
          </p>
        </div>

        <GlassButton variant="secondary" onClick={handleSignOut}>
          <LogOut className="size-4" aria-hidden="true" />
          <span>Sign Out</span>
        </GlassButton>
      </div>

      <GlassPanel title="Signed-in Profile">
        <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
          <div>
            <p className="font-semibold text-[var(--text-primary)]">{actorName}</p>
            <p className="text-xs text-[var(--text-secondary)]">{actorEmail}</p>
          </div>
          <Badge tone="info">{actorRole}</Badge>
        </div>
      </GlassPanel>

      {canManageUsers ? (
        <>
          <GlassPanel
            title={`Operator Accounts (${users.length})`}
            action={
              <GlassButton size="sm" variant="primary" onClick={() => setUserOpen(true)}>
                <Plus className="size-4" aria-hidden="true" />
                <span>Add Operator</span>
              </GlassButton>
            }
          >
            {users.length === 0 ? (
              <div className="py-4 text-center text-sm text-[var(--text-secondary)]">
                <UserCog className="mx-auto mb-1 size-5 text-[var(--text-muted)]" aria-hidden="true" />
                No operator users loaded.
              </div>
            ) : (
              <div className="space-y-2.5">
                {users.map((u) => (
                  <GlassSurface
                    key={u.id}
                    variant="solid"
                    className="flex flex-wrap items-center justify-between gap-3 p-3.5 text-sm"
                  >
                    <div>
                      <p className="font-semibold">{u.name}</p>
                      <p className="text-xs text-[var(--text-muted)]">
                        {u.email} · {u.role}
                        {u.departmentName ? ` · ${u.departmentName}` : ""}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge tone={u.isActive ? "success" : "neutral"}>
                        {u.isActive ? "Active" : "Inactive"}
                      </Badge>
                      <GlassButton
                        size="sm"
                        variant="ghost"
                        onClick={() => handleToggleUser(u.id, !u.isActive)}
                      >
                        {u.isActive ? "Deactivate" : "Activate"}
                      </GlassButton>
                    </div>
                  </GlassSurface>
                ))}
              </div>
            )}
          </GlassPanel>

          <GlassPanel
            title="QR Fallback Configuration"
            description="Optional general support route shown when a scanned QR code is invalid or revoked."
          >
            <form onSubmit={handleSaveSupportRoute} className="flex flex-col gap-3 sm:flex-row sm:items-end">
              <GlassInput
                label="General Support Route"
                placeholder="/track"
                value={supportPath}
                onChange={(e) => setSupportPath(e.target.value)}
                containerClassName="flex-1"
              />
              <GlassButton type="submit" variant="primary" loading={busy}>
                Save Setting
              </GlassButton>
            </form>
          </GlassPanel>
        </>
      ) : null}

      <GlassDialog open={userOpen} onOpenChange={setUserOpen} title="Add Operator Account">
        <form onSubmit={handleCreateUser} className="space-y-3.5">
          <GlassInput
            label="Full Name"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          <GlassInput
            label="Email Address"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <GlassInput
            label="Initial Password"
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <div className="grid gap-3 sm:grid-cols-2">
            <GlassSelect
              label="Role"
              value={role}
              onChange={(e) =>
                setRole(e.target.value as "super_admin" | "admin" | "technician")
              }
            >
              <option value="technician">Technician</option>
              <option value="admin">Admin</option>
              <option value="super_admin">Super Admin</option>
            </GlassSelect>
            <GlassSelect
              label="Department (Optional)"
              value={departmentId}
              onChange={(e) => setDepartmentId(e.target.value)}
            >
              <option value="">None</option>
              {departments.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </GlassSelect>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <GlassButton variant="ghost" onClick={() => setUserOpen(false)}>
              Cancel
            </GlassButton>
            <GlassButton type="submit" variant="primary" loading={busy}>
              Create Account
            </GlassButton>
          </div>
        </form>
      </GlassDialog>
    </div>
  );
}

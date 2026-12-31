import { GlassPanel } from "@/components/glass/glass-panel";
import { UsersView } from "@/components/users/users-view";
import { getCurrentActor } from "@/lib/auth/session";
import { hasPermission } from "@/permissions";
import { listDepartments } from "@/services/departments";
import { listSystemSettingsAndUsers } from "@/services/settings";

export const dynamic = "force-dynamic";

export default async function UsersPage() {
  const hasDb = Boolean(process.env.DATABASE_URL);
  const actor = await getCurrentActor();
  const canManage = actor ? hasPermission(actor.role, "users:manage") : !hasDb;

  if (hasDb && actor && !hasPermission(actor.role, "users:manage")) {
    return (
      <GlassPanel title="Access Denied">
        <p className="text-sm text-[var(--status-danger-text)]">
          Only Super Administrators can create or manage operator accounts.
        </p>
      </GlassPanel>
    );
  }

  const [departments, systemData] = await Promise.all([
    listDepartments(),
    actor && hasPermission(actor.role, "users:manage")
      ? listSystemSettingsAndUsers(actor)
      : Promise.resolve({ users: [], settings: [] }),
  ]);

  return (
    <UsersView
      users={systemData.users}
      departments={departments.map((d) => ({ id: d.id, name: d.name }))}
      canManage={canManage}
    />
  );
}

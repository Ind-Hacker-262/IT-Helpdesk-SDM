import { SettingsView } from "@/components/settings/settings-view";
import { getCurrentActor } from "@/lib/auth/session";
import { hasPermission } from "@/permissions";
import { listDepartments } from "@/services/departments";
import { listSystemSettingsAndUsers } from "@/services/settings";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const actor = await getCurrentActor();
  const canManageUsers = actor ? hasPermission(actor.role, "users:manage") : false;

  const [departments, systemData] = await Promise.all([
    listDepartments(),
    actor && canManageUsers
      ? listSystemSettingsAndUsers(actor)
      : Promise.resolve({ users: [], settings: [] }),
  ]);

  const supportSetting = systemData.settings.find(
    (s) => s.key === "general_support_route",
  )?.valueJson as { path?: string } | undefined;

  return (
    <SettingsView
      actorName={actor?.name ?? "UI Preview Session"}
      actorEmail={actor?.email ?? "No active database session"}
      actorRole={actor?.role ?? "preview"}
      canManageUsers={canManageUsers}
      users={systemData.users}
      departments={departments.map((d) => ({ id: d.id, name: d.name }))}
      generalSupportRoute={supportSetting?.path ?? ""}
    />
  );
}

import { SettingsView } from "@/components/settings/settings-view";
import { getCurrentActor } from "@/lib/auth/session";
import { hasPermission } from "@/permissions";
import { listSystemSettingsAndUsers } from "@/services/settings";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const actor = await getCurrentActor();
  const canManageUsers = actor ? hasPermission(actor.role, "users:manage") : false;

  const systemData =
    actor && canManageUsers
      ? await listSystemSettingsAndUsers(actor)
      : { users: [], settings: [] };

  const supportSetting = systemData.settings.find(
    (s) => s.key === "general_support_route",
  )?.valueJson as { path?: string } | undefined;

  return (
    <SettingsView
      actorName={actor?.name ?? "UI Preview Session"}
      actorEmail={actor?.email ?? "No active database session"}
      actorRole={actor?.role ?? "preview"}
      canManageUsers={canManageUsers}
      userCount={systemData.users.length}
      generalSupportRoute={supportSetting?.path ?? ""}
    />
  );
}

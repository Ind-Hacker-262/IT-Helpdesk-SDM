import { DevicesView } from "@/components/devices/devices-view";
import { getCurrentActor } from "@/lib/auth/session";
import { hasPermission } from "@/permissions";
import { listDepartments } from "@/services/departments";
import { listDeviceCategories, listDevices } from "@/services/devices";

export const dynamic = "force-dynamic";

export default async function DevicesPage() {
  const [actor, devices, departments, categories] = await Promise.all([
    getCurrentActor(),
    listDevices(),
    listDepartments({ activeOnly: true }),
    listDeviceCategories(),
  ]);

  const canManage = actor ? hasPermission(actor.role, "devices:manage") : false;

  return (
    <DevicesView
      devices={devices}
      departments={departments}
      categories={categories}
      canManage={canManage}
    />
  );
}

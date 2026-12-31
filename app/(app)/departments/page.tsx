import { DepartmentsView } from "@/components/departments/departments-view";
import { getCurrentActor } from "@/lib/auth/session";
import { hasPermission } from "@/permissions";
import { listDepartments } from "@/services/departments";

export const dynamic = "force-dynamic";

export default async function DepartmentsPage() {
  const [actor, departments] = await Promise.all([
    getCurrentActor(),
    listDepartments(),
  ]);

  const canManage = actor ? hasPermission(actor.role, "departments:manage") : false;

  return <DepartmentsView departments={departments} canManage={canManage} />;
}

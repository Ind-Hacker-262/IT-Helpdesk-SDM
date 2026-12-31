import { ReportsView } from "@/components/reports/reports-view";
import { getCurrentActor } from "@/lib/auth/session";
import { listDepartments } from "@/services/departments";
import { queryReportRows } from "@/services/reports";

export const dynamic = "force-dynamic";

export default async function ReportsPage({
  searchParams,
}: {
  searchParams: Promise<{
    from?: string;
    to?: string;
    departmentId?: string;
    status?: string;
    priority?: string;
  }>;
}) {
  const params = await searchParams;
  const [actor, departments] = await Promise.all([
    getCurrentActor(),
    listDepartments(),
  ]);

  const rows = actor
    ? await queryReportRows(actor, {
        from: params.from,
        to: params.to,
        departmentId: params.departmentId,
        status: params.status,
        priority: params.priority,
      })
    : [];

  return (
    <ReportsView
      initialRows={rows}
      departments={departments.map((d) => ({ id: d.id, name: d.name }))}
      initialFilters={{
        from: params.from ?? "",
        to: params.to ?? "",
        departmentId: params.departmentId ?? "",
        status: params.status ?? "ALL",
        priority: params.priority ?? "ALL",
      }}
    />
  );
}

import { DashboardPrototype } from "@/components/dashboard/dashboard-prototype";
import { LiveDashboard } from "@/components/dashboard/live-dashboard";
import { getCurrentActor } from "@/lib/auth/session";
import { getDashboardMetricsForActor } from "@/services/dashboard";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  if (process.env.DATABASE_URL) {
    const actor = await getCurrentActor();
    if (actor) {
      const metrics = await getDashboardMetricsForActor(actor);
      return <LiveDashboard metrics={metrics} />;
    }
  }

  return <DashboardPrototype />;
}

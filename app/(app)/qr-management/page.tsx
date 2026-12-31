import { headers } from "next/headers";
import { QrManagementView } from "@/components/qr/qr-management-view";
import { getCurrentActor } from "@/lib/auth/session";
import { hasPermission } from "@/permissions";
import { listQrRecords } from "@/services/qr";

export const dynamic = "force-dynamic";

export default async function QrManagementPage() {
  const hdrs = await headers();
  const host = hdrs.get("x-forwarded-host") ?? hdrs.get("host");
  const proto = hdrs.get("x-forwarded-proto") ?? "http";
  const baseUrl = host ? `${proto}://${host}` : undefined;

  const [actor, records] = await Promise.all([
    getCurrentActor(),
    listQrRecords(baseUrl),
  ]);

  const canManage = actor ? hasPermission(actor.role, "qr:manage") : false;

  return <QrManagementView records={records} canManage={canManage} />;
}

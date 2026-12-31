import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { requireActor } from "@/lib/auth/session";
import { NotFoundError, toJsonErrorResponse } from "@/lib/errors";
import { assertPermission } from "@/permissions";
import { buildScanUrl, renderQrSvg } from "@/services/qr";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ qrId: string }> },
) {
  try {
    const actor = await requireActor();
    assertPermission(actor.role, "qr:manage");

    const { qrId } = await params;
    const db = getDb();

    const [qr] = await db
      .select({
        id: schema.qrIdentifiers.id,
        qrToken: schema.qrIdentifiers.qrToken,
        publicCode: schema.qrIdentifiers.publicCode,
        assetId: schema.devices.assetId,
      })
      .from(schema.qrIdentifiers)
      .innerJoin(schema.devices, eq(schema.qrIdentifiers.deviceId, schema.devices.id))
      .where(eq(schema.qrIdentifiers.id, qrId))
      .limit(1);

    if (!qr) {
      throw new NotFoundError("QR identifier not found.");
    }

    const origin = new URL(request.url).origin;
    const svg = await renderQrSvg(buildScanUrl(qr.qrToken, origin));
    const safeFilename = `${qr.assetId}-${qr.publicCode}.svg`.replace(/[^A-Za-z0-9._-]/g, "_");

    return new NextResponse(svg, {
      status: 200,
      headers: {
        "Content-Type": "image/svg+xml; charset=utf-8",
        "Content-Disposition": `attachment; filename="${safeFilename}"`,
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (err) {
    return toJsonErrorResponse(err);
  }
}

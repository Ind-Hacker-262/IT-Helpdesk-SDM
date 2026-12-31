import { NextResponse } from "next/server";
import { sql } from "drizzle-orm";
import { getDb } from "@/db";

export const dynamic = "force-dynamic";

export async function GET() {
  const timestamp = new Date().toISOString();

  if (!process.env.DATABASE_URL) {
    return NextResponse.json(
      {
        status: "degraded",
        database: "unconfigured",
        timestamp,
      },
      { status: 503 },
    );
  }

  try {
    const db = getDb();
    await db.execute(sql`SELECT 1`);
    return NextResponse.json(
      {
        status: "ok",
        database: "connected",
        timestamp,
      },
      { status: 200 },
    );
  } catch (err) {
    console.error("[IT-Helpdesk] Health check database failure:", err);
    return NextResponse.json(
      {
        status: "unhealthy",
        database: "unreachable",
        timestamp,
      },
      { status: 503 },
    );
  }
}

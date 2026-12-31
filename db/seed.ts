import crypto from "node:crypto";
import { hashPassword } from "better-auth/crypto";
import { eq } from "drizzle-orm";
import { getDb, schema } from "./index";

try {
  process.loadEnvFile?.();
} catch {
  // .env is optional when variables are provided by the host environment
}

const DEFAULT_CATEGORIES = [
  { slug: "desktop", name: "Desktop" },
  { slug: "laptop", name: "Laptop" },
  { slug: "printer", name: "Printer" },
  { slug: "biometric-device", name: "Biometric Device" },
  { slug: "network-switch", name: "Network Switch" },
  { slug: "router", name: "Router" },
  { slug: "cctv-camera", name: "CCTV Camera" },
  { slug: "nvr", name: "NVR" },
  { slug: "server", name: "Server" },
  { slug: "other", name: "Other IT Equipment" },
];

const DEFAULT_DEPARTMENTS = [
  { code: "IT", name: "Information Technology", description: "Central IT operations and support" },
  { code: "ADMIN", name: "Administration", description: "Institutional administration" },
  { code: "OPD", name: "Outpatient Department", description: "Hospital OPD desks and clinics" },
  { code: "PHARM", name: "Pharmacy", description: "Dispensary and inventory counters" },
  { code: "LIB", name: "Library", description: "Academic library systems" },
  { code: "EXAM", name: "Examination", description: "Examination cell and printing" },
];

async function ensureUser(
  email: string,
  name: string,
  role: "super_admin" | "admin" | "technician",
  password: string,
  departmentId: string | null,
) {
  const db = getDb();
  const existing = await db.query.user?.findFirst?.({
    where: (u, { eq: eqOp }) => eqOp(u.email, email),
  });
  if (existing) return existing.id;

  const [found] = await db.select().from(schema.user).where(eq(schema.user.email, email)).limit(1);
  if (found) return found.id;

  const userId = crypto.randomUUID();
  const passwordHash = await hashPassword(password);

  await db.transaction(async (tx) => {
    await tx.insert(schema.user).values({
      id: userId,
      email,
      name,
      emailVerified: true,
      role,
      departmentId,
      isActive: true,
    });

    await tx.insert(schema.account).values({
      id: crypto.randomUUID(),
      accountId: userId,
      providerId: "credential",
      userId,
      password: passwordHash,
    });
  });

  return userId;
}

async function seed() {
  const db = getDb();

  for (const cat of DEFAULT_CATEGORIES) {
    await db
      .insert(schema.deviceCategories)
      .values({ slug: cat.slug, name: cat.name, isActive: true })
      .onConflictDoNothing({ target: schema.deviceCategories.slug });
  }

  for (const dept of DEFAULT_DEPARTMENTS) {
    await db
      .insert(schema.departments)
      .values({
        code: dept.code,
        name: dept.name,
        description: dept.description,
        isActive: true,
      })
      .onConflictDoNothing({ target: schema.departments.code });
  }

  const [itDept] = await db
    .select()
    .from(schema.departments)
    .where(eq(schema.departments.code, "IT"))
    .limit(1);

  // Default 7-working-day SLA policy (Mon-Fri 09:00-17:00) if no org default exists
  const existingPolicies = await db.select().from(schema.slaPolicies).limit(1);
  if (existingPolicies.length === 0) {
    await db.insert(schema.slaPolicies).values({
      name: "Standard 7 Working Days",
      departmentId: null,
      priority: null,
      responseHours: 4,
      resolutionWorkingDays: 7,
      workStartHhmm: "09:00",
      workEndHhmm: "17:00",
      workingDaysMask: 62,
      warningThresholdPct: 75,
      isActive: true,
    });
  }

  // Only create default demo users when non-production or explicitly requested via SEED_DEMO_USERS=true
  const allowDemoUsers =
    process.env.NODE_ENV !== "production" || process.env.SEED_DEMO_USERS === "true";

  if (allowDemoUsers) {
    const devPassword = process.env.SEED_DEFAULT_PASSWORD ?? "ChangeMe!2026";
    await ensureUser(
      process.env.SEED_SUPERADMIN_EMAIL ?? "superadmin@helpdesk.local",
      "Super Administrator",
      "super_admin",
      devPassword,
      itDept?.id ?? null,
    );
    await ensureUser(
      "admin@helpdesk.local",
      "IT Operations Admin",
      "admin",
      devPassword,
      itDept?.id ?? null,
    );
    await ensureUser(
      "tech@helpdesk.local",
      "IT Support Technician",
      "technician",
      devPassword,
      itDept?.id ?? null,
    );
  }

  console.log("Database seed completed successfully.");
  process.exit(0);
}

seed().catch((err) => {
  console.error("Database seed failed:", err);
  process.exit(1);
});

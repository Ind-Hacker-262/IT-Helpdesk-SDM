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

async function ensureSuperAdmin(
  usernameInput: string,
  email: string,
  name: string,
  password: string,
  departmentId: string | null,
) {
  const db = getDb();
  const normalizedUsername = usernameInput.trim().toLowerCase();

  const [found] = await db
    .select()
    .from(schema.user)
    .where(eq(schema.user.username, normalizedUsername))
    .limit(1);
  if (found) return found.id;

  const userId = crypto.randomUUID();
  const passwordHash = await hashPassword(password);

  await db.transaction(async (tx) => {
    await tx.insert(schema.user).values({
      id: userId,
      email,
      name,
      username: normalizedUsername,
      displayUsername: usernameInput.trim(),
      emailVerified: true,
      role: "super_admin",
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

  const adminPassword = process.env.SEED_SUPERADMIN_PASSWORD;
  if (adminPassword) {
    const adminUsername = process.env.SEED_SUPERADMIN_USERNAME ?? "Darshan";
    const adminEmail =
      process.env.SEED_SUPERADMIN_EMAIL ?? "darshan@sdm-helpdesk.local";
    await ensureSuperAdmin(
      adminUsername,
      adminEmail,
      adminUsername,
      adminPassword,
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

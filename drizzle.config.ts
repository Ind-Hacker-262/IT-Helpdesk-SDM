import { defineConfig } from "drizzle-kit";

try {
  process.loadEnvFile?.();
} catch {
  // Optional .env file
}

export default defineConfig({
  schema: "./db/schema.ts",
  out: "./drizzle",
  dialect: "postgresql",
  dbCredentials: {
    url: process.env.DATABASE_URL ?? "postgresql://postgres:postgres@localhost:5432/it_helpdesk",
  },
  strict: true,
  verbose: true,
});

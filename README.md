# IT Helpdesk & QR Asset Ticketing Platform

A production-quality QR-based IT Helpdesk and Asset Ticketing System built for hospitals and educational institutions using Next.js App Router, React 19, TypeScript, Tailwind CSS v4, Drizzle ORM, PostgreSQL, and Better Auth.

## Core Capabilities

- **QR Asset Registry & Fallback**: Register IT devices with configurable categories and departments, generate opaque scan URLs (`/scan/[qrCode]`), print sticker sheets, download SVGs, and revoke/regenerate identifiers. Inactive or retired devices block direct device tickets and offer an active-department general complaint fallback.
- **Multi-Item Ticketing**: Staff submit one main ticket (`TKT-YYYY-000001` via concurrency-safe `ticket_sequences`) containing multiple independent complaint items, each supporting separate technician assignments, priorities, work notes (`internal` / `public`), and status timelines.
- **Role-Based Operations**: Server-enforced RBAC for **Super Admin**, **Admin**, **Technician**, and **Staff** (passwordless QR submission + constant-time hashed private tracking codes at `/track/[ticketNumber]`).
- **Working-Day SLA & Escalations**: Business-hours and institutional-holiday SLA calculation (`addWorkingHours`, `addWorkingDays`), authorized SLA extensions, manual escalations, and overdue escalation sweeps that preserve underlying work status.
- **Dashboards, Notifications, Audit & Exports**: Database-backed operational dashboards, in-app notification inbox, immutable audit log viewer, and filtered Excel (`.xlsx`) and PDF (`.pdf`) report exports.

## Project Structure

```text
app/
  (app)/                 # Authenticated operations shell & module routes
  api/                   # Auth, health probe, QR SVG export, report XLSX/PDF export
  login/                 # Operator sign-in
  scan/[qrCode]/         # QR landing & multi-item complaint submission
  track/[ticketNumber]/  # Token-protected staff ticket tracker & confirm/reopen
components/
  glass/                 # Liquid Glass UI primitives & animated ambient backdrop
  ui/                    # Accessible badges & responsive table/card wrappers
  ...                    # Domain client views
db/
  schema.ts              # 22-table normalized PostgreSQL schema
  seed.ts                # Idempotent categories, departments, SLA, & dev users seed
drizzle/                 # Generated SQL migrations
lib/                     # Auth, errors, security tokens, rate limiting, SLA calculator
permissions/             # Server-enforced RBAC matrix & ticket status transitions
services/                # Server-side domain logic (tickets, SLA, QR, reports, audit)
tests/
  unit/                  # Vitest unit & domain logic tests
  e2e/                   # Playwright responsive, accessibility, & security tests
validation/              # Shared Zod v4 schemas
```

## Local Development

1. **Install dependencies**:
   ```bash
   npm install
   ```
2. **Configure environment**:
   Copy `.env.example` to `.env` and set your PostgreSQL connection string and auth secrets:
   ```bash
   cp .env.example .env
   ```
   Required variables:
   - `DATABASE_URL` — PostgreSQL connection string (local Postgres or Neon/Supabase).
   - `BETTER_AUTH_SECRET` — 32+ character cryptographic random secret (`openssl rand -base64 32`).
   - `BETTER_AUTH_URL` — Base URL (e.g. `http://localhost:3000` locally, `https://your-app.vercel.app` in production).
   - `NEXT_PUBLIC_APP_URL` — Public origin used when generating QR sticker scan URLs.
3. **Apply migrations and seed baseline data**:
   ```bash
   npm run db:migrate
   npm run db:seed
   ```
   *Note*: Default demo operator accounts (`superadmin@helpdesk.local`, `admin@helpdesk.local`, `tech@helpdesk.local`) are seeded only in non-production environments unless `SEED_DEMO_USERS=true` is explicitly set. Change `SEED_DEFAULT_PASSWORD` or create production users via Super Admin settings.
4. **Start development server**:
   ```bash
   npm run dev
   ```

## Verification Commands

```bash
npm run typecheck   # Strict TypeScript verification
npm run lint        # ESLint Next.js & React 19 checks
npm run test:unit   # Vitest unit test suite
npm run build       # Production Next.js Turbopack build
npm run test:e2e    # Playwright responsive, keyboard, reduced-motion, & security tests
```

## Deploying to Vercel + Managed PostgreSQL

1. **Push repository to GitHub**:
   ```bash
   git remote add origin https://github.com/<your-org>/<your-repo>.git
   git push -u origin main
   ```
2. **Provision Managed PostgreSQL**:
   - Create a PostgreSQL database (for example, **Neon Postgres** via the Vercel Marketplace, or Supabase Postgres).
   - Copy the pooled/direct PostgreSQL `DATABASE_URL` connection string.
3. **Create Vercel Project**:
   - Import the GitHub repository in Vercel (`Framework Preset: Next.js`).
   - Configure **Environment Variables** in Vercel for Production and Preview:
     - `DATABASE_URL`
     - `BETTER_AUTH_SECRET`
     - `BETTER_AUTH_URL` (your production `https://...` domain)
     - `NEXT_PUBLIC_APP_URL` (your production `https://...` domain)
4. **Run Production Migrations**:
   Against your production `DATABASE_URL` (either via a CI migration step or locally with production `.env` pulled safely):
   ```bash
   npx drizzle-kit migrate
   ```
5. **Health Check & Monitoring**:
   - Verify deployment health at `GET /api/health` (`200 { status: "ok", database: "connected" }`).
   - Check Vercel Runtime Logs for `[IT-Helpdesk]` structured server error records.
6. **Rollback Procedure**:
   - Instant deployment rollback via Vercel Dashboard (**Deployments → Promote / Instant Rollback**) or Vercel CLI (`vercel rollback <deployment-url>`).
   - Never run destructive `DROP` migrations on live tables without first taking a database snapshot.

## Database Backup & Restore

Use your managed Postgres provider's point-in-time recovery (PITR) plus scheduled logical backups via `pg_dump`:

```bash
# Backup
pg_dump "$DATABASE_URL" --format=custom --no-owner --file="helpdesk-$(date +%Y%m%d).dump"

# Restore into target database
pg_restore --clean --if-exists --no-owner --dbname="$DATABASE_URL" helpdesk-YYYYMMDD.dump
```

## Known Shortcuts & Production Notes

- **Rate Limiting**: [lib/security/rate-limit.ts](lib/security/rate-limit.ts) uses an in-memory per-instance sliding window. For high-volume multi-region serverless traffic on Vercel, upgrade to Upstash Redis (`@upstash/ratelimit`).
- **Scheduled Escalation Sweep**: Overdue escalations can currently be triggered manually in `/sla` (`Run Overdue Sweep`). To automate periodic sweeps on Vercel, connect a scheduled trigger (such as Vercel Schedules / Cron calling an authenticated internal endpoint).

"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import * as Dialog from "@radix-ui/react-dialog";
import {
  Activity,
  Bell,
  Building2,
  Clock,
  FileBarChart2,
  LayoutDashboard,
  LogOut,
  Menu,
  MonitorSmartphone,
  QrCode,
  ScrollText,
  Settings,
  Ticket,
  UserCog,
  Users,
  X,
} from "lucide-react";
import { DeveloperFooter } from "@/components/brand/developer-footer";
import { signOut } from "@/lib/auth/client";
import { cn } from "@/lib/utils";
import { GlassPopover } from "./glass-popover";
import { ThemeToggle } from "./theme-toggle";

export type NavIconKey =
  | "dashboard"
  | "tickets"
  | "departments"
  | "devices"
  | "qr"
  | "technicians"
  | "users"
  | "sla"
  | "reports"
  | "notifications"
  | "audit"
  | "settings";

export interface NavItem {
  href: string;
  label: string;
  icon: NavIconKey;
}

const iconMap: Record<NavIconKey, typeof LayoutDashboard> = {
  dashboard: LayoutDashboard,
  tickets: Ticket,
  departments: Building2,
  devices: MonitorSmartphone,
  qr: QrCode,
  technicians: UserCog,
  users: Users,
  sla: Clock,
  reports: FileBarChart2,
  notifications: Bell,
  audit: ScrollText,
  settings: Settings,
};

export interface GlassNavigationProps {
  items: NavItem[];
  workspaceTitle: string;
  userLabel: string;
  unreadNotifications?: number;
  children: ReactNode;
}

const READY_ROUTES = new Set([
  "/dashboard",
  "/tickets",
  "/departments",
  "/devices",
  "/qr-management",
  "/technicians",
  "/technician/queue",
  "/users",
  "/sla",
  "/reports",
  "/notifications",
  "/audit-logs",
  "/settings",
]);

function shortMobileLabel(label: string): string {
  if (label === "Dashboard") return "Home";
  if (label === "Departments") return "Depts";
  if (label === "My Queue") return "Queue";
  if (label === "Assigned Tickets") return "Tickets";
  return label.split(" ")[0] ?? label;
}

function NavList({
  items,
  pathname,
  onNavigate,
}: {
  items: NavItem[];
  pathname: string;
  onNavigate?: () => void;
}) {
  return (
    <nav aria-label="Primary navigation" className="flex flex-col gap-1">
      {items.map((item) => {
        const Icon = iconMap[item.icon];
        const active =
          pathname === item.href ||
          (item.href !== "/dashboard" && pathname.startsWith(`${item.href}/`));

        return (
          <Link
            key={item.href}
            href={item.href}
            prefetch={READY_ROUTES.has(item.href) ? undefined : false}
            onClick={onNavigate}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex min-h-11 w-full items-center gap-3 rounded-[var(--radius-sm)] px-3 py-2.5 text-sm font-medium transition-colors duration-150",
              active
                ? "glass-surface text-[var(--accent-primary)]"
                : "text-[var(--text-secondary)] hover:bg-[var(--glass-bg-subtle)] hover:text-[var(--text-primary)]",
            )}
          >
            <Icon className="size-4 shrink-0" aria-hidden="true" />
            <span className="truncate">{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}

/** Responsive Liquid Glass shell with persistent desktop rail and accessible mobile drawer. */
export function GlassNavigation({
  items,
  workspaceTitle,
  userLabel,
  unreadNotifications = 0,
  children,
}: GlassNavigationProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  async function handleLogout() {
    setSigningOut(true);
    try {
      await signOut();
    } finally {
      setMobileOpen(false);
      router.push("/login");
      router.refresh();
      setSigningOut(false);
    }
  }

  return (
    <div className="min-h-dvh w-full overflow-x-clip">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 flex-col border-r border-[var(--glass-border)] bg-[var(--glass-bg)] backdrop-blur-md lg:flex">
        <div className="flex h-16 items-center gap-2.5 border-b border-[var(--glass-border)] px-4">
          <span className="inline-flex size-8 items-center justify-center rounded-[var(--radius-sm)] bg-[var(--accent-primary)] text-[var(--accent-primary-text)]">
            <Activity className="size-4" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold tracking-tight text-[var(--text-primary)]">
              SDM IT Helpdesk
            </p>
            <p className="truncate text-xs text-[var(--text-muted)]">{workspaceTitle}</p>
          </div>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-3 py-4">
          <NavList items={items} pathname={pathname} />
        </div>

        <div className="shrink-0 space-y-2.5 border-t border-[var(--glass-border)] p-3">
          <div className="px-1">
            <p className="truncate text-xs font-medium text-[var(--text-primary)]">{userLabel}</p>
            <p className="truncate text-xs text-[var(--text-muted)]">
              {workspaceTitle}
            </p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            disabled={signingOut}
            className="flex min-h-10 w-full items-center justify-center gap-2 rounded-[var(--radius-sm)] border border-[var(--status-danger-border)] bg-[var(--status-danger-bg)] px-3 text-xs font-semibold text-[var(--status-danger-text)] transition hover:brightness-95 disabled:opacity-60 cursor-pointer"
          >
            <LogOut className="size-3.5 shrink-0" aria-hidden="true" />
            <span>{signingOut ? "Logging out..." : "Logout"}</span>
          </button>
        </div>
      </aside>

      {/* Main area */}
      <div className="flex min-h-dvh flex-col lg:pl-60">
        <header className="sticky top-0 z-20 flex h-14 items-center justify-between gap-2 border-b border-[var(--glass-border)] bg-[var(--glass-bg)] px-3 backdrop-blur-md sm:h-16 sm:gap-3 sm:px-6">
          <div className="flex min-w-0 flex-1 items-center gap-2.5">
            <Dialog.Root open={mobileOpen} onOpenChange={setMobileOpen}>
              <Dialog.Trigger asChild>
                <button
                  type="button"
                  aria-label="Open navigation menu"
                  className="inline-flex size-10 shrink-0 items-center justify-center rounded-[var(--radius-sm)] border border-[var(--glass-border)] bg-[var(--glass-bg-solid)] text-[var(--text-primary)] lg:hidden cursor-pointer"
                >
                  <Menu className="size-5" aria-hidden="true" />
                </button>
              </Dialog.Trigger>
              <Dialog.Portal>
                <Dialog.Overlay className="fixed inset-0 z-40 bg-slate-950/45 backdrop-blur-xs lg:hidden" />
                <Dialog.Content className="glass-surface-elevated fixed inset-y-0 left-0 z-50 flex h-dvh w-[min(19rem,86vw)] flex-col border-r border-[var(--glass-border-strong)] p-0 lg:hidden">
                  <div className="flex shrink-0 items-center justify-between gap-3 border-b border-[var(--glass-border)] px-4 py-3.5">
                    <div className="min-w-0">
                      <Dialog.Title className="truncate text-sm font-semibold text-[var(--text-primary)]">
                        SDM IT Helpdesk
                      </Dialog.Title>
                      <Dialog.Description className="truncate text-xs text-[var(--text-muted)]">
                        {workspaceTitle}
                      </Dialog.Description>
                    </div>
                    <Dialog.Close asChild>
                      <button
                        type="button"
                        aria-label="Close navigation menu"
                        className="inline-flex size-10 shrink-0 items-center justify-center rounded-[var(--radius-sm)] text-[var(--text-secondary)] hover:bg-[var(--glass-bg-subtle)] cursor-pointer"
                      >
                        <X className="size-5" aria-hidden="true" />
                      </button>
                    </Dialog.Close>
                  </div>
                  <div className="min-h-0 flex-1 overflow-y-auto px-3 py-3">
                    <NavList
                      items={items}
                      pathname={pathname}
                      onNavigate={() => setMobileOpen(false)}
                    />
                  </div>
                  <div
                    className="shrink-0 space-y-2.5 border-t border-[var(--glass-border)] px-3 py-3"
                    style={{ paddingBottom: "max(0.75rem, env(safe-area-inset-bottom))" }}
                  >
                    <p className="truncate px-1 text-xs font-medium text-[var(--text-primary)]">
                      {userLabel}
                    </p>
                    <div className="flex items-center gap-2">
                      <Link
                        href="/"
                        onClick={() => setMobileOpen(false)}
                        className="glass-surface inline-flex min-h-10 flex-1 items-center justify-center rounded-[var(--radius-sm)] px-3 text-xs font-medium text-[var(--text-primary)]"
                      >
                        Staff Portal
                      </Link>
                      <button
                        type="button"
                        onClick={handleLogout}
                        disabled={signingOut}
                        className="inline-flex min-h-10 flex-1 items-center justify-center gap-1.5 rounded-[var(--radius-sm)] border border-[var(--status-danger-border)] bg-[var(--status-danger-bg)] px-3 text-xs font-semibold text-[var(--status-danger-text)] transition hover:brightness-95 disabled:opacity-60 cursor-pointer"
                      >
                        <LogOut className="size-3.5 shrink-0" aria-hidden="true" />
                        <span>{signingOut ? "Logging out..." : "Logout"}</span>
                      </button>
                    </div>
                  </div>
                </Dialog.Content>
              </Dialog.Portal>
            </Dialog.Root>

            <span className="min-w-0 truncate text-sm font-medium text-[var(--text-secondary)]">
              {workspaceTitle}
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <GlassPopover
              trigger={
                <button
                  type="button"
                  aria-label="Notifications"
                  className="glass-btn-motion glass-surface relative inline-flex size-10 items-center justify-center rounded-full text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  <Bell className="size-4" aria-hidden="true" />
                  {unreadNotifications > 0 ? (
                    <span className="absolute -top-0.5 -right-0.5 inline-flex min-w-4 items-center justify-center rounded-full bg-[var(--accent-primary)] px-1 text-[10px] font-semibold text-white">
                      {unreadNotifications}
                    </span>
                  ) : null}
                </button>
              }
            >
              <div className="space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  Notifications
                </p>
                <p className="text-sm text-[var(--text-secondary)]">
                  {unreadNotifications > 0
                    ? `You have ${unreadNotifications} unread notification(s).`
                    : "No unread notifications."}
                </p>
                <Link
                  href="/notifications"
                  className="inline-block text-xs font-medium text-[var(--accent-primary)] hover:underline"
                >
                  Open Notification Inbox
                </Link>
              </div>
            </GlassPopover>

            <ThemeToggle />

            <Link
              href="/"
              className="glass-btn-motion glass-surface hidden min-h-10 items-center rounded-full px-4 text-xs font-medium text-[var(--text-primary)] sm:inline-flex"
            >
              Staff Portal
            </Link>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-5 pb-24 sm:px-6 sm:py-6 lg:pb-6">
          {children}
        </main>
        <DeveloperFooter className="pb-24 lg:pb-4" />
      </div>

      {/* Mobile thumb-friendly bottom frosted dock */}
      <nav
        aria-label="Mobile quick navigation"
        className="glass-surface-elevated fixed inset-x-2 z-30 grid grid-cols-5 items-stretch gap-1 rounded-[var(--radius-lg)] p-1.5 lg:hidden print:hidden"
        style={{ bottom: "max(0.5rem, env(safe-area-inset-bottom))" }}
      >
        {items.slice(0, 4).map((item) => {
          const Icon = iconMap[item.icon];
          const active =
            pathname === item.href ||
            (item.href !== "/dashboard" && pathname.startsWith(`${item.href}/`));
          return (
            <Link
              key={item.href}
              href={item.href}
              prefetch={READY_ROUTES.has(item.href) ? undefined : false}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex min-h-12 flex-col items-center justify-center gap-0.5 rounded-[var(--radius-md)] px-1 py-1.5 text-[11px] leading-tight font-medium transition-colors",
                active
                  ? "bg-[var(--accent-primary-soft)] text-[var(--accent-primary)]"
                  : "text-[var(--text-secondary)] active:bg-[var(--glass-bg-subtle)]",
              )}
            >
              <Icon className="size-4 shrink-0" aria-hidden="true" />
              <span className="max-w-full truncate">
                {shortMobileLabel(item.label)}
              </span>
            </Link>
          );
        })}
        <button
          type="button"
          onClick={() => setMobileOpen(true)}
          aria-label="More navigation links"
          className="flex min-h-12 flex-col items-center justify-center gap-0.5 rounded-[var(--radius-md)] px-1 py-1.5 text-[11px] leading-tight font-medium text-[var(--text-secondary)] active:bg-[var(--glass-bg-subtle)] cursor-pointer"
        >
          <Menu className="size-4 shrink-0" aria-hidden="true" />
          <span>Menu</span>
        </button>
      </nav>
    </div>
  );
}

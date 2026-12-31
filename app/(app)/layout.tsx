import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { GlassNavigation, type NavItem } from "@/components/glass/glass-navigation";
import { getCurrentActor } from "@/lib/auth/session";
import type { UserRole } from "@/permissions";
import { countUnreadNotifications } from "@/services/notifications";

export const dynamic = "force-dynamic";

function getNavItemsForRole(role: UserRole | null): NavItem[] {
  if (role === "technician") {
    return [
      { href: "/dashboard", label: "Dashboard", icon: "dashboard" },
      { href: "/technician/queue", label: "My Queue", icon: "tickets" },
      { href: "/tickets", label: "Assigned Tickets", icon: "tickets" },
      { href: "/devices", label: "Devices", icon: "devices" },
      { href: "/departments", label: "Departments", icon: "departments" },
      { href: "/notifications", label: "Notifications", icon: "notifications" },
      { href: "/settings", label: "Profile", icon: "settings" },
    ];
  }

  const adminItems: NavItem[] = [
    { href: "/dashboard", label: "Dashboard", icon: "dashboard" },
    { href: "/tickets", label: "Tickets", icon: "tickets" },
    { href: "/departments", label: "Departments", icon: "departments" },
    { href: "/devices", label: "Devices", icon: "devices" },
    { href: "/qr-management", label: "QR Management", icon: "qr" },
    { href: "/technicians", label: "Technicians", icon: "technicians" },
    ...(role === "super_admin" || role === null
      ? [{ href: "/users", label: "Users", icon: "users" as const }]
      : []),
    { href: "/sla", label: "SLA & Escalations", icon: "sla" },
    { href: "/reports", label: "Reports", icon: "reports" },
    { href: "/notifications", label: "Notifications", icon: "notifications" },
    { href: "/audit-logs", label: "Audit Logs", icon: "audit" },
    { href: "/settings", label: "Settings", icon: "settings" },
  ];

  return adminItems;
}

export default async function AppShellLayout({ children }: { children: ReactNode }) {
  const hasDb = Boolean(process.env.DATABASE_URL);
  const actor = await getCurrentActor();

  if (hasDb && !actor) {
    redirect("/login");
  }

  const navItems = getNavItemsForRole(actor?.role ?? null);
  const workspaceTitle =
    actor?.role === "super_admin"
      ? "Organization Console"
      : actor?.role === "technician"
        ? "Technician Workspace"
        : "Operations Console";
  const userLabel = actor ? `${actor.name} (${actor.role})` : "UI Preview (No DB)";

  const unreadCount = actor ? await countUnreadNotifications(actor.id) : 0;

  return (
    <GlassNavigation
      items={navItems}
      workspaceTitle={workspaceTitle}
      userLabel={userLabel}
      unreadNotifications={unreadCount}
    >
      {children}
    </GlassNavigation>
  );
}

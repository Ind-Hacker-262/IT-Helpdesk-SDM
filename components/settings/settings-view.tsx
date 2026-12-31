"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LogOut, Users } from "lucide-react";
import { toast } from "sonner";
import { updateSystemSettingAction } from "@/app/actions/advanced";
import { GlassButton } from "@/components/glass/glass-button";
import { GlassInput } from "@/components/glass/glass-input";
import { GlassPanel } from "@/components/glass/glass-panel";
import { Badge } from "@/components/ui/badge";
import { signOut } from "@/lib/auth/client";

export interface SettingsViewProps {
  actorName: string;
  actorEmail: string;
  actorRole: string;
  canManageUsers: boolean;
  userCount: number;
  generalSupportRoute: string;
}

export function SettingsView({
  actorName,
  actorEmail,
  actorRole,
  canManageUsers,
  userCount,
  generalSupportRoute,
}: SettingsViewProps) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [supportPath, setSupportPath] = useState(generalSupportRoute);

  async function handleSignOut() {
    await signOut();
    router.push("/login");
    router.refresh();
  }

  async function handleSaveSupportRoute(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    const res = await updateSystemSettingAction("general_support_route", {
      path: supportPath.trim() || null,
    });
    setBusy(false);
    if (!res.ok) {
      toast.error(res.error?.message ?? "Could not save setting.");
      return;
    }
    toast.success("General support fallback setting saved.");
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-[var(--text-primary)] sm:text-2xl">
            Settings &amp; Account
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Session profile and system configuration.
          </p>
        </div>

        <GlassButton variant="secondary" onClick={handleSignOut}>
          <LogOut className="size-4" aria-hidden="true" />
          <span>Sign Out</span>
        </GlassButton>
      </div>

      <GlassPanel title="Signed-in Profile">
        <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
          <div>
            <p className="font-semibold text-[var(--text-primary)]">{actorName}</p>
            <p className="text-xs text-[var(--text-secondary)]">{actorEmail}</p>
          </div>
          <Badge tone="info">{actorRole}</Badge>
        </div>
      </GlassPanel>

      {canManageUsers ? (
        <>
          <GlassPanel
            title="User & Role Management"
            description="Create Super Admin, Admin, and Technician accounts with phone numbers and department assignments."
            action={
              <Link
                href="/users"
                className="inline-flex min-h-10 items-center gap-2 rounded-[var(--radius-sm)] bg-[var(--accent-primary)] px-4 text-sm font-medium text-[var(--accent-primary-text)] hover:bg-[var(--accent-primary-hover)]"
              >
                <Users className="size-4" aria-hidden="true" />
                <span>Manage Users ({userCount})</span>
              </Link>
            }
          >
            <p className="text-sm text-[var(--text-secondary)]">
              Manage operator directory, contact numbers, department assignments, and active statuses in the Users section.
            </p>
          </GlassPanel>

          <GlassPanel
            title="QR Fallback Configuration"
            description="Optional general support route shown when a scanned QR code is invalid or revoked."
          >
            <form
              onSubmit={handleSaveSupportRoute}
              className="flex flex-col gap-3 sm:flex-row sm:items-end"
            >
              <GlassInput
                label="General Support Route"
                placeholder="/track"
                value={supportPath}
                onChange={(e) => setSupportPath(e.target.value)}
                containerClassName="flex-1"
              />
              <GlassButton type="submit" variant="primary" loading={busy}>
                Save Setting
              </GlassButton>
            </form>
          </GlassPanel>
        </>
      ) : null}
    </div>
  );
}

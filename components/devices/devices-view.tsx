"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { MonitorSmartphone, Plus, Tag } from "lucide-react";
import { toast } from "sonner";
import {
  createDeviceAction,
  createDeviceCategoryAction,
  updateDeviceStatusAction,
} from "@/app/actions/devices";
import { GlassButton } from "@/components/glass/glass-button";
import { GlassDialog } from "@/components/glass/glass-dialog";
import { GlassInput, GlassSelect } from "@/components/glass/glass-input";
import { GlassPanel } from "@/components/glass/glass-panel";
import { GlassSurface } from "@/components/glass/glass-surface";
import { Badge } from "@/components/ui/badge";
import { ResponsiveTable, type TableColumn } from "@/components/ui/table";

export interface DeviceRow {
  id: string;
  assetId: string;
  name: string;
  status: "active" | "inactive" | "retired";
  departmentName: string;
  categoryName: string;
  building: string | null;
  floor: string | null;
  room: string | null;
}

export function DevicesView({
  devices,
  departments,
  categories,
  canManage,
}: {
  devices: DeviceRow[];
  departments: Array<{ id: string; name: string; isActive: boolean }>;
  categories: Array<{ id: string; name: string }>;
  canManage: boolean;
}) {
  const router = useRouter();
  const [registerOpen, setRegisterOpen] = useState(false);
  const [catOpen, setCatOpen] = useState(false);
  const [catName, setCatName] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | undefined>(undefined);

  const [assetId, setAssetId] = useState("");
  const [name, setName] = useState("");
  const [categoryId, setCategoryId] = useState(categories[0]?.id ?? "");
  const [departmentId, setDepartmentId] = useState(departments[0]?.id ?? "");
  const [building, setBuilding] = useState("");
  const [room, setRoom] = useState("");
  const [serialNumber, setSerialNumber] = useState("");
  const [ipAddress, setIpAddress] = useState("");

  async function handleRegister(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(undefined);
    setPending(true);
    const res = await createDeviceAction({
      assetId,
      name,
      categoryId,
      departmentId,
      building,
      room,
      serialNumber,
      ipAddress,
      status: "active",
    });
    setPending(false);

    if (!res.ok) {
      setError(res.error?.message ?? "Could not register device.");
      return;
    }

    setRegisterOpen(false);
    setAssetId("");
    setName("");
    setBuilding("");
    setRoom("");
    setSerialNumber("");
    setIpAddress("");
    toast.success("Device registered.");
    router.refresh();
  }

  async function handleCreateCategory(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    const res = await createDeviceCategoryAction({ name: catName, isActive: true });
    setPending(false);
    if (!res.ok) {
      toast.error(res.error?.message ?? "Could not add category.");
      return;
    }
    setCatName("");
    setCatOpen(false);
    toast.success("Category added.");
    router.refresh();
  }

  async function handleStatusChange(
    deviceId: string,
    status: "active" | "inactive" | "retired",
  ) {
    const res = await updateDeviceStatusAction(deviceId, status);
    if (!res.ok) {
      toast.error(res.error?.message ?? "Could not update device status.");
      return;
    }
    toast.success(`Device marked ${status}.`);
    router.refresh();
  }

  const columns: TableColumn<DeviceRow>[] = [
    {
      key: "assetId",
      header: "Asset ID",
      cell: (r) => (
        <Link
          href={`/devices/${r.id}`}
          className="font-mono font-semibold text-[var(--accent-primary)] hover:underline"
        >
          {r.assetId}
        </Link>
      ),
    },
    {
      key: "name",
      header: "Device",
      cell: (r) => (
        <div>
          <p className="font-medium">{r.name}</p>
          <p className="text-xs text-[var(--text-muted)]">{r.categoryName}</p>
        </div>
      ),
    },
    {
      key: "dept",
      header: "Department & Location",
      cell: (r) => (
        <div>
          <p>{r.departmentName}</p>
          <p className="text-xs text-[var(--text-muted)]">
            {[r.building, r.floor, r.room].filter(Boolean).join(" · ") || "Location unset"}
          </p>
        </div>
      ),
    },
    {
      key: "status",
      header: "Status",
      cell: (r) => (
        <Badge
          tone={
            r.status === "active"
              ? "success"
              : r.status === "inactive"
                ? "warning"
                : "neutral"
          }
        >
          {r.status}
        </Badge>
      ),
    },
    {
      key: "actions",
      header: "Actions",
      className: "text-right",
      cell: (r) =>
        canManage ? (
          <div className="inline-flex gap-1.5">
            {r.status !== "active" ? (
              <GlassButton
                size="sm"
                variant="secondary"
                onClick={() => handleStatusChange(r.id, "active")}
              >
                Activate
              </GlassButton>
            ) : (
              <GlassButton
                size="sm"
                variant="ghost"
                onClick={() => handleStatusChange(r.id, "inactive")}
              >
                Deactivate
              </GlassButton>
            )}
          </div>
        ) : null,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-[var(--text-primary)] sm:text-2xl">
            Devices &amp; IT Assets
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Register hardware assets with required baseline fields and optional metadata.
          </p>
        </div>

        {canManage ? (
          <div className="flex flex-wrap gap-2">
            <GlassButton variant="secondary" onClick={() => setCatOpen(true)}>
              <Tag className="size-4" aria-hidden="true" />
              <span>Add Category</span>
            </GlassButton>
            <GlassButton variant="primary" onClick={() => setRegisterOpen(true)}>
              <Plus className="size-4" aria-hidden="true" />
              <span>Register Device</span>
            </GlassButton>
          </div>
        ) : null}
      </div>

      <GlassPanel>
        <ResponsiveTable
          data={devices}
          columns={columns}
          getRowKey={(r) => r.id}
          caption="Registered IT assets"
          emptyState={
            <GlassSurface variant="solid" className="p-8 text-center">
              <MonitorSmartphone className="mx-auto size-6 text-[var(--text-muted)]" aria-hidden="true" />
              <p className="mt-2 text-sm font-medium text-[var(--text-primary)]">
                No devices registered
              </p>
              <p className="mt-1 text-xs text-[var(--text-secondary)]">
                Register IT equipment to generate QR asset stickers and accept device-linked complaints.
              </p>
            </GlassSurface>
          }
          renderMobileCard={(r) => (
            <div className="space-y-2.5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <Link
                    href={`/devices/${r.id}`}
                    className="font-mono text-sm font-semibold text-[var(--accent-primary)] hover:underline"
                  >
                    {r.assetId}
                  </Link>
                  <p className="text-sm font-medium">{r.name}</p>
                  <p className="text-xs text-[var(--text-muted)]">
                    {r.departmentName} · {r.categoryName}
                  </p>
                </div>
                <Badge tone={r.status === "active" ? "success" : "warning"}>
                  {r.status}
                </Badge>
              </div>
            </div>
          )}
        />
      </GlassPanel>

      <GlassDialog
        open={registerOpen}
        onOpenChange={setRegisterOpen}
        title="Register Device"
        description="Only Asset ID, Device Name, Category, and Department are required initially."
      >
        <form onSubmit={handleRegister} noValidate className="space-y-3.5">
          <div className="grid gap-3 sm:grid-cols-2">
            <GlassInput
              label="Asset ID"
              required
              placeholder="AST-OPD-001"
              value={assetId}
              onChange={(e) => setAssetId(e.target.value)}
            />
            <GlassInput
              label="Device Name"
              required
              placeholder="Reception Workstation 1"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <GlassSelect
              label="Category"
              required
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
            >
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </GlassSelect>
            <GlassSelect
              label="Department"
              required
              value={departmentId}
              onChange={(e) => setDepartmentId(e.target.value)}
            >
              {departments.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </GlassSelect>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <GlassInput
              label="Building (Optional)"
              value={building}
              onChange={(e) => setBuilding(e.target.value)}
            />
            <GlassInput
              label="Room (Optional)"
              value={room}
              onChange={(e) => setRoom(e.target.value)}
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <GlassInput
              label="Serial Number (Optional)"
              value={serialNumber}
              onChange={(e) => setSerialNumber(e.target.value)}
            />
            <GlassInput
              label="IP Address (Optional)"
              value={ipAddress}
              onChange={(e) => setIpAddress(e.target.value)}
            />
          </div>
          {error ? (
            <p role="alert" className="text-xs font-medium text-[var(--status-danger-text)]">
              {error}
            </p>
          ) : null}
          <div className="flex justify-end gap-2 pt-2">
            <GlassButton variant="ghost" onClick={() => setRegisterOpen(false)}>
              Cancel
            </GlassButton>
            <GlassButton type="submit" variant="primary" loading={pending}>
              Save Device
            </GlassButton>
          </div>
        </form>
      </GlassDialog>

      <GlassDialog
        open={catOpen}
        onOpenChange={setCatOpen}
        title="Add Device Category"
      >
        <form onSubmit={handleCreateCategory} className="space-y-4">
          <GlassInput
            label="Category Name"
            required
            placeholder="Barcode Scanner"
            value={catName}
            onChange={(e) => setCatName(e.target.value)}
          />
          <div className="flex justify-end gap-2">
            <GlassButton variant="ghost" onClick={() => setCatOpen(false)}>
              Cancel
            </GlassButton>
            <GlassButton type="submit" variant="primary" loading={pending}>
              Add Category
            </GlassButton>
          </div>
        </form>
      </GlassDialog>
    </div>
  );
}

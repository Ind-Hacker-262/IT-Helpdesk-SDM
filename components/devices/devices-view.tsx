"use client";

import { useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Edit3, MonitorSmartphone, Plus, QrCode, Tag } from "lucide-react";
import { toast } from "sonner";
import {
  createDeviceAction,
  createDeviceCategoryAction,
  updateDeviceAction,
  updateDeviceStatusAction,
} from "@/app/actions/devices";
import { GlassButton } from "@/components/glass/glass-button";
import { GlassDialog } from "@/components/glass/glass-dialog";
import { GlassInput, GlassSelect } from "@/components/glass/glass-input";
import { GlassPanel } from "@/components/glass/glass-panel";
import { GlassSurface } from "@/components/glass/glass-surface";
import { Badge } from "@/components/ui/badge";
import { ResponsiveTable, type TableColumn } from "@/components/ui/table";
import { deviceCategorySchema, deviceSchema } from "@/validation/common";

export interface DeviceRow {
  id: string;
  assetId: string;
  name: string;
  status: "active" | "inactive" | "retired";
  departmentId: string;
  departmentName: string;
  categoryId: string;
  categoryName: string;
  manufacturer: string | null;
  model: string | null;
  serialNumber: string | null;
  building: string | null;
  floor: string | null;
  room: string | null;
  ipAddress: string | null;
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
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<DeviceRow | null>(null);
  const [catOpen, setCatOpen] = useState(false);
  const [catName, setCatName] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | undefined>(undefined);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});

  const [assetId, setAssetId] = useState("");
  const [name, setName] = useState("");
  const [categoryId, setCategoryId] = useState(categories[0]?.id ?? "");
  const [departmentId, setDepartmentId] = useState(departments[0]?.id ?? "");
  const [building, setBuilding] = useState("");
  const [room, setRoom] = useState("");
  const [manufacturer, setManufacturer] = useState("");
  const [model, setModel] = useState("");
  const [serialNumber, setSerialNumber] = useState("");
  const [ipAddress, setIpAddress] = useState("");

  const filteredDevices = useMemo(() => {
    const q = search.trim().toLowerCase();
    return devices.filter((d) => {
      const matchesStatus = statusFilter === "ALL" || d.status === statusFilter;
      const matchesQuery =
        !q ||
        d.assetId.toLowerCase().includes(q) ||
        d.name.toLowerCase().includes(q) ||
        d.departmentName.toLowerCase().includes(q) ||
        d.categoryName.toLowerCase().includes(q);
      return matchesStatus && matchesQuery;
    });
  }, [devices, search, statusFilter]);

  function openRegister() {
    setEditing(null);
    setAssetId("");
    setName("");
    setCategoryId(categories[0]?.id ?? "");
    setDepartmentId(departments[0]?.id ?? "");
    setBuilding("");
    setRoom("");
    setManufacturer("");
    setModel("");
    setSerialNumber("");
    setIpAddress("");
    setError(undefined);
    setFieldErrors({});
    setFormOpen(true);
  }

  function openEdit(row: DeviceRow) {
    setEditing(row);
    setAssetId(row.assetId);
    setName(row.name);
    setCategoryId(row.categoryId);
    setDepartmentId(row.departmentId);
    setBuilding(row.building ?? "");
    setRoom(row.room ?? "");
    setManufacturer(row.manufacturer ?? "");
    setModel(row.model ?? "");
    setSerialNumber(row.serialNumber ?? "");
    setIpAddress(row.ipAddress ?? "");
    setError(undefined);
    setFieldErrors({});
    setFormOpen(true);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(undefined);
    setFieldErrors({});

    const parsed = deviceSchema.safeParse({
      assetId,
      name,
      categoryId,
      departmentId,
      manufacturer,
      model,
      building,
      room,
      serialNumber,
      ipAddress,
      status: editing ? editing.status : ("active" as const),
    });

    if (!parsed.success) {
      setFieldErrors(parsed.error.flatten().fieldErrors as Record<string, string[]>);
      setError(parsed.error.issues[0]?.message ?? "Could not save device.");
      return;
    }

    setPending(true);
    const res = editing
      ? await updateDeviceAction(editing.id, parsed.data)
      : await createDeviceAction(parsed.data);
    setPending(false);

    if (!res.ok) {
      setError(res.error?.message ?? "Could not save device.");
      setFieldErrors(res.error?.fieldErrors ?? {});
      return;
    }

    setFormOpen(false);
    toast.success(
      editing
        ? "Device updated."
        : "Device registered and QR identifier generated.",
    );
    router.refresh();
  }

  async function handleCreateCategory(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = deviceCategorySchema.safeParse({ name: catName, isActive: true });
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message ?? "Could not add category.");
      return;
    }
    setPending(true);
    const res = await createDeviceCategoryAction(parsed.data);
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
          <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
            <Link
              href={`/devices/${r.id}`}
              className="inline-flex min-h-9 items-center gap-1 rounded-[var(--radius-sm)] px-2.5 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--glass-bg-subtle)] hover:text-[var(--text-primary)]"
            >
              <QrCode className="size-3.5" aria-hidden="true" />
              <span>QR</span>
            </Link>
            <GlassButton size="sm" variant="ghost" onClick={() => openEdit(r)}>
              <Edit3 className="size-3.5" aria-hidden="true" />
              <span>Edit</span>
            </GlassButton>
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
            <GlassButton variant="primary" onClick={openRegister}>
              <Plus className="size-4" aria-hidden="true" />
              <span>Register Device</span>
            </GlassButton>
          </div>
        ) : null}
      </div>

      <GlassPanel>
        <div className="mb-4 grid gap-3 sm:grid-cols-3">
          <div className="sm:col-span-2">
            <GlassInput
              label="Search devices"
              placeholder="Asset ID, device name, department, or category"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <GlassSelect
            label="Filter by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="ALL">All statuses</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
            <option value="retired">Retired</option>
          </GlassSelect>
        </div>

        <ResponsiveTable
          data={filteredDevices}
          columns={columns}
          getRowKey={(r) => r.id}
          caption="Registered IT assets"
          emptyState={
            <GlassSurface variant="solid" className="p-8 text-center">
              <MonitorSmartphone className="mx-auto size-6 text-[var(--text-muted)]" aria-hidden="true" />
              <p className="mt-2 text-sm font-medium text-[var(--text-primary)]">
                No matching devices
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
              {canManage ? (
                <div className="flex flex-wrap gap-2 border-t border-[var(--glass-border)] pt-2.5">
                  <Link
                    href={`/devices/${r.id}`}
                    className="inline-flex min-h-9 items-center gap-1 rounded-[var(--radius-sm)] border border-[var(--glass-border)] px-3 text-xs font-medium text-[var(--text-primary)]"
                  >
                    View &amp; QR
                  </Link>
                  <GlassButton size="sm" variant="ghost" onClick={() => openEdit(r)}>
                    Edit
                  </GlassButton>
                </div>
              ) : null}
            </div>
          )}
        />
      </GlassPanel>

      <GlassDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        title={editing ? `Edit ${editing.assetId}` : "Register Device"}
        description="Only Asset ID, Device Name, Category, and Department are required initially."
      >
        <form onSubmit={handleSubmit} noValidate className="space-y-3.5">
          <div className="grid gap-3 sm:grid-cols-2">
            <GlassInput
              label="Asset ID"
              required
              placeholder="AST-OPD-001"
              value={assetId}
              onChange={(e) => setAssetId(e.target.value)}
              error={fieldErrors.assetId?.[0]}
            />
            <GlassInput
              label="Device Name"
              required
              placeholder="Reception Workstation 1"
              value={name}
              onChange={(e) => setName(e.target.value)}
              error={fieldErrors.name?.[0]}
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <GlassSelect
              label="Category"
              required
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              error={fieldErrors.categoryId?.[0]}
            >
              {categories.length === 0 ? (
                <option value="">No categories available</option>
              ) : null}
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
              error={fieldErrors.departmentId?.[0]}
            >
              {departments.length === 0 ? (
                <option value="">No active departments</option>
              ) : null}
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
              label="Manufacturer (Optional)"
              value={manufacturer}
              onChange={(e) => setManufacturer(e.target.value)}
            />
            <GlassInput
              label="Model (Optional)"
              value={model}
              onChange={(e) => setModel(e.target.value)}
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
            <p
              role="alert"
              className="rounded-[var(--radius-sm)] border border-[var(--status-danger-border)] bg-[var(--status-danger-bg)] px-3 py-2 text-xs font-medium text-[var(--status-danger-text)]"
            >
              {error}
            </p>
          ) : null}
          <div className="flex justify-end gap-2 pt-2">
            <GlassButton variant="ghost" onClick={() => setFormOpen(false)}>
              Cancel
            </GlassButton>
            <GlassButton type="submit" variant="primary" loading={pending}>
              {editing ? "Save Changes" : "Save Device"}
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

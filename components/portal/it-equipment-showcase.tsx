"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import {
  Cctv,
  Fingerprint,
  Laptop,
  Layers,
  Monitor,
  Orbit,
  Printer,
  Router,
  ScanLine,
  Server,
} from "lucide-react";
import { GlassSurface } from "@/components/glass/glass-surface";
import { cn } from "@/lib/utils";

interface ItEquipmentItem {
  id: string;
  label: string;
  shortLabel: string;
  category: string;
  summary: string;
  commonIssues: string[];
  accentBg: string;
  accentText: string;
  Icon: typeof Monitor;
}

const IT_EQUIPMENT_ITEMS: ItEquipmentItem[] = [
  {
    id: "desktop",
    label: "Desktop Workstation",
    shortLabel: "Computers",
    category: "Clinical & Faculty PC",
    summary: "All-in-one terminals, office towers, monitors, and peripherals.",
    commonIssues: ["No boot / POST failure", "Display or keyboard fault", "OS & software freeze"],
    accentBg: "bg-sky-500/15 border-sky-500/30",
    accentText: "text-sky-700 dark:text-sky-300",
    Icon: Monitor,
  },
  {
    id: "server",
    label: "Rack Server",
    shortLabel: "Servers",
    category: "Core Infrastructure",
    summary: "Campus application hosts, database nodes, and rack UPS units.",
    commonIssues: ["RAID / storage alert", "Service downtime", "Thermal or power warning"],
    accentBg: "bg-indigo-500/15 border-indigo-500/30",
    accentText: "text-indigo-700 dark:text-indigo-300",
    Icon: Server,
  },
  {
    id: "printer",
    label: "Network Printer",
    shortLabel: "Printers",
    category: "Print Stations",
    summary: "Laser, thermal label, and multifunction departmental printers.",
    commonIssues: ["Paper jam & feed fault", "Toner or drum alert", "Spooler offline"],
    accentBg: "bg-emerald-500/15 border-emerald-500/30",
    accentText: "text-emerald-700 dark:text-emerald-300",
    Icon: Printer,
  },
  {
    id: "scanner",
    label: "Document Scanner",
    shortLabel: "Scanners",
    category: "Records & OPD",
    summary: "High-speed sheetfed ADF scanners and barcode readers.",
    commonIssues: ["ADF roller skew", "TWAIN driver error", "USB recognition drop"],
    accentBg: "bg-amber-500/15 border-amber-500/30",
    accentText: "text-amber-800 dark:text-amber-300",
    Icon: ScanLine,
  },
  {
    id: "network",
    label: "Switch & Router",
    shortLabel: "Networking",
    category: "LAN & Wi-Fi",
    summary: "Managed PoE switches, gateway routers, and campus access points.",
    commonIssues: ["LAN port disconnected", "Wi-Fi dead zone", "Slow throughput"],
    accentBg: "bg-cyan-500/15 border-cyan-500/30",
    accentText: "text-cyan-800 dark:text-cyan-300",
    Icon: Router,
  },
  {
    id: "biometric",
    label: "Biometric Terminal",
    shortLabel: "Biometrics",
    category: "Attendance & Access",
    summary: "Fingerprint and RFID attendance readers at campus entry points.",
    commonIssues: ["Sync failure", "Sensor read error", "Controller offline"],
    accentBg: "bg-teal-500/15 border-teal-500/30",
    accentText: "text-teal-800 dark:text-teal-300",
    Icon: Fingerprint,
  },
  {
    id: "laptop",
    label: "Laptop & Tablet",
    shortLabel: "Laptops",
    category: "Mobile Staff Gear",
    summary: "Faculty notebooks, clinical carts, and presentation docks.",
    commonIssues: ["Battery / charger fault", "HDMI projector output", "VPN & Wi-Fi auth"],
    accentBg: "bg-blue-500/15 border-blue-500/30",
    accentText: "text-blue-700 dark:text-blue-300",
    Icon: Laptop,
  },
  {
    id: "cctv",
    label: "CCTV & NVR",
    shortLabel: "CCTV / NVR",
    category: "Surveillance",
    summary: "IP cameras, PoE injectors, and NVR storage appliances.",
    commonIssues: ["Camera feed lost", "NVR disk warning", "Time sync drift"],
    accentBg: "bg-slate-500/15 border-slate-500/30",
    accentText: "text-slate-700 dark:text-slate-300",
    Icon: Cctv,
  },
];

type ShowcaseMode = "orbit" | "fan";

function subscribeReducedMotion(onChange: () => void) {
  const media = window.matchMedia("(prefers-reduced-motion: reduce)");
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
}

function getReducedMotionSnapshot() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function getServerReducedMotionSnapshot() {
  return false;
}

/**
 * Interactive 3D IT equipment showcase inspired by Premotio's orbiting & fanned card physics.
 * Supports smooth continuous motion, pointer-reactive tilt, hover pause/focus, and click selection.
 */
export function ItEquipmentShowcase() {
  const [mode, setMode] = useState<ShowcaseMode>("orbit");
  const [selectedId, setSelectedId] = useState<string>(IT_EQUIPMENT_ITEMS[0]!.id);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [phase, setPhase] = useState<number>(0);
  const [pointerTilt, setPointerTilt] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [stageWidth, setStageWidth] = useState<number>(640);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const lastTimeRef = useRef<number>(0);

  const reducedMotion = useSyncExternalStore(
    subscribeReducedMotion,
    getReducedMotionSnapshot,
    getServerReducedMotionSnapshot,
  );

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const observer = new ResizeObserver((entries) => {
      const width = entries[0]?.contentRect.width;
      if (width) setStageWidth(width);
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (reducedMotion || hoveredId !== null) {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      lastTimeRef.current = 0;
      return;
    }

    const speed = mode === "orbit" ? 0.28 : 0.2;
    const tick = (now: number) => {
      if (lastTimeRef.current !== 0) {
        const dt = Math.min((now - lastTimeRef.current) / 1000, 0.05);
        setPhase((prev) => (prev + dt * speed) % (Math.PI * 2));
      }
      lastTimeRef.current = now;
      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      lastTimeRef.current = 0;
    };
  }, [hoveredId, mode, reducedMotion]);

  const activeItem =
    IT_EQUIPMENT_ITEMS.find((item) => item.id === (hoveredId ?? selectedId)) ??
    IT_EQUIPMENT_ITEMS[0]!;

  function handlePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    if (reducedMotion || e.pointerType === "touch") return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
    const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    setPointerTilt({ x: ny * -7, y: nx * 9 });
  }

  function handlePointerLeave() {
    setHoveredId(null);
    setPointerTilt({ x: 0, y: 0 });
  }

  function selectCard(item: ItEquipmentItem, index: number) {
    setSelectedId(item.id);
    const total = IT_EQUIPMENT_ITEMS.length;
    const targetPhase = ((-index / total) * Math.PI * 2 + Math.PI / 2) % (Math.PI * 2);
    setPhase(targetPhase);
  }

  const total = IT_EQUIPMENT_ITEMS.length;
  const selectedIndex = Math.max(
    0,
    IT_EQUIPMENT_ITEMS.findIndex((item) => item.id === selectedId),
  );
  const rx = Math.max(82, Math.min(265, stageWidth * 0.31));
  const ry = Math.max(66, Math.min(106, stageWidth * 0.14));
  const fanStepX = Math.max(46, Math.min(115, stageWidth * 0.13));

  return (
    <section
      aria-label="Supported IT Equipment Showcase"
      className="scroll-mt-24 space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            Interactive Asset Directory
          </p>
          <p className="text-sm text-[var(--text-secondary)]">
            Hover to inspect or click any IT equipment card to focus its support profile.
          </p>
        </div>

        <div
          role="group"
          aria-label="Animation view mode"
          className="glass-surface inline-flex items-center gap-1 rounded-full p-1"
        >
          <button
            type="button"
            onClick={() => setMode("orbit")}
            aria-pressed={mode === "orbit"}
            className={cn(
              "inline-flex min-h-9 items-center gap-1.5 rounded-full px-3.5 text-xs font-medium transition-all cursor-pointer",
              mode === "orbit"
                ? "bg-[var(--accent-primary)] text-white shadow-xs"
                : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]",
            )}
          >
            <Orbit className="size-3.5" aria-hidden="true" />
            <span>Orbit Ring</span>
          </button>
          <button
            type="button"
            onClick={() => setMode("fan")}
            aria-pressed={mode === "fan"}
            className={cn(
              "inline-flex min-h-9 items-center gap-1.5 rounded-full px-3.5 text-xs font-medium transition-all cursor-pointer",
              mode === "fan"
                ? "bg-[var(--accent-primary)] text-white shadow-xs"
                : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]",
            )}
          >
            <Layers className="size-3.5" aria-hidden="true" />
            <span>3D Fan</span>
          </button>
        </div>
      </div>

      <GlassSurface
        className="relative overflow-hidden p-4 sm:p-6"
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
      >
        <div
          ref={stageRef}
          className="relative mx-auto flex h-[280px] w-full items-center justify-center sm:h-[360px]"
          style={{ perspective: "1200px" }}
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute size-44 rounded-full border border-white/55 bg-white/15 shadow-[inset_0_0_32px_rgba(255,255,255,0.42)] sm:size-64"
          />

          <div
            className="relative flex h-full w-full items-center justify-center transition-transform duration-300 ease-out"
            style={{
              transformStyle: "preserve-3d",
              transform: `rotateX(${pointerTilt.x}deg) rotateY(${pointerTilt.y}deg)`,
            }}
          >
            {IT_EQUIPMENT_ITEMS.map((item, idx) => {
              const Icon = item.Icon;
              const isSelected = selectedId === item.id;
              const isHovered = hoveredId === item.id;
              const angle = (idx / total) * Math.PI * 2 + phase;

              let transformCss = "";
              let zIndex = 10;
              let opacity = 1;

              if (mode === "orbit") {
                const sinVal = Math.sin(angle);
                const cosVal = Math.cos(angle);
                const tx = cosVal * rx;
                const ty = sinVal * ry * 0.72;
                const tz = sinVal * 100;
                const rotY = cosVal * -24;
                const rotZ = cosVal * 8;
                const scale = isHovered ? 1.18 : isSelected ? 1.09 : 0.85 + (sinVal + 1) * 0.1;

                zIndex = isHovered ? 40 : isSelected ? 35 : Math.round((sinVal + 1) * 15) + 5;
                opacity = isHovered || isSelected ? 1 : 0.65 + (sinVal + 1) * 0.17;
                transformCss = `translate(-50%, -50%) translate3d(${tx}px, ${ty}px, ${tz}px) rotateY(${isHovered ? 0 : rotY}deg) rotateZ(${isHovered ? 0 : rotZ}deg) scale(${scale})`;
              } else {
                // True circular fanned 3D deck centered on selectedIndex so every card stays clickable
                let offset = idx - selectedIndex;
                if (offset > total / 2) offset -= total;
                if (offset < -total / 2) offset += total;
                const absOffset = Math.abs(offset);
                const tx = offset * fanStepX;
                const ty = isHovered ? -14 : absOffset === 0 ? -6 : absOffset * 3;
                const tz = isHovered ? 130 : 100 - absOffset * 36;
                const rotY = isHovered ? 0 : -offset * 16;
                const rotZ = isHovered ? 0 : offset * 2.5;
                const scale = isHovered ? 1.14 : absOffset === 0 ? 1.08 : Math.max(0.76, 1 - absOffset * 0.07);

                zIndex = isHovered ? 45 : 40 - absOffset * 5;
                opacity = absOffset > 3 ? 0.35 : 1 - absOffset * 0.12;
                transformCss = `translate(-50%, -50%) translate3d(${tx}px, ${ty}px, ${tz}px) rotateY(${rotY}deg) rotateZ(${rotZ}deg) scale(${scale})`;
              }

              return (
                <button
                  key={item.id}
                  type="button"
                  onMouseEnter={() => setHoveredId(item.id)}
                  onMouseLeave={() => setHoveredId(null)}
                  onFocus={() => setHoveredId(item.id)}
                  onBlur={() => setHoveredId(null)}
                  onClick={() => selectCard(item, idx)}
                  aria-pressed={isSelected}
                  aria-label={`Inspect ${item.label}`}
                  style={{
                    transform: transformCss,
                    zIndex,
                    opacity,
                  }}
                  className={cn(
                    "glass-surface-elevated glass-interactive absolute top-1/2 left-1/2 flex w-24 flex-col items-center gap-1.5 rounded-[18px] p-2.5 text-center transition-[transform,opacity,box-shadow] duration-300 ease-out cursor-pointer sm:w-36 sm:gap-2 sm:rounded-[22px] sm:p-4",
                    (isHovered || isSelected) &&
                      "ring-2 ring-[var(--accent-primary)] shadow-[0_22px_48px_rgba(21,88,184,0.22)]",
                  )}
                >
                  <span
                    className={cn(
                      "inline-flex size-9 items-center justify-center rounded-[11px] border sm:size-12 sm:rounded-[13px]",
                      item.accentBg,
                      item.accentText,
                    )}
                  >
                    <Icon className="size-4 sm:size-6" aria-hidden="true" />
                  </span>
                  <div className="min-w-0 w-full">
                    <p className="truncate text-[11px] font-semibold text-[var(--text-primary)] sm:text-sm">
                      {item.shortLabel}
                    </p>
                    <p className="hidden truncate text-[10px] text-[var(--text-muted)] sm:block">
                      {item.category}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-4 rounded-[var(--radius-md)] border border-[var(--glass-border)] bg-[var(--glass-bg-solid)] p-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <span
                className={cn(
                  "inline-flex size-10 shrink-0 items-center justify-center rounded-[12px] border",
                  activeItem.accentBg,
                  activeItem.accentText,
                )}
              >
                <activeItem.Icon className="size-5" aria-hidden="true" />
              </span>
              <div>
                <p className="text-sm font-semibold text-[var(--text-primary)]">
                  {activeItem.label}
                </p>
                <p className="text-xs text-[var(--text-secondary)]">{activeItem.summary}</p>
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {activeItem.commonIssues.map((issue) => (
                <span
                  key={issue}
                  className="rounded-full border border-[var(--glass-border)] bg-[var(--glass-bg-subtle)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-secondary)]"
                >
                  {issue}
                </span>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-3 flex gap-1.5 overflow-x-auto pb-1">
          {IT_EQUIPMENT_ITEMS.map((item, idx) => {
            const active = selectedId === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => selectCard(item, idx)}
                className={cn(
                  "min-h-9 shrink-0 rounded-full border px-3 text-xs font-medium transition-colors cursor-pointer",
                  active
                    ? "border-transparent bg-[var(--accent-primary)] text-white"
                    : "border-[var(--glass-border)] bg-[var(--glass-bg-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]",
                )}
              >
                {item.shortLabel}
              </button>
            );
          })}
        </div>
      </GlassSurface>
    </section>
  );
}

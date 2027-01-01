"use client";

/**
 * Premotio-inspired scroll choreography for the SDM IT Helpdesk landing page.
 *
 * Mechanics recreated from premotio.com (observed 2027-01-01), re-skinned in
 * this app's existing Liquid Glass system and with IT device cards instead of
 * poster cards:
 *  - type-only hero: giant staircase headline + cycling word in parentheses
 *  - pinned, scroll-scrubbed scenes with lerp smoothing (reverse cleanly)
 *  - the same 9 device cards morph arc -> ring -> grid -> field -> trail
 *    beside a huge word list (active = solid + arrow, neighbours fade out)
 *  - split diagonal card-field streaming past pinned text
 *  - one huge horizontal headline travelling right -> left
 *  - numbered steps with an active/faded column
 * Blank transition beats are shortened vs. the reference so staff can reach
 * ticket tracking quickly. Reduced motion gets static, readable layouts.
 */

import Link from "next/link";
import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type RefObject,
} from "react";
import {
  ArrowRight,
  Cctv,
  HardDrive,
  Laptop,
  MemoryStick,
  Monitor,
  Printer,
  QrCode,
  Router,
  ScanLine,
  Server,
} from "lucide-react";
import { cn } from "@/lib/utils";

/* ------------------------------------------------------------------ */
/* Devices                                                             */
/* ------------------------------------------------------------------ */

type DeviceId =
  | "computer"
  | "laptop"
  | "scanner"
  | "cctv"
  | "harddisk"
  | "ram"
  | "printer"
  | "server"
  | "router";

interface Device {
  id: DeviceId;
  label: string;
  category: string;
  issues: string;
  /** tailwind gradient stops for the card art well */
  tint: string;
  accent: string;
  Icon: typeof Monitor;
}

const DEVICES: Device[] = [
  { id: "computer", label: "Computers", category: "Desktop & AIO", issues: "No boot · display · software freeze", tint: "from-sky-400/35 via-sky-300/15 to-transparent", accent: "#0284c7", Icon: Monitor },
  { id: "laptop", label: "Laptops", category: "Faculty & staff", issues: "Battery · charger · Wi-Fi / VPN", tint: "from-blue-400/35 via-blue-300/15 to-transparent", accent: "#2563eb", Icon: Laptop },
  { id: "scanner", label: "Scanners", category: "Records & OPD", issues: "ADF jam · driver · USB drop", tint: "from-amber-400/35 via-amber-300/15 to-transparent", accent: "#d97706", Icon: ScanLine },
  { id: "cctv", label: "CCTV", category: "Cameras & NVR", issues: "Feed lost · NVR disk · time drift", tint: "from-slate-400/40 via-slate-300/15 to-transparent", accent: "#475569", Icon: Cctv },
  { id: "harddisk", label: "Hard Disk", category: "HDD & SSD", issues: "SMART alert · slow boot · data copy", tint: "from-violet-400/35 via-violet-300/15 to-transparent", accent: "#7c3aed", Icon: HardDrive },
  { id: "ram", label: "RAM", category: "Memory upgrade", issues: "BSOD · beep code · capacity upgrade", tint: "from-emerald-400/35 via-emerald-300/15 to-transparent", accent: "#059669", Icon: MemoryStick },
  { id: "printer", label: "Printers", category: "Print stations", issues: "Paper jam · toner · spooler offline", tint: "from-teal-400/35 via-teal-300/15 to-transparent", accent: "#0d9488", Icon: Printer },
  { id: "server", label: "Servers", category: "Core infra", issues: "RAID alert · downtime · UPS", tint: "from-indigo-400/35 via-indigo-300/15 to-transparent", accent: "#4f46e5", Icon: Server },
  { id: "router", label: "Networking", category: "Switch & Wi-Fi", issues: "LAN drop · dead zone · slow link", tint: "from-cyan-400/35 via-cyan-300/15 to-transparent", accent: "#0891b2", Icon: Router },
];

/** Small recognisable line illustration per device (drawn, not stock imagery). */
function DeviceArt({ device }: { device: Device }) {
  const s = { stroke: device.accent, fill: "none", strokeWidth: 3.2, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  const soft = { fill: device.accent, opacity: 0.16 };
  return (
    <svg viewBox="0 0 120 84" className="h-full w-full" aria-hidden="true">
      {device.id === "computer" && (
        <g {...s}><rect x="18" y="10" width="84" height="54" rx="7" /><path d="M18 52h84M52 64v8M38 76h44" /><rect x="27" y="19" width="38" height="7" rx="3.5" {...soft} stroke="none" /><path d="M27 36h52M27 44h34" opacity="0.55" /></g>
      )}
      {device.id === "laptop" && (
        <g {...s}><rect x="28" y="12" width="64" height="44" rx="6" /><path d="M16 68h88l-7-12H23z" /><rect x="37" y="21" width="30" height="6" rx="3" {...soft} stroke="none" /><path d="M37 36h42M37 44h26" opacity="0.55" /></g>
      )}
      {device.id === "scanner" && (
        <g {...s}><path d="M38 8h44v22H38z" /><path d="M46 16h28M46 23h20" opacity="0.55" /><rect x="14" y="36" width="92" height="30" rx="8" /><path d="M14 50h92" /><circle cx="94" cy="58" r="3" {...soft} stroke="none" /><path d="M28 58h34" opacity="0.55" /></g>
      )}
      {device.id === "cctv" && (
        <g {...s}><path d="M30 14v14l34 12" /><rect x="58" y="30" width="48" height="24" rx="12" transform="rotate(18 82 42)" /><circle cx="96" cy="50" r="7" /><circle cx="96" cy="50" r="2.6" {...soft} stroke="none" /><path d="M18 14h24" /></g>
      )}
      {device.id === "harddisk" && (
        <g {...s}><rect x="24" y="10" width="72" height="64" rx="10" /><circle cx="54" cy="42" r="19" /><circle cx="54" cy="42" r="5" /><path d="M54 42 82 24" /><circle cx="84" cy="62" r="3" {...soft} stroke="none" /><path d="M34 66h22" opacity="0.55" /></g>
      )}
      {device.id === "ram" && (
        <g {...s}><rect x="10" y="26" width="100" height="34" rx="5" /><path d="M18 60v10M30 60v10M42 60v10M54 60v10M66 60v10M78 60v10M90 60v10M102 60v10" />{[20, 38, 56, 74].map((x) => (<rect key={x} x={x} y="34" width="13" height="18" rx="2.5" {...soft} />))}</g>
      )}
      {device.id === "printer" && (
        <g {...s}><path d="M36 8h48v24H36z" /><path d="M44 17h32" opacity="0.55" /><rect x="16" y="32" width="88" height="30" rx="8" /><path d="M34 54h52v20H34z" /><path d="M42 63h36M42 69h24" opacity="0.55" /><circle cx="92" cy="43" r="3" {...soft} stroke="none" /></g>
      )}
      {device.id === "server" && (
        <g {...s}><rect x="28" y="8" width="64" height="68" rx="8" /><path d="M28 30h64M28 53h64" /><circle cx="40" cy="19" r="3" {...soft} stroke="none" /><circle cx="40" cy="41" r="3" {...soft} stroke="none" /><circle cx="40" cy="64" r="3" {...soft} stroke="none" /><path d="M54 19h26M54 41h26M54 64h26" opacity="0.55" /></g>
      )}
      {device.id === "router" && (
        <g {...s}><path d="M34 40 24 12M86 40l10-28" /><circle cx="24" cy="10" r="3.4" {...soft} stroke="none" /><circle cx="96" cy="10" r="3.4" {...soft} stroke="none" /><rect x="16" y="42" width="88" height="26" rx="9" /><circle cx="32" cy="55" r="3" {...soft} stroke="none" /><circle cx="46" cy="55" r="3" {...soft} stroke="none" /><path d="M64 55h28" opacity="0.55" /></g>
      )}
    </svg>
  );
}

function DeviceCard({
  device,
  selected,
  onSelect,
  style,
  compact = false,
}: {
  device: Device;
  selected?: boolean;
  onSelect?: () => void;
  style?: React.CSSProperties;
  compact?: boolean;
}) {
  const inner = (
    <>
      <span className={cn("block w-full overflow-hidden rounded-[14px] bg-gradient-to-br p-2", device.tint)}>
        <span className="block aspect-[10/7] w-full">
          <DeviceArt device={device} />
        </span>
      </span>
      <span className="mt-2 block w-full truncate text-left text-[13px] font-semibold tracking-tight text-[var(--text-primary)] sm:text-sm">
        {device.label}
      </span>
      {!compact && (
        <span className="block w-full truncate text-left text-[11px] text-[var(--text-muted)]">
          {device.category}
        </span>
      )}
    </>
  );
  const className = cn(
    "glass-surface-elevated block rounded-[20px] p-2.5 text-left will-change-transform sm:p-3",
    selected && "ring-2 ring-[var(--accent-primary)]",
  );
  if (!onSelect) {
    return (
      <div className={className} style={style} aria-hidden="true">
        {inner}
      </div>
    );
  }
  return (
    <button
      type="button"
      onClick={onSelect}
      onMouseEnter={onSelect}
      onFocus={onSelect}
      aria-pressed={selected}
      aria-label={`Inspect ${device.label}`}
      className={cn(className, "cursor-pointer")}
      style={style}
    >
      {inner}
    </button>
  );
}

/* ------------------------------------------------------------------ */
/* Scroll plumbing                                                     */
/* ------------------------------------------------------------------ */

function subscribeReducedMotion(onChange: () => void) {
  const media = window.matchMedia("(prefers-reduced-motion: reduce)");
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
}
const getReducedMotion = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const getServerReducedMotion = () => false;

function useReducedMotion() {
  return useSyncExternalStore(
    subscribeReducedMotion,
    getReducedMotion,
    getServerReducedMotion,
  );
}

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const smooth = (t: number) => t * t * (3 - 2 * t);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/**
 * Scroll-scrubbed progress (0..1) for a tall pinned section, smoothed with
 * exponential lerp so motion glides and settles like the reference, and
 * reverses cleanly when scrolling back up.
 */
function useScrubProgress(ref: RefObject<HTMLElement | null>, reduced: boolean) {
  const [progress, setProgress] = useState(0);
  const targetRef = useRef(0);
  const currentRef = useRef(0);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const measure = () => {
      const total = el.offsetHeight - window.innerHeight;
      const rect = el.getBoundingClientRect();
      targetRef.current = total > 0 ? clamp01(-rect.top / total) : 0;
      if (reduced) {
        currentRef.current = targetRef.current;
        setProgress(targetRef.current);
        return;
      }
      if (rafRef.current === null) {
        const tick = () => {
          const diff = targetRef.current - currentRef.current;
          currentRef.current += diff * 0.085;
          if (Math.abs(diff) < 0.0004) {
            currentRef.current = targetRef.current;
            setProgress(currentRef.current);
            rafRef.current = null;
            return;
          }
          setProgress(currentRef.current);
          rafRef.current = requestAnimationFrame(tick);
        };
        rafRef.current = requestAnimationFrame(tick);
      }
    };

    measure();
    window.addEventListener("scroll", measure, { passive: true });
    window.addEventListener("resize", measure);
    return () => {
      window.removeEventListener("scroll", measure);
      window.removeEventListener("resize", measure);
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    };
  }, [ref, reduced]);

  return progress;
}

/* ------------------------------------------------------------------ */
/* Hero — giant staircase headline + cycling parenthesised word        */
/* ------------------------------------------------------------------ */

const CYCLE_WORD = "fixed";

function CyclingWord({ reduced }: { reduced: boolean }) {
  const [offset, setOffset] = useState(0);
  useEffect(() => {
    if (reduced) return;
    const id = window.setInterval(
      () => setOffset((o) => (o + 1) % CYCLE_WORD.length),
      1350,
    );
    return () => window.clearInterval(id);
  }, [reduced]);
  const word = CYCLE_WORD.slice(offset) + CYCLE_WORD.slice(0, offset);
  return (
    <span className="whitespace-nowrap">
      (<span className="inline-block min-w-[5ch] text-center">{word}</span>)
    </span>
  );
}

const HERO_CHIPS: { device: Device; className: string; delay: string }[] = [
  { device: DEVICES[0]!, className: "left-[4%] top-[16%] -rotate-6", delay: "0s" },
  { device: DEVICES[3]!, className: "right-[5%] top-[20%] rotate-6", delay: "1.2s" },
  { device: DEVICES[5]!, className: "left-[7%] bottom-[18%] rotate-3", delay: "2.1s" },
  { device: DEVICES[1]!, className: "right-[7%] bottom-[22%] -rotate-3", delay: "0.6s" },
];

export function PremotioHero() {
  const reduced = useReducedMotion();
  const [scrolled, setScrolled] = useState(0);
  useEffect(() => {
    const onScroll = () => setScrolled(clamp01(window.scrollY / 520));
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <section className="relative flex min-h-[calc(100dvh-6.5rem)] flex-col justify-center overflow-x-clip px-4 py-14 sm:px-8">
      {HERO_CHIPS.map(({ device, className, delay }) => (
        <span
          key={device.id}
          aria-hidden="true"
          className={cn(
            "glass-surface absolute z-0 hidden items-center gap-2 rounded-full py-2 pr-4 pl-2.5 text-xs font-semibold text-[var(--text-secondary)] lg:inline-flex",
            className,
          )}
          style={{
            animation: reduced ? undefined : `premotio-float 7s ease-in-out ${delay} infinite`,
            opacity: 1 - scrolled,
          }}
        >
          <device.Icon className="size-4" style={{ color: device.accent }} />
          {device.label}
        </span>
      ))}

      <div
        className="relative z-10 mx-auto w-full max-w-7xl"
        style={{
          transform: `translateY(${-scrolled * 56}px)`,
          opacity: 1 - scrolled * 0.55,
        }}
      >
        <p className="glass-enter mb-5 inline-flex items-center gap-2 rounded-full border border-[var(--glass-border)] bg-[var(--glass-bg-subtle)] px-3.5 py-1.5 text-xs font-semibold tracking-wide text-[var(--text-secondary)] uppercase">
          <QrCode className="size-3.5" aria-hidden="true" />
          SDM IT Helpdesk · QR asset ticketing
        </p>
        <h1 className="text-[clamp(2.6rem,8vw,7.5rem)] leading-[0.95] font-medium tracking-[-0.03em] text-[var(--text-primary)]">
          <span className="glass-enter block">Every device.</span>
          <span className="glass-enter-delay-1 block pl-[10vw] sm:pl-[15%]">
            One scan.
          </span>
          <span className="glass-enter-delay-2 block pl-[18vw] sm:pl-[30%]">
            Problem <CyclingWord reduced={reduced} />
          </span>
        </h1>

        <div
          className="mt-9 flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between"
          style={{ opacity: 0.25 + (1 - scrolled) * 0.75 }}
        >
          <p className="max-w-md text-base leading-relaxed text-[var(--text-secondary)] sm:text-lg">
            Computers, laptops, scanners, CCTV, hard disks, RAM and every other
            IT device on campus — scan its QR label, report the issue, and
            track it to closure. No staff account needed.
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <a
              href="#track"
              className="glass-btn-motion inline-flex min-h-12 items-center gap-2 rounded-full bg-[var(--text-primary)] px-6 text-sm font-semibold text-[var(--bg-canvas-elevated)] shadow-sm"
            >
              Track a ticket
              <ArrowRight className="size-4" aria-hidden="true" />
            </a>
            <Link
              href="/login"
              className="glass-surface glass-btn-motion inline-flex min-h-12 items-center rounded-full px-6 text-sm font-semibold text-[var(--text-primary)]"
            >
              Operator sign in
            </Link>
          </div>
        </div>

        <p className="mt-14 flex items-center gap-3 text-xs font-medium tracking-[0.18em] text-[var(--text-muted)] uppercase">
          <span aria-hidden="true" className="inline-block h-8 w-px bg-[var(--text-muted)]/50" />
          Scroll — watch the devices move
        </p>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Morphing device formations — arc -> ring -> grid -> field -> trail  */
/* ------------------------------------------------------------------ */

/** [x, y] as fractions of stage size from centre, scale, rotate(deg) */
type Slot = readonly [number, number, number, number];

const FORMATIONS: { word: string; note: string; slots: Slot[] }[] = [
  {
    word: "Support",
    note: "Every registered device, one helpdesk.",
    slots: [
      [-0.42, 0.16, 0.78, -14], [-0.31, -0.06, 0.9, -9], [-0.17, -0.24, 1, -5],
      [0, -0.31, 1.12, 0], [0.17, -0.24, 1, 5], [0.31, -0.06, 0.9, 9],
      [0.42, 0.16, 0.78, 14], [-0.2, 0.3, 0.72, -6], [0.2, 0.3, 0.72, 6],
    ],
  },
  {
    word: "Monitor",
    note: "CCTV, servers and network — watched in a ring.",
    slots: [
      [0, -0.37, 0.84, 0], [0.24, -0.28, 0.84, 8], [0.37, -0.05, 0.84, 14],
      [0.32, 0.19, 0.84, 8], [0.13, 0.35, 0.84, 3], [-0.13, 0.35, 0.84, -3],
      [-0.32, 0.19, 0.84, -8], [-0.37, -0.05, 0.84, -14], [-0.24, -0.28, 0.84, -8],
    ],
  },
  {
    word: "Repair",
    note: "Staggered grid — each ticket in its place.",
    slots: [
      [-0.31, -0.32, 0.92, 0], [0, -0.26, 0.92, 0], [0.31, -0.32, 0.92, 0],
      [-0.31, -0.02, 0.92, 0], [0, 0.04, 0.92, 0], [0.31, -0.02, 0.92, 0],
      [-0.31, 0.28, 0.92, 0], [0, 0.34, 0.92, 0], [0.31, 0.28, 0.92, 0],
    ],
  },
  {
    word: "Upgrade",
    note: "RAM, SSD, hard disk — scattered needs, sorted.",
    slots: [
      [-0.4, -0.3, 0.8, -11], [-0.08, -0.36, 1.05, 4], [0.3, -0.28, 0.72, 12],
      [-0.34, 0.02, 1.1, 6], [0.02, -0.04, 0.78, -8], [0.38, 0.04, 0.95, -5],
      [-0.28, 0.34, 0.74, 9], [0.1, 0.3, 1.08, -4], [0.42, 0.36, 0.68, 13],
    ],
  },
  {
    word: "Protect",
    note: "A rising trail — from complaint to closure.",
    slots: [
      [-0.42, 0.36, 0.64, -10], [-0.32, 0.27, 0.7, -7], [-0.21, 0.18, 0.76, -5],
      [-0.11, 0.09, 0.82, -2], [0, 0, 0.9, 0], [0.11, -0.09, 0.96, 2],
      [0.21, -0.18, 1.02, 5], [0.32, -0.27, 1.08, 7], [0.42, -0.36, 1.14, 10],
    ],
  },
];

export function DeviceMorphShowcase() {
  const reduced = useReducedMotion();
  const sectionRef = useRef<HTMLElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const progress = useScrubProgress(sectionRef, reduced);
  const [stage, setStage] = useState({ w: 720, h: 560 });
  const [selected, setSelected] = useState<Device>(DEVICES[0]!);

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const observer = new ResizeObserver((entries) => {
      const rect = entries[0]?.contentRect;
      if (rect) setStage({ w: rect.width, h: rect.height });
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const scaled = progress * (FORMATIONS.length - 1);
  const fromIdx = Math.min(FORMATIONS.length - 2, Math.floor(scaled));
  const frac = smooth(clamp01(scaled - fromIdx));
  const activeIdx = Math.round(scaled);
  const active = FORMATIONS[activeIdx]!;
  const cardW = Math.max(74, Math.min(168, stage.w * 0.235));

  if (reduced) {
    return (
      <section aria-label="Supported IT devices" className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-8">
        <h2 className="text-4xl font-medium tracking-tight text-[var(--text-primary)] sm:text-6xl">
          Support. Monitor. Repair.
        </h2>
        <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3">
          {DEVICES.map((device) => (
            <DeviceCard key={device.id} device={device} selected={selected.id === device.id} onSelect={() => setSelected(device)} />
          ))}
        </div>
        <p className="mt-5 text-sm text-[var(--text-secondary)]">
          <strong className="text-[var(--text-primary)]">{selected.label}</strong> — {selected.issues}
        </p>
      </section>
    );
  }

  return (
    <section
      ref={sectionRef}
      aria-label="Supported IT devices — scroll to morph the formation"
      className="relative h-[460vh]"
    >
      <div className="sticky top-0 flex h-dvh flex-col overflow-hidden px-4 pt-24 pb-6 sm:px-8">
        {/* tick ruler, like the reference's edge progress indicator */}
        <div aria-hidden="true" className="absolute top-1/2 right-3 hidden -translate-y-1/2 flex-col gap-2 sm:flex">
          {FORMATIONS.map((f, i) => (
            <span
              key={f.word}
              className={cn(
                "block h-px transition-all duration-300",
                i === activeIdx ? "w-6 bg-[var(--text-primary)]" : "w-3 bg-[var(--text-muted)]/40",
              )}
            />
          ))}
        </div>

        <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-2 md:flex-row md:items-center md:gap-6">
          {/* huge word list: active solid + arrow, neighbours fade */}
          <div className="shrink-0 md:w-[30%]">
            <ul aria-hidden="true" className="flex gap-4 overflow-x-auto pb-1 md:flex-col md:gap-1 md:overflow-visible">
              {FORMATIONS.map((f, i) => {
                const distance = Math.abs(i - scaled);
                return (
                  <li
                    key={f.word}
                    className="flex shrink-0 items-baseline gap-2 text-3xl font-medium tracking-tight whitespace-nowrap sm:text-4xl md:text-[clamp(2.4rem,4.6vw,4.4rem)] md:leading-[1.08]"
                    style={{
                      color: "var(--text-primary)",
                      opacity: Math.max(0.08, 1 - distance * 0.42),
                      transform: `translateX(${Math.max(0, 1 - distance) * 10}px)`,
                    }}
                  >
                    <span
                      className="text-[0.55em] transition-opacity duration-200"
                      style={{ opacity: i === activeIdx ? 1 : 0 }}
                    >
                      →
                    </span>
                    {f.word}
                  </li>
                );
              })}
            </ul>
            <p className="mt-3 hidden max-w-xs text-sm leading-relaxed text-[var(--text-secondary)] md:block">
              {active.note}
            </p>
          </div>

          {/* morphing stage */}
          <div ref={stageRef} className="relative min-h-0 flex-1">
            <div
              aria-hidden="true"
              className="absolute top-1/2 left-1/2 size-52 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/50 bg-white/10 shadow-[inset_0_0_36px_rgba(255,255,255,0.35)] sm:size-72"
              style={{ opacity: activeIdx === 1 ? 1 : 0.35 }}
            />
            {DEVICES.map((device, i) => {
              const a = FORMATIONS[fromIdx]!.slots[i]!;
              const b = FORMATIONS[fromIdx + 1]!.slots[i]!;
              const x = lerp(a[0], b[0], frac) * stage.w * 0.87;
              const y = lerp(a[1], b[1], frac) * stage.h * 0.9;
              const scale = lerp(a[2], b[2], frac);
              const rotate = lerp(a[3], b[3], frac);
              const isSelected = selected.id === device.id;
              return (
                <div
                  key={device.id}
                  className="absolute top-1/2 left-1/2"
                  style={{
                    width: cardW,
                    zIndex: isSelected ? 30 : 10 + i,
                    transform: `translate(-50%,-50%) translate3d(${x}px,${y}px,0) rotate(${rotate}deg) scale(${isSelected ? scale * 1.07 : scale})`,
                  }}
                >
                  <DeviceCard
                    device={device}
                    selected={isSelected}
                    onSelect={() => setSelected(device)}
                  />
                </div>
              );
            })}
          </div>
        </div>

        <div className="mx-auto mt-2 flex w-full max-w-7xl items-center justify-center">
          <p className="glass-surface inline-flex max-w-full flex-wrap items-center justify-center gap-x-2.5 gap-y-0.5 rounded-full px-5 py-2.5 text-center text-sm">
            <selected.Icon className="size-4 shrink-0" style={{ color: selected.accent }} aria-hidden="true" />
            <strong className="font-semibold text-[var(--text-primary)]">{selected.label}</strong>
            <span className="text-[var(--text-secondary)]">{selected.issues}</span>
            <span className="hidden text-[var(--text-muted)] sm:inline">· tap a card</span>
          </p>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Split scene — diagonal device-card field streaming past pinned text */
/* ------------------------------------------------------------------ */

export function DiagonalDeviceField() {
  const reduced = useReducedMotion();
  const sectionRef = useRef<HTMLElement | null>(null);
  const progress = useScrubProgress(sectionRef, reduced);
  const field = [...DEVICES, ...DEVICES, ...DEVICES];

  return (
    <section ref={sectionRef} aria-label="What the helpdesk covers" className="relative h-[230vh]">
      <div className="sticky top-0 grid h-dvh grid-rows-[42%_58%] overflow-hidden md:grid-cols-2 md:grid-rows-1">
        <div className="glass-surface relative m-3 overflow-hidden rounded-[28px] sm:m-5" aria-hidden="true">
          <div
            className="absolute top-1/2 left-1/2 grid w-[130%] grid-cols-3 gap-4 will-change-transform"
            style={{
              transform: `translate(-50%,-50%) rotate(-18deg) translate3d(${-progress * 130}px, ${-progress * 300}px, 0) scale(1.12)`,
            }}
          >
            {field.map((device, i) => (
              <DeviceCard key={`${device.id}-${i}`} device={device} compact />
            ))}
          </div>
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[var(--bg-canvas)]/35 via-transparent to-[var(--bg-canvas)]/25" />
        </div>

        <div className="flex items-center px-5 pb-10 sm:px-10 md:pb-0">
          <div className="max-w-lg">
            <p className="glass-surface inline-flex rounded-full px-3.5 py-1.5 text-xs font-semibold tracking-wide text-[var(--text-secondary)] uppercase">
              QR asset registry
            </p>
            <h2 className="mt-5 text-4xl leading-[1.02] font-medium tracking-tight text-[var(--text-primary)] sm:text-6xl">
              Every asset has a name. Every issue has a ticket.
            </h2>
            <p className="mt-5 text-base leading-relaxed text-[var(--text-secondary)] sm:text-lg">
              Each computer, printer, camera and scanner carries a unique QR
              label. Scan it and the complaint lands against the exact device,
              department and location — with SLA timers and a private tracking
              code for the person who reported it.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <a
                href="#track"
                className="glass-btn-motion inline-flex min-h-12 items-center gap-2 rounded-full bg-[var(--text-primary)] px-6 text-sm font-semibold text-[var(--bg-canvas-elevated)]"
              >
                Track a ticket
                <ArrowRight className="size-4" aria-hidden="true" />
              </a>
              <Link
                href="/dashboard"
                className="glass-surface glass-btn-motion inline-flex min-h-12 items-center rounded-full px-6 text-sm font-semibold text-[var(--text-primary)]"
              >
                Operations console
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Horizontal travelling headline                                      */
/* ------------------------------------------------------------------ */

const HEADLINE_WORDS = ["Scan", "it.", "Report", "it.", "Track", "it.", "(fixed)"];

export function TravellingHeadline() {
  const reduced = useReducedMotion();
  const sectionRef = useRef<HTMLElement | null>(null);
  const progress = useScrubProgress(sectionRef, reduced);

  return (
    <section ref={sectionRef} aria-label="Scan it. Report it. Track it." className="relative h-[210vh]">
      <div className="sticky top-0 flex h-dvh items-center overflow-hidden">
        <p
          aria-hidden="true"
          className="text-[clamp(3.5rem,11vw,11rem)] leading-none font-medium tracking-[-0.03em] whitespace-nowrap will-change-transform"
          style={{ transform: `translate3d(${lerp(2, -74, progress)}%,0,0)` }}
        >
          {HEADLINE_WORDS.map((word, i) => {
            const lit = clamp01(progress * HEADLINE_WORDS.length * 1.15 - i + 0.6);
            return (
              <span
                key={`${word}-${i}`}
                className="mr-[0.28em]"
                style={{ color: "var(--text-primary)", opacity: 0.14 + lit * 0.86 }}
              >
                {word}
              </span>
            );
          })}
        </p>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Numbered steps with active/faded column                             */
/* ------------------------------------------------------------------ */

const STEPS = [
  { title: "Scan the QR label", body: "Point your phone camera at the sticker on the workstation, printer, scanner or camera. The device and department are identified instantly.", mock: "QR · SDM-ASSET-1042", lines: ["Desktop Workstation", "OPD Block · Room 12", "Status: Active"] },
  { title: "Describe the issue", body: "Add one complaint or several in a single ticket — no boot, paper jam, feed lost — each with its own priority.", mock: "TKT-2027-000128", lines: ["Item 1 · No display", "Item 2 · Keyboard fault", "Priority: High"] },
  { title: "Technician assigned", body: "The helpdesk assigns a technician, SLA timers start, and work notes keep everyone in the loop.", mock: "Assigned · SLA running", lines: ["Technician: IT Support", "Response due: 4 working hrs", "Escalation: automatic"] },
  { title: "Track it to closure", body: "Use your ticket reference and private tracking code to follow progress, confirm the fix, or reopen if needed.", mock: "Resolved · confirm fix", lines: ["RAM replaced · 16 GB", "Boot test passed", "Confirm or reopen"] },
];

export function HowItWorksSteps() {
  const reduced = useReducedMotion();
  const sectionRef = useRef<HTMLElement | null>(null);
  const progress = useScrubProgress(sectionRef, reduced);
  const activeIdx = Math.min(STEPS.length - 1, Math.round(progress * (STEPS.length - 1)));
  const active = STEPS[activeIdx]!;

  return (
    <section ref={sectionRef} aria-label="How it works" className="relative h-[320vh]">
      <div className="sticky top-0 flex h-dvh items-center overflow-hidden px-4 py-20 sm:px-8">
        <div className="mx-auto grid w-full max-w-6xl items-center gap-8 md:grid-cols-[55%_45%]">
          {/* live glass mock that follows the active step */}
          <div className="glass-surface-elevated relative order-2 overflow-hidden rounded-[28px] p-6 sm:p-8 md:order-1" aria-hidden="true">
            <div className="flex items-center justify-between gap-3">
              <span className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)]">
                <QrCode className="size-5 text-[var(--accent-primary)]" />
                {active.mock}
              </span>
              <span className="rounded-full border border-[var(--glass-border)] bg-[var(--glass-bg-subtle)] px-3 py-1 text-xs font-medium text-[var(--text-secondary)]">
                Step {activeIdx + 1} / {STEPS.length}
              </span>
            </div>
            <div key={activeIdx} className="glass-enter mt-6 space-y-3">
              {active.lines.map((line, i) => (
                <div
                  key={line}
                  className="flex items-center gap-3 rounded-2xl border border-[var(--glass-border)] bg-[var(--glass-bg-subtle)] px-4 py-3.5 text-sm font-medium text-[var(--text-primary)]"
                  style={{ opacity: 1 - i * 0.18 }}
                >
                  <span className="size-2 shrink-0 rounded-full bg-[var(--accent-primary)]" />
                  {line}
                </div>
              ))}
            </div>
            <div className="mt-6 h-1.5 overflow-hidden rounded-full bg-[var(--glass-bg-subtle)]">
              <div
                className="h-full rounded-full bg-[var(--accent-primary)] transition-[width] duration-300"
                style={{ width: `${((activeIdx + 1) / STEPS.length) * 100}%` }}
              />
            </div>
          </div>

          <ol className="order-1 space-y-5 md:order-2 md:space-y-7">
            {STEPS.map((step, i) => {
              const distance = Math.abs(i - progress * (STEPS.length - 1));
              return (
                <li
                  key={step.title}
                  style={{ opacity: Math.max(0.22, 1 - distance * 0.55) }}
                >
                  <p className="flex items-center gap-3">
                    <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-full border border-[var(--glass-border-strong)] bg-[var(--glass-bg-subtle)] text-xs font-bold text-[var(--text-primary)]">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <span className="text-xl font-semibold tracking-tight text-[var(--text-primary)] sm:text-2xl">
                      {step.title}
                    </span>
                  </p>
                  <p className={cn("mt-1.5 pl-11 text-sm leading-relaxed text-[var(--text-secondary)] sm:text-base", i === activeIdx ? "block" : "hidden md:block")}>
                    {step.body}
                  </p>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Final CTA — mirrors the hero, then a giant glass wordmark footer    */
/* ------------------------------------------------------------------ */

export function FinalCta() {
  const reduced = useReducedMotion();
  return (
    <section className="relative overflow-x-clip px-4 py-24 sm:px-8 sm:py-32">
      <div className="mx-auto max-w-6xl text-center">
        <h2 className="text-left text-[clamp(2.4rem,7.5vw,6.5rem)] leading-[0.95] font-medium tracking-[-0.03em] text-[var(--text-primary)]">
          <span className="block">Device down?</span>
          <span className="block pl-[12vw] sm:pl-[16%]">Scan it.</span>
          <span className="block pl-[22vw] sm:pl-[32%]">
            Get it <CyclingWord reduced={reduced} />
          </span>
        </h2>
        <p className="mx-auto mt-8 max-w-xl text-base leading-relaxed text-[var(--text-secondary)] sm:text-lg">
          One scan raises the ticket against the exact asset — computer,
          laptop, scanner, CCTV, hard disk, RAM or anything else with a label.
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <a
            href="#track"
            className="glass-btn-motion inline-flex min-h-12 items-center gap-2 rounded-full bg-[var(--text-primary)] px-7 text-sm font-semibold text-[var(--bg-canvas-elevated)]"
          >
            Track a ticket
            <ArrowRight className="size-4" aria-hidden="true" />
          </a>
          <Link
            href="/login"
            className="glass-surface glass-btn-motion inline-flex min-h-12 items-center rounded-full px-7 text-sm font-semibold text-[var(--text-primary)]"
          >
            Operator sign in
          </Link>
        </div>
      </div>
    </section>
  );
}

export function GiantWordmarkFooter() {
  return (
    <footer className="relative overflow-hidden px-4 pt-10 pb-6 sm:px-8">
      <div className="glass-surface-elevated mx-auto max-w-7xl rounded-[32px] px-6 pt-8 pb-5 sm:px-10">
        <div className="flex flex-wrap items-start justify-between gap-6 text-sm">
          <p className="max-w-xs leading-relaxed text-[var(--text-secondary)]">
            SDM IT Helpdesk — QR-based asset ticketing for the college &amp;
            hospital. Developed by{" "}
            <strong className="font-semibold text-[var(--text-primary)]">Darshan Rao</strong>.
          </p>
          <nav aria-label="Footer" className="flex gap-10">
            <span className="flex flex-col gap-2">
              <span className="text-xs font-semibold tracking-wide text-[var(--text-muted)] uppercase">Helpdesk</span>
              <a href="#track" className="text-[var(--text-secondary)] hover:text-[var(--text-primary)]">Track ticket</a>
              <Link href="/dashboard" className="text-[var(--text-secondary)] hover:text-[var(--text-primary)]">Console</Link>
              <Link href="/login" className="text-[var(--text-secondary)] hover:text-[var(--text-primary)]">Sign in</Link>
            </span>
            <span className="hidden flex-col gap-2 sm:flex">
              <span className="text-xs font-semibold tracking-wide text-[var(--text-muted)] uppercase">Devices</span>
              <span className="text-[var(--text-secondary)]">Computers · Laptops</span>
              <span className="text-[var(--text-secondary)]">CCTV · Scanners</span>
              <span className="text-[var(--text-secondary)]">Hard disk · RAM</span>
            </span>
          </nav>
        </div>
        <p
          aria-hidden="true"
          className="mt-6 text-center text-[clamp(3.2rem,12.5vw,11rem)] leading-[0.9] font-bold tracking-[-0.04em] whitespace-nowrap text-[var(--text-primary)]/90 select-none"
        >
          sdm helpdesk
        </p>
      </div>
    </footer>
  );
}

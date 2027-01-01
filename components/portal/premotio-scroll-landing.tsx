"use client";

/**
 * Premotio same-to-same scroll choreography for the SDM IT Helpdesk landing.
 *
 * Recreated from premotio.com (observed 2027-01-01) with IT device poster
 * cards instead of their image cards, keeping this app's glassmorphism:
 *  - Lenis virtual smooth scrolling with heavy inertia (lerp), like theirs
 *  - type-only hero: giant staircase headline, cycling word in parentheses,
 *    mask-reveal lines, enormous negative space on a flat pale stage
 *  - pinned scenes, scroll-scrubbed with exponential lerp, reversing cleanly
 *  - the same 9 device cards SPREAD ACROSS THE FULL SCREEN (no containing
 *    box, no icon-in-a-box) morphing arc -> ring -> grid -> field -> trail
 *    beside a huge word list (active solid + arrow, neighbours fade out)
 *  - split scene: hard-edged diagonal card field streaming past pinned text
 *  - one huge horizontal headline travelling right -> left
 *  - numbered steps, active/faded, beside a glass ticket mock
 *  - hero-mirrored final CTA + giant wordmark footer
 * Moving cards use transform-only direct-DOM updates (no React re-render per
 * frame, no backdrop-filter on moving cards) so the motion stays smooth.
 * Reduced motion: no Lenis, static readable layouts.
 */

import Link from "next/link";
import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type RefObject,
} from "react";
import Lenis from "lenis";
import { ArrowRight, Check, ClipboardList, QrCode, Wrench } from "lucide-react";
import { cn } from "@/lib/utils";

/* ------------------------------------------------------------------ */
/* Smooth scrolling (Lenis, heavy inertia like the reference)          */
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

export function SmoothScroll() {
  const reduced = useReducedMotion();
  useEffect(() => {
    if (reduced) return;
    // Phones/tablets: native momentum scrolling is smoother than Lenis
    if (window.matchMedia("(pointer: coarse)").matches || window.innerWidth < 768) return;
    const lenis = new Lenis({
      lerp: 0.085,
      smoothWheel: true,
      syncTouch: false,
      anchors: { offset: -88 },
      autoRaf: true,
    });
    return () => lenis.destroy();
  }, [reduced]);
  return null;
}

/* ------------------------------------------------------------------ */
/* Scroll-scrub plumbing: lerp in rAF, write straight to the DOM      */
/* ------------------------------------------------------------------ */

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const smooth = (t: number) => t * t * (3 - 2 * t);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/**
 * Calls `apply(progress)` every animation frame with an exponentially
 * smoothed (lerped) scroll progress for a tall pinned section. No React
 * state per frame — callers mutate DOM nodes directly via refs.
 */
function useScrub(
  sectionRef: RefObject<HTMLElement | null>,
  apply: (progress: number) => void,
  reduced: boolean,
) {
  const applyRef = useRef(apply);
  useEffect(() => {
    applyRef.current = apply;
  });

  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    let raf = 0;
    let running = false;
    let current = -1;
    let lastApplied = -2;
    let top = 0;
    let total = 1;
    const measure = () => {
      const rect = el.getBoundingClientRect();
      top = rect.top + window.scrollY;
      total = Math.max(1, el.offsetHeight - window.innerHeight);
    };
    measure();
    const frame = () => {
      if (!running) return;
      const target = clamp01((window.scrollY - top) / total);
      if (current < 0 || reduced) current = target;
      else current += (target - current) * 0.22;
      if (Math.abs(target - current) < 0.00005) current = target;
      if (current !== lastApplied) {
        lastApplied = current;
        applyRef.current(current);
      }
      raf = requestAnimationFrame(frame);
    };
    const start = () => {
      if (running) return;
      running = true;
      measure();
      raf = requestAnimationFrame(frame);
    };
    const stop = () => {
      running = false;
      cancelAnimationFrame(raf);
    };
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) start();
        else stop();
      },
      { rootMargin: "25% 0px" },
    );
    observer.observe(el);
    window.addEventListener("resize", measure);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
      stop();
    };
  }, [sectionRef, reduced]);
}

/* ------------------------------------------------------------------ */
/* Devices — full-bleed glass poster cards, art fills the card         */
/* ------------------------------------------------------------------ */

type DeviceId =
  | "computer" | "laptop" | "scanner" | "cctv" | "harddisk"
  | "ram" | "printer" | "server" | "router";

interface Device {
  id: DeviceId;
  label: string;
  category: string;
  issues: string;
  /** poster gradient (colour comes from the cards, like the reference) */
  gradient: string;
}

const DEVICES: Device[] = [
  { id: "computer", label: "Computers", category: "Desktop & AIO", issues: "No boot · display · software freeze", gradient: "linear-gradient(155deg, rgba(56,189,248,.92), rgba(37,99,235,.94))" },
  { id: "laptop", label: "Laptops", category: "Faculty & staff", issues: "Battery · charger · Wi-Fi / VPN", gradient: "linear-gradient(155deg, rgba(129,140,248,.92), rgba(79,70,229,.94))" },
  { id: "scanner", label: "Scanners", category: "Records & OPD", issues: "ADF jam · driver · USB drop", gradient: "linear-gradient(155deg, rgba(251,191,36,.94), rgba(234,88,12,.94))" },
  { id: "cctv", label: "CCTV", category: "Cameras & NVR", issues: "Feed lost · NVR disk · time drift", gradient: "linear-gradient(155deg, rgba(100,116,139,.94), rgba(15,23,42,.96))" },
  { id: "harddisk", label: "Hard Disk", category: "HDD & SSD", issues: "SMART alert · slow boot · data copy", gradient: "linear-gradient(155deg, rgba(167,139,250,.92), rgba(109,40,217,.94))" },
  { id: "ram", label: "RAM", category: "Memory upgrade", issues: "BSOD · beep code · capacity upgrade", gradient: "linear-gradient(155deg, rgba(52,211,153,.92), rgba(4,120,87,.94))" },
  { id: "printer", label: "Printers", category: "Print stations", issues: "Paper jam · toner · spooler offline", gradient: "linear-gradient(155deg, rgba(45,212,191,.92), rgba(15,118,110,.94))" },
  { id: "server", label: "Servers", category: "Core infra", issues: "RAID alert · downtime · UPS", gradient: "linear-gradient(155deg, rgba(96,165,250,.92), rgba(30,58,138,.95))" },
  { id: "router", label: "Networking", category: "Switch & Wi-Fi", issues: "LAN drop · dead zone · slow link", gradient: "linear-gradient(155deg, rgba(34,211,238,.92), rgba(3,105,161,.94))" },
];

/** Big white line illustration filling the poster card. */
function DeviceArt({ id }: { id: DeviceId }) {
  const s = {
    stroke: "rgba(255,255,255,.96)",
    fill: "none",
    strokeWidth: 3.4,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
  };
  const soft = { fill: "rgba(255,255,255,.35)", stroke: "none" };
  return (
    <svg viewBox="0 0 120 92" className="h-full w-full drop-shadow-[0_10px_18px_rgba(0,0,0,.25)]" aria-hidden="true">
      {id === "computer" && (<g {...s}><rect x="14" y="8" width="92" height="60" rx="8" /><path d="M14 54h92M52 68v9M36 82h48" /><rect x="24" y="18" width="42" height="8" rx="4" {...soft} /><path d="M24 36h58M24 45h36" opacity=".65" /></g>)}
      {id === "laptop" && (<g {...s}><rect x="26" y="10" width="68" height="48" rx="7" /><path d="M12 74h96l-8-16H20z" /><rect x="36" y="20" width="34" height="7" rx="3.5" {...soft} /><path d="M36 37h46M36 46h28" opacity=".65" /></g>)}
      {id === "scanner" && (<g {...s}><path d="M36 4h48v26H36z" /><path d="M45 13h30M45 21h20" opacity=".65" /><rect x="10" y="38" width="100" height="34" rx="9" /><path d="M10 54h100" /><circle cx="96" cy="63" r="3.4" {...soft} /><path d="M24 63h38" opacity=".65" /></g>)}
      {id === "cctv" && (<g {...s}><path d="M26 10v18l36 13" /><rect x="56" y="30" width="54" height="27" rx="13.5" transform="rotate(18 83 43)" /><circle cx="99" cy="53" r="8" /><circle cx="99" cy="53" r="3" {...soft} /><path d="M12 10h28" /></g>)}
      {id === "harddisk" && (<g {...s}><rect x="22" y="6" width="76" height="74" rx="11" /><circle cx="53" cy="43" r="21" /><circle cx="53" cy="43" r="5.5" /><path d="M53 43 84 22" /><circle cx="86" cy="68" r="3.4" {...soft} /><path d="M32 71h24" opacity=".65" /></g>)}
      {id === "ram" && (<g {...s}><rect x="6" y="24" width="108" height="38" rx="6" /><path d="M15 62v12M28 62v12M41 62v12M54 62v12M67 62v12M80 62v12M93 62v12M106 62v12" />{[17, 37, 57, 77].map((x) => (<rect key={x} x={x} y="33" width="14" height="20" rx="3" {...soft} />))}</g>)}
      {id === "printer" && (<g {...s}><path d="M34 4h52v28H34z" /><path d="M43 14h34" opacity=".65" /><rect x="12" y="34" width="96" height="32" rx="9" /><path d="M32 58h56v24H32z" /><path d="M41 68h38M41 75h25" opacity=".65" /><circle cx="94" cy="46" r="3.4" {...soft} /></g>)}
      {id === "server" && (<g {...s}><rect x="26" y="4" width="68" height="78" rx="9" /><path d="M26 30h68M26 56h68" /><circle cx="39" cy="17" r="3.4" {...soft} /><circle cx="39" cy="43" r="3.4" {...soft} /><circle cx="39" cy="69" r="3.4" {...soft} /><path d="M54 17h28M54 43h28M54 69h28" opacity=".65" /></g>)}
      {id === "router" && (<g {...s}><path d="M32 42 20 10M88 42l12-32" /><circle cx="20" cy="8" r="3.8" {...soft} /><circle cx="100" cy="8" r="3.8" {...soft} /><rect x="12" y="44" width="96" height="30" rx="10" /><circle cx="29" cy="59" r="3.4" {...soft} /><circle cx="44" cy="59" r="3.4" {...soft} /><path d="M63 59h32" opacity=".65" /></g>)}
    </svg>
  );
}

function DevicePoster({
  device,
  index,
  selected,
  onSelect,
  simple = false,
}: {
  device: Device;
  index: number;
  selected?: boolean;
  onSelect?: () => void;
  /** Diagonal-field copies: single art layer, no shine/float (keeps 60fps) */
  simple?: boolean;
}) {
  const inner = (
    <>
      {/* glass shine + specular edge + travelling shine line */}
      <span aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[linear-gradient(125deg,rgba(255,255,255,.38)_0%,rgba(255,255,255,.08)_38%,transparent_60%)]" />
      {!simple && (
        <span
          aria-hidden="true"
          className="premotio-shine pointer-events-none absolute -inset-y-6 left-0 w-1/3 bg-[linear-gradient(90deg,transparent,rgba(255,255,255,.55),transparent)]"
          style={{ animationDelay: `${index * 0.45}s` }}
        />
      )}
      <span aria-hidden="true" className="pointer-events-none absolute inset-x-3 top-0 h-px bg-white/80" />
      <span className="relative flex items-center justify-between text-[10px] font-bold tracking-[0.16em] text-white/85 uppercase">
        <span>{String(index + 1).padStart(2, "0")}</span>
        <span className="rounded-full border border-white/35 bg-white/15 px-2 py-0.5 backdrop-blur-sm">
          QR asset
        </span>
      </span>
      {/* 3D icon: extruded depth layers, tilted in perspective, floating */}
      <span className="relative flex flex-1 items-center justify-center px-1 py-2 [perspective:700px]">
        {simple ? (
          <span className="relative block h-full w-full">
            <DeviceArt id={device.id} />
          </span>
        ) : (
          <span className="premotio-icon-3d relative block h-full w-full">
            <span aria-hidden="true" className="absolute inset-0 translate-x-[7px] translate-y-[8px] opacity-25 brightness-0">
              <DeviceArt id={device.id} />
            </span>
            <span aria-hidden="true" className="absolute inset-0 translate-x-[3.5px] translate-y-[4px] opacity-40">
              <DeviceArt id={device.id} />
            </span>
            <span className="absolute inset-0">
              <DeviceArt id={device.id} />
            </span>
          </span>
        )}
      </span>
      <span className="relative block">
        <span className="block text-[clamp(1rem,1.6vw,1.35rem)] leading-tight font-semibold tracking-tight text-white">
          {device.label}
        </span>
        <span className="block text-xs text-white/75">{device.category}</span>
      </span>
    </>
  );
  const className = cn(
    "relative flex aspect-[3/4] w-full flex-col overflow-hidden rounded-[18px] border border-white/50 p-3.5 text-left shadow-[0_12px_26px_rgba(15,23,42,.12),inset_0_1px_0_rgba(255,255,255,.55)] sm:p-4",
    selected && "ring-[3px] ring-white ring-offset-2 ring-offset-transparent",
  );
  const style = { background: device.gradient };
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
/* Hero — flat pale stage, giant staircase type, cycling (word)        */
/* ------------------------------------------------------------------ */

const CYCLE_WORD = "fixed";

function CyclingWord({ reduced }: { reduced: boolean }) {
  const [word, setWord] = useState(CYCLE_WORD);
  useEffect(() => {
    if (reduced) return;
    let alive = true;
    let timer = 0;
    const shuffleFrames = ["xfdie", "xedfi", "dfixe", "fixde", "fxied"];
    const cycle = () => {
      // Hold the readable word most of the time...
      timer = window.setTimeout(() => {
        if (!alive) return;
        let frame = 0;
        const glitch = () => {
          if (!alive) return;
          if (frame < shuffleFrames.length) {
            setWord(shuffleFrames[frame]!);
            frame += 1;
            timer = window.setTimeout(glitch, 65);
          } else {
            // ...then settle straight back to the readable word.
            setWord(CYCLE_WORD);
            cycle();
          }
        };
        glitch();
      }, 2400);
    };
    cycle();
    return () => {
      alive = false;
      window.clearTimeout(timer);
    };
  }, [reduced]);
  return <span className="whitespace-nowrap">({word})</span>;
}

function MaskLine({
  children,
  delay,
  className,
}: {
  children: React.ReactNode;
  delay: string;
  className?: string;
}) {
  return (
    <span className={cn("premotio-mask block", className)}>
      <span className="premotio-mask-inner block" style={{ animationDelay: delay }}>
        {children}
      </span>
    </span>
  );
}

export function PremotioHero() {
  const reduced = useReducedMotion();
  const heroRef = useRef<HTMLElement | null>(null);
  const innerRef = useRef<HTMLDivElement | null>(null);
  const subRef = useRef<HTMLDivElement | null>(null);

  useScrub(
    heroRef,
    (p) => {
      if (innerRef.current) {
        innerRef.current.style.transform = `translate3d(0, ${-p * 120}px, 0)`;
        innerRef.current.style.opacity = String(1 - p * 0.85);
      }
      if (subRef.current) {
        subRef.current.style.opacity = String(clamp01(p * 3.2));
        subRef.current.style.transform = `translate3d(0, ${(1 - clamp01(p * 3.2)) * 26}px, 0)`;
      }
    },
    reduced,
  );

  return (
    <section
      ref={heroRef}
      className="premotio-stage relative h-[165vh]"
      aria-label="SDM IT Helpdesk"
    >
      <div className="sticky top-0 flex h-dvh flex-col justify-center overflow-hidden px-5 sm:px-10">
        <div ref={innerRef} className="w-full will-change-transform">
          <h1 className="text-[clamp(2.7rem,7.7vw,8rem)] leading-[0.95] font-medium tracking-[-0.035em] text-[var(--text-primary)]">
            <MaskLine delay="0.05s">Every device.</MaskLine>
            <MaskLine delay="0.18s" className="pl-[12vw] sm:pl-[16%]">
              One scan.
            </MaskLine>
            <MaskLine delay="0.31s" className="pl-[22vw] sm:pl-[30%]">
              Problem <CyclingWord reduced={reduced} />
            </MaskLine>
          </h1>

          <div
            ref={subRef}
            className="mt-10 flex flex-col gap-7 will-change-transform sm:mt-14 sm:flex-row sm:items-end sm:justify-between"
            style={{ opacity: 0 }}
          >
            <p className="max-w-md text-lg leading-snug font-medium text-[var(--text-secondary)] sm:text-[1.35rem]">
              Computers, laptops, scanners, CCTV, hard disks, RAM and every
              other IT device on campus — scan its QR label, report the issue,
              track it to closure.
            </p>
            <div className="flex flex-wrap items-center gap-3">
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
        </div>

        <p className="absolute bottom-7 left-5 flex items-center gap-3 text-[11px] font-semibold tracking-[0.22em] text-[var(--text-muted)] uppercase sm:left-10">
          <span aria-hidden="true" className="premotio-scroll-line block h-9 w-px bg-[var(--text-muted)]/60" />
          Scroll
        </p>
        <p className="absolute right-5 bottom-7 hidden items-center gap-2 text-[11px] font-semibold tracking-[0.22em] text-[var(--text-muted)] uppercase sm:right-10 md:flex">
          <QrCode className="size-4" aria-hidden="true" />
          SDM IT Helpdesk
        </p>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Morphing formations — cards spread across the FULL screen           */
/* ------------------------------------------------------------------ */

/** [x, y] fractions of viewport from centre, scale, rotate(deg) */
type Slot = readonly [number, number, number, number];

const FORMATIONS: { word: string; note: string; slots: Slot[] }[] = [
  {
    word: "Support",
    note: "Every registered device, one helpdesk.",
    slots: [
      [-0.44, 0.2, 0.72, -14], [-0.33, -0.08, 0.88, -9], [-0.18, -0.27, 1.02, -5],
      [0, -0.34, 1.16, 0], [0.18, -0.27, 1.02, 5], [0.33, -0.08, 0.88, 9],
      [0.44, 0.2, 0.72, 14], [-0.22, 0.34, 0.66, -6], [0.22, 0.34, 0.66, 6],
    ],
  },
  {
    word: "Monitor",
    note: "CCTV, servers and network — watched in a ring.",
    slots: [
      [0, -0.38, 0.86, 0], [0.26, -0.29, 0.86, 8], [0.4, -0.05, 0.86, 14],
      [0.35, 0.21, 0.86, 8], [0.14, 0.37, 0.86, 3], [-0.14, 0.37, 0.86, -3],
      [-0.35, 0.21, 0.86, -8], [-0.4, -0.05, 0.86, -14], [-0.26, -0.29, 0.86, -8],
    ],
  },
  {
    word: "Repair",
    note: "Staggered grid — each ticket in its place.",
    slots: [
      [-0.35, -0.34, 0.94, 0], [0, -0.27, 0.94, 0], [0.35, -0.34, 0.94, 0],
      [-0.35, -0.02, 0.94, 0], [0, 0.05, 0.94, 0], [0.35, -0.02, 0.94, 0],
      [-0.35, 0.3, 0.94, 0], [0, 0.37, 0.94, 0], [0.35, 0.3, 0.94, 0],
    ],
  },
  {
    word: "Upgrade",
    note: "RAM, SSD, hard disk — scattered needs, sorted.",
    slots: [
      [-0.44, -0.32, 0.78, -11], [-0.09, -0.38, 1.1, 4], [0.32, -0.3, 0.68, 12],
      [-0.38, 0.02, 1.14, 6], [0.02, -0.05, 0.74, -8], [0.42, 0.03, 0.98, -5],
      [-0.3, 0.36, 0.7, 9], [0.11, 0.32, 1.12, -4], [0.45, 0.38, 0.62, 13],
    ],
  },
  {
    word: "Protect",
    note: "A rising trail — from complaint to closure.",
    slots: [
      [-0.45, 0.38, 0.6, -10], [-0.34, 0.29, 0.68, -7], [-0.23, 0.19, 0.76, -5],
      [-0.11, 0.1, 0.84, -2], [0, 0, 0.92, 0], [0.11, -0.1, 1, 2],
      [0.23, -0.19, 1.08, 5], [0.34, -0.29, 1.14, 7], [0.45, -0.38, 1.2, 10],
    ],
  },
];

export function DeviceMorphShowcase() {
  const reduced = useReducedMotion();
  const sectionRef = useRef<HTMLElement | null>(null);
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);
  const wordRefs = useRef<(HTMLLIElement | null)[]>([]);
  const tickRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const holeRef = useRef<HTMLDivElement | null>(null);
  const [activeIdx, setActiveIdx] = useState(0);
  const activeRef = useRef(0);
  const [selected, setSelected] = useState<Device>(DEVICES[0]!);
  const selectedRef = useRef(selected.id);
  useEffect(() => {
    selectedRef.current = selected.id;
  }, [selected]);

  useScrub(
    sectionRef,
    (progress) => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      // Cards first EMERGE FROM THE HOLE, then morph between formations.
      const emergeRaw = clamp01(progress / 0.13);
      const emerge = 1 - Math.pow(1 - emergeRaw, 3);
      const formationProgress = clamp01((progress - 0.13) / 0.87);
      const scaled = formationProgress * (FORMATIONS.length - 1);
      const fromIdx = Math.min(FORMATIONS.length - 2, Math.floor(scaled));
      const frac = smooth(clamp01(scaled - fromIdx));
      const centreX = vw >= 900 ? vw * 0.04 : 0;
      const xFactor = vw >= 900 ? 0.94 : 1;
      if (holeRef.current) {
        // Invisible origin: faint glass ring only while cards emerge, then gone.
        holeRef.current.style.transform = `translate(-50%,-50%) translate3d(${centreX}px,0,0) scale(${0.35 + emerge * 0.85})`;
        holeRef.current.style.opacity = String((1 - emerge) * 0.5);
      }

      DEVICES.forEach((device, i) => {
        const el = cardRefs.current[i];
        if (!el) return;
        const a = FORMATIONS[fromIdx]!.slots[i]!;
        const b = FORMATIONS[fromIdx + 1]!.slots[i]!;
        const slotX = lerp(a[0], b[0], frac);
        const slotY = lerp(a[1], b[1], frac);
        // Staggered emergence: each card leaves the hole a beat after the last.
        const cardEmerge = clamp01(emerge * 1.35 - i * 0.045);
        const ease = 1 - Math.pow(1 - cardEmerge, 3);
        const x = centreX + slotX * vw * xFactor * ease;
        const y = slotY * vh * ease;
        const scale =
          lerp(a[2], b[2], frac) *
          (0.08 + ease * 0.92) *
          (selectedRef.current === device.id ? 1.06 : 1);
        const rotate = lerp(a[3], b[3], frac) + (1 - ease) * 18;
        // Reference motion only: translate + scale + slight tilt, transform-only.
        el.style.transform = `translate(-50%,-50%) translate3d(${x}px,${y}px,0) rotate(${rotate}deg) scale(${scale})`;
        el.style.opacity = String(clamp01(cardEmerge * 1.6));
        el.style.zIndex = selectedRef.current === device.id ? "25" : String(10 + i);
      });

      wordRefs.current.forEach((el, i) => {
        if (!el) return;
        const distance = Math.abs(i - scaled);
        el.style.opacity = String(Math.max(0.07, 1 - distance * 0.44));
        el.style.transform = `translate3d(${Math.max(0, 1 - distance) * 14}px,0,0)`;
        const arrow = el.firstElementChild as HTMLElement | null;
        if (arrow) arrow.style.opacity = i === Math.round(scaled) ? "1" : "0";
      });

      const next = Math.round(scaled);
      tickRefs.current.forEach((el, i) => {
        if (!el) return;
        el.style.width = i === next ? "26px" : "12px";
        el.style.opacity = i === next ? "1" : "0.35";
      });
      if (next !== activeRef.current) {
        activeRef.current = next;
        setActiveIdx(next);
      }
    },
    reduced,
  );

  if (reduced) {
    return (
      <section aria-label="Supported IT devices" className="premotio-stage px-5 py-20 sm:px-10">
        <h2 className="text-5xl font-medium tracking-tight text-[var(--text-primary)] sm:text-7xl">
          Support. Monitor. Repair.
        </h2>
        <div className="mt-10 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
          {DEVICES.map((device, i) => (
            <DevicePoster
              key={device.id}
              device={device}
              index={i}
              selected={selected.id === device.id}
              onSelect={() => setSelected(device)}
            />
          ))}
        </div>
        <p className="mt-6 text-base text-[var(--text-secondary)]">
          <strong className="text-[var(--text-primary)]">{selected.label}</strong> — {selected.issues}
        </p>
      </section>
    );
  }

  const active = FORMATIONS[activeIdx]!;

  return (
    <section
      ref={sectionRef}
      aria-label="Supported IT devices — scroll to morph the formation"
      className="premotio-stage relative h-[620vh]"
    >
      <div className="sticky top-0 h-dvh overflow-hidden">
        {/* the hole the cards come out of */}
        <div
          ref={holeRef}
          aria-hidden="true"
          className="absolute top-1/2 left-1/2 z-[5] size-[min(40vmin,360px)] rounded-full will-change-transform"
          style={{
            background:
              "radial-gradient(circle, transparent 52%, rgba(255,255,255,.65) 68%, rgba(160,185,220,.28) 78%, transparent 82%)",
            transform: "translate(-50%,-50%) scale(.35)",
            opacity: 0.5,
          }}
        />
        {/* tick ruler at the screen edge */}
        <div aria-hidden="true" className="absolute top-1/2 right-4 z-40 flex -translate-y-1/2 flex-col items-end gap-2.5">
          {FORMATIONS.map((f, i) => (
            <span
              key={f.word}
              ref={(el) => {
                tickRefs.current[i] = el;
              }}
              className="block h-[2px] bg-[var(--text-primary)] transition-[width,opacity] duration-300"
              style={{ width: i === 0 ? 26 : 12, opacity: i === 0 ? 1 : 0.35 }}
            />
          ))}
        </div>

        {/* cards spread across the full screen — no containing box */}
        {DEVICES.map((device, i) => (
          <div
            key={device.id}
            ref={(el) => {
              cardRefs.current[i] = el;
            }}
            className="absolute top-1/2 left-1/2 will-change-transform"
            style={{ width: "clamp(108px, 15vw, 208px)" }}
          >
            <DevicePoster
              device={device}
              index={i}
              selected={selected.id === device.id}
              onSelect={() => setSelected(device)}
            />
          </div>
        ))}

        {/* huge word list over the stage, left */}
        <div className="pointer-events-none absolute top-1/2 left-6 z-30 -translate-y-1/2 sm:left-12">
          <ul aria-hidden="true">
            {FORMATIONS.map((f, i) => (
              <li
                key={f.word}
                ref={(el) => {
                  wordRefs.current[i] = el;
                }}
                className="flex items-baseline gap-3 text-[clamp(2.2rem,5.1vw,4.7rem)] leading-[1.06] font-medium tracking-[-0.03em] whitespace-nowrap text-[var(--text-primary)] will-change-transform [text-shadow:0_1px_24px_var(--premotio-bg)]"
                style={{ opacity: i === 0 ? 1 : 0.12 }}
              >
                <span className="text-[0.5em] transition-opacity duration-200" style={{ opacity: i === 0 ? 1 : 0 }}>
                  →
                </span>
                {f.word}
              </li>
            ))}
          </ul>
          <p className="mt-5 hidden max-w-[240px] text-sm leading-relaxed font-medium text-[var(--text-secondary)] md:block">
            {active.note}
          </p>
        </div>

        {/* selected device — plain text, no box */}
        <p className="absolute bottom-7 left-6 z-30 text-sm sm:left-12 sm:text-base">
          <strong className="font-semibold text-[var(--text-primary)]">{selected.label}</strong>
          <span className="text-[var(--text-secondary)]"> — {selected.issues}</span>
        </p>
        <p className="absolute right-5 bottom-7 z-30 hidden text-[11px] font-semibold tracking-[0.22em] text-[var(--text-muted)] uppercase sm:right-10 md:block">
          Tap a card
        </p>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* 3D cylinder carousel — cards standing around a ring, rotating       */
/* on scroll (the reference screenshot: edge-on cards in the centre    */
/* gap, chromatic colour-fringe on card edges)                         */
/* ------------------------------------------------------------------ */

const CYLINDER_COUNT = 20;

export function DeviceCylinder() {
  const reduced = useReducedMotion();
  const sectionRef = useRef<HTMLElement | null>(null);
  const ringRef = useRef<HTMLDivElement | null>(null);
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);
  const cards = Array.from(
    { length: CYLINDER_COUNT },
    (_, i) => DEVICES[i % DEVICES.length]!,
  );

  useScrub(
    sectionRef,
    (progress) => {
      // Start half a step off so the front centre is a gap, like the
      // reference frame; rotate ~1.5 turns across the pinned scene.
      const rotation = 9 + progress * -560;
      if (ringRef.current) {
        const scale = 0.94 + Math.sin(progress * Math.PI) * 0.1;
        ringRef.current.style.transform = `rotateX(-5deg) rotateY(${rotation}deg) scale(${scale})`;
      }
      // Shade far-side cards down, front cards full — depth without blur.
      cardRefs.current.forEach((el, i) => {
        if (!el) return;
        const angle = ((i * 360) / CYLINDER_COUNT + rotation) * (Math.PI / 180);
        const facing = Math.cos(angle);
        el.style.opacity = String(0.5 + ((facing + 1) / 2) * 0.5);
      });
    },
    reduced,
  );

  return (
    <section
      ref={sectionRef}
      aria-label="IT devices in a rotating 3D ring — scroll to rotate"
      className="premotio-stage relative h-[340vh]"
    >
      <div className="sticky top-0 h-dvh overflow-hidden [perspective:1250px]">
        <p className="absolute top-24 left-6 z-20 text-[11px] font-semibold tracking-[0.22em] text-[var(--text-muted)] uppercase sm:left-12">
          Every device · in orbit
        </p>
        <div
          ref={ringRef}
          className="absolute top-1/2 left-1/2 h-0 w-0 will-change-transform [transform-style:preserve-3d]"
          style={{ transform: "rotateX(-5deg) rotateY(9deg)" }}
        >
          {cards.map((device, i) => {
            const angle = (i * 360) / CYLINDER_COUNT;
            return (
              <div
                key={`${device.id}-${i}`}
                ref={(el) => {
                  cardRefs.current[i] = el;
                }}
                className="absolute top-0 left-0 rounded-[18px] will-change-transform [backface-visibility:visible]"
                style={{
                  width: "clamp(118px, 14.5vw, 198px)",
                  transform: `translate(-50%,-50%) rotateY(${angle}deg) translateZ(clamp(205px, 30vw, 435px))`,
                  boxShadow:
                    "-5px 0 16px rgba(255,45,120,.20), 5px 0 16px rgba(0,190,255,.20), 0 26px 50px rgba(15,23,42,.20)",
                }}
              >
                <DevicePoster device={device} index={i % DEVICES.length} simple />
              </div>
            );
          })}
        </div>
        <p className="absolute bottom-7 left-1/2 z-20 w-max max-w-[92vw] -translate-x-1/2 text-center text-sm text-[var(--text-secondary)] sm:text-base">
          <strong className="font-semibold text-[var(--text-primary)]">
            Computers · Laptops · CCTV · Hard Disk · RAM
          </strong>{" "}
          — keep scrolling, the ring turns.
        </p>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Split scene — hard-edged diagonal card field, pinned text           */
/* ------------------------------------------------------------------ */

export function DiagonalDeviceField() {
  const reduced = useReducedMotion();
  const sectionRef = useRef<HTMLElement | null>(null);
  const fieldRef = useRef<HTMLDivElement | null>(null);
  const field = [...DEVICES, ...DEVICES, ...DEVICES];

  useScrub(
    sectionRef,
    (p) => {
      if (fieldRef.current) {
        fieldRef.current.style.transform = `translate(-50%,-50%) rotate(-19deg) translate3d(${-p * 240}px, ${-p * 520}px, 0) scale(1.15)`;
      }
    },
    reduced,
  );

  return (
    <section ref={sectionRef} aria-label="What the helpdesk covers" className="premotio-stage relative h-[300vh]">
      <div className="sticky top-0 grid h-dvh grid-rows-[46%_54%] overflow-hidden md:grid-cols-2 md:grid-rows-1">
        {/* left half: full-bleed diagonal field, hard edge, no box */}
        <div className="relative overflow-hidden" aria-hidden="true">
          <div
            ref={fieldRef}
            className="absolute top-1/2 left-1/2 grid w-[135%] grid-cols-3 gap-5 will-change-transform"
            style={{ transform: "translate(-50%,-50%) rotate(-19deg) scale(1.15)" }}
          >
            {field.map((device, i) => (
              <DevicePoster key={`${device.id}-${i}`} device={device} index={i % DEVICES.length} simple />
            ))}
          </div>
        </div>

        <div className="flex items-center px-5 pb-12 sm:px-12 md:pb-0">
          <div className="max-w-xl">
            <p className="glass-surface inline-flex rounded-full px-4 py-1.5 text-xs font-semibold tracking-wide text-[var(--text-secondary)] uppercase">
              QR asset registry
            </p>
            <h2 className="mt-6 text-[clamp(2.4rem,5.2vw,4.6rem)] leading-[1.0] font-medium tracking-[-0.03em] text-[var(--text-primary)]">
              Every asset has a name. Every issue has a ticket.
            </h2>
            <p className="mt-6 max-w-lg text-lg leading-snug font-medium text-[var(--text-secondary)]">
              Each computer, printer, camera and scanner carries a unique QR
              label. Scan it and the complaint lands against the exact device,
              department and location — with SLA timers and a private tracking
              code for the person who reported it.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <a
                href="#track"
                className="glass-btn-motion inline-flex min-h-12 items-center gap-2 rounded-full bg-[var(--text-primary)] px-7 text-sm font-semibold text-[var(--bg-canvas-elevated)]"
              >
                Track a ticket
                <ArrowRight className="size-4" aria-hidden="true" />
              </a>
              <Link
                href="/dashboard"
                className="glass-surface glass-btn-motion inline-flex min-h-12 items-center rounded-full px-7 text-sm font-semibold text-[var(--text-primary)]"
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
  const trackRef = useRef<HTMLParagraphElement | null>(null);
  const wordRefs = useRef<(HTMLSpanElement | null)[]>([]);

  useScrub(
    sectionRef,
    (p) => {
      if (trackRef.current) {
        trackRef.current.style.transform = `translate3d(${lerp(3, -76, p)}%,0,0)`;
      }
      wordRefs.current.forEach((el, i) => {
        if (!el) return;
        const lit = clamp01(p * HEADLINE_WORDS.length * 1.18 - i + 0.6);
        el.style.opacity = String(0.13 + lit * 0.87);
      });
    },
    reduced,
  );

  return (
    <section ref={sectionRef} aria-label="Scan it. Report it. Track it." className="premotio-stage relative h-[260vh]">
      <div className="sticky top-0 flex h-dvh items-center overflow-hidden">
        <p
          ref={trackRef}
          aria-hidden="true"
          className="text-[clamp(4rem,12.5vw,12rem)] leading-none font-medium tracking-[-0.035em] whitespace-nowrap text-[var(--text-primary)] will-change-transform"
        >
          {HEADLINE_WORDS.map((word, i) => (
            <span
              key={`${word}-${i}`}
              ref={(el) => {
                wordRefs.current[i] = el;
              }}
              className="mr-[0.3em]"
              style={{ opacity: 0.13 }}
            >
              {word}
            </span>
          ))}
        </p>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Numbered steps — active/faded column + glass ticket mock            */
/* ------------------------------------------------------------------ */

const STEPS = [
  { title: "Scan the QR label", body: "Point your phone camera at the sticker on the workstation, printer, scanner or camera. The device and department are identified instantly.", mock: "QR · SDM-ASSET-1042", lines: ["Desktop Workstation", "OPD Block · Room 12", "Status: Active"] },
  { title: "Describe the issue", body: "Add one complaint or several in a single ticket — no boot, paper jam, feed lost — each with its own priority.", mock: "TKT-2027-000128", lines: ["Item 1 · No display", "Item 2 · Keyboard fault", "Priority: High"] },
  { title: "Technician assigned", body: "The helpdesk assigns a technician, SLA timers start, and work notes keep everyone in the loop.", mock: "Assigned · SLA running", lines: ["Technician: IT Support", "Response due: 4 working hrs", "Escalation: automatic"] },
  { title: "Track it to closure", body: "Use your ticket reference and private tracking code to follow progress, confirm the fix, or reopen if needed.", mock: "Resolved · confirm fix", lines: ["RAM replaced · 16 GB", "Boot test passed", "Confirm or reopen"] },
];

const STEP_COLORS = ["#2563eb", "#7c3aed", "#d97706", "#16a34a"];

/** Animated visual inside the ticket mock, one per step. */
function StepVisual({ step }: { step: number }) {
  const color = STEP_COLORS[step]!;
  return (
    <div
      key={step}
      className="relative mt-3 flex h-24 items-center justify-center sm:mt-6 sm:h-40 overflow-hidden rounded-3xl border border-[var(--glass-border)]"
      style={{ background: `linear-gradient(140deg, ${color}26, transparent 62%)` }}
      aria-hidden="true"
    >
      <div
        className="steps-glow absolute -top-10 -right-8 size-44 rounded-full blur-3xl"
        style={{ background: `${color}45` }}
      />
      {step === 0 && (
        <div className="steps-pop relative">
          <div className="grid grid-cols-5 gap-1.5 rounded-2xl bg-white p-3 shadow-lg">
            {Array.from({ length: 25 }, (_, i) => (
              <span
                key={i}
                className="size-3 rounded-[3px]"
                style={{ background: (i * 7 + 3) % 3 === 0 ? "#e2e8f0" : "#0f172a" }}
              />
            ))}
          </div>
          <span className="absolute -inset-3 rounded-[22px] border-2 border-dashed" style={{ borderColor: color }} />
          <span
            className="steps-scanline absolute top-1/2 right-[-18px] left-[-18px] h-[3px] rounded-full shadow-[0_0_14px_2px]"
            style={{ background: color, color }}
          />
        </div>
      )}
      {step === 1 && (
        <div className="steps-rise relative w-64 max-w-[80%] space-y-3 rounded-2xl bg-white/85 p-4 shadow-lg backdrop-blur">
          {[92, 74, 56].map((w, i) => (
            <div key={w} className="relative h-3 overflow-hidden rounded-full bg-slate-200" style={{ width: `${w}%` }}>
              <span className="steps-shimmer absolute inset-0 bg-gradient-to-r from-transparent via-white to-transparent" style={{ animationDelay: `${i * 0.22}s` }} />
            </div>
          ))}
          <div className="flex items-center gap-2 pt-1">
            <span className="steps-pop rounded-full px-2.5 py-1 text-[11px] font-bold text-white" style={{ background: color, animationDelay: ".35s" }}>
              Priority: High
            </span>
            <span className="steps-blink inline-block h-4 w-[2px] bg-slate-700" />
          </div>
        </div>
      )}
      {step === 2 && (
        <div className="relative flex items-center gap-5">
          <span className="relative flex size-20 items-center justify-center">
            <span className="steps-pulse-ring absolute inset-0 rounded-full border-2" style={{ borderColor: color }} />
            <span className="steps-pulse-ring absolute inset-0 rounded-full border-2" style={{ borderColor: color, animationDelay: ".65s" }} />
            <span className="steps-pop relative flex size-16 items-center justify-center rounded-full text-white shadow-lg" style={{ background: color }}>
              <Wrench className="size-7" />
            </span>
          </span>
          <div className="space-y-2">
            <p className="steps-rise text-sm font-bold text-[var(--text-primary)]">IT Support assigned</p>
            <div className="h-2 w-36 overflow-hidden rounded-full bg-slate-200">
              <div className="h-full w-2/3 rounded-full" style={{ background: color }} />
            </div>
            <p className="text-xs font-medium text-[var(--text-secondary)]">SLA timer running…</p>
          </div>
        </div>
      )}
      {step === 3 && (
        <div className="relative flex flex-col items-center gap-3">
          <span className="steps-pop relative flex size-20 items-center justify-center rounded-full text-white shadow-lg" style={{ background: color }}>
            <svg viewBox="0 0 52 52" className="size-11" fill="none" aria-hidden="true">
              <path className="steps-check" d="M14 27l8 8 16-18" stroke="white" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
          <p className="steps-rise text-sm font-bold text-[var(--text-primary)]" style={{ animationDelay: ".3s" }}>
            Fixed — confirm to close
          </p>
          {["#f59e0b", "#3b82f6", "#ec4899", "#22c55e"].map((c, i) => (
            <span
              key={c}
              className="steps-float absolute size-2 rounded-full"
              style={{ background: c, left: `${-34 + i * 52}px`, top: `${-8 + (i % 2) * 56}px`, animationDelay: `${i * 0.4}s` }}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export function HowItWorksSteps() {
  const reduced = useReducedMotion();
  const sectionRef = useRef<HTMLElement | null>(null);
  const stepRefs = useRef<(HTMLLIElement | null)[]>([]);
  const mockRef = useRef<HTMLDivElement | null>(null);
  const railRef = useRef<HTMLDivElement | null>(null);
  const [activeIdx, setActiveIdx] = useState(0);
  const activeRef = useRef(0);

  useScrub(
    sectionRef,
    (p) => {
      const scaled = p * (STEPS.length - 1);
      stepRefs.current.forEach((el, i) => {
        if (!el) return;
        const distance = Math.abs(i - scaled);
        el.style.opacity = String(Math.max(0.16, 1 - distance * 0.56));
        el.style.transform = `translate3d(${Math.max(0, 14 - distance * 14)}px,0,0) scale(${1 - Math.min(distance, 1) * 0.035})`;
      });
      if (mockRef.current) {
        // Gentle 3D tilt + lift as the steps progress
        const tilt = Math.sin(p * Math.PI * 2) * 4;
        mockRef.current.style.transform = `perspective(1100px) rotateY(${tilt}deg) rotateX(${Math.cos(p * Math.PI * 2) * 2.4}deg) translateY(${Math.sin(p * Math.PI) * -10}px)`;
      }
      if (railRef.current) railRef.current.style.height = `${p * 100}%`;
      const next = Math.min(STEPS.length - 1, Math.round(scaled));
      if (next !== activeRef.current) {
        activeRef.current = next;
        setActiveIdx(next);
      }
    },
    reduced,
  );

  const active = STEPS[activeIdx]!;
  const color = STEP_COLORS[activeIdx]!;

  return (
    <section ref={sectionRef} aria-label="How it works" className="premotio-stage relative h-[380vh]">
      <div className="sticky top-0 flex h-svh items-center overflow-hidden px-4 py-14 sm:px-12 sm:py-20">
        <div
          aria-hidden="true"
          className="steps-glow pointer-events-none absolute top-1/4 left-[8%] size-96 rounded-full opacity-50 blur-3xl transition-colors duration-700"
          style={{ background: `${color}2e` }}
        />
        <div className="relative mx-auto grid w-full max-w-7xl items-center gap-5 md:grid-cols-[52%_48%] md:gap-10">
          <div
            ref={mockRef}
            className="glass-surface-elevated relative order-2 overflow-hidden rounded-[24px] p-5 will-change-transform sm:rounded-[28px] sm:p-9 md:order-1"
            aria-hidden="true"
          >
            <div className="flex items-center justify-between gap-3">
              <span key={activeIdx} className="steps-rise inline-flex items-center gap-2 text-base font-semibold text-[var(--text-primary)]">
                <QrCode className="size-6" style={{ color }} />
                {active.mock}
              </span>
              <span className="rounded-full border border-[var(--glass-border)] bg-[var(--glass-bg-subtle)] px-3 py-1 text-xs font-medium text-[var(--text-secondary)]">
                Step {activeIdx + 1} / {STEPS.length}
              </span>
            </div>

            <StepVisual step={activeIdx} />

            <div key={`lines-${activeIdx}`} className="mt-4 space-y-2.5 sm:mt-6 sm:space-y-3">
              {active.lines.map((line, i) => (
                <div
                  key={line}
                  className="steps-rise flex items-center gap-3 rounded-2xl border border-[var(--glass-border)] bg-[var(--glass-bg-subtle)] px-4 py-3 text-sm font-medium text-[var(--text-primary)] sm:py-4 sm:text-[15px]"
                  style={{ animationDelay: `${i * 0.13}s`, opacity: 1 - i * 0.14 }}
                >
                  <span className="size-2 shrink-0 rounded-full" style={{ background: color }} />
                  {line}
                </div>
              ))}
            </div>
            <div className="mt-5 h-1.5 overflow-hidden sm:mt-7 rounded-full bg-[var(--glass-bg-subtle)]">
              <div
                className="h-full rounded-full transition-[width,background-color] duration-500"
                style={{ width: `${((activeIdx + 1) / STEPS.length) * 100}%`, background: color }}
              />
            </div>
          </div>

          <div className="relative order-1 md:order-2">
            <div aria-hidden="true" className="absolute top-2 bottom-2 left-[17px] hidden w-[3px] overflow-hidden rounded-full bg-black/[0.07] md:block">
              <div ref={railRef} className="w-full rounded-full transition-[background-color] duration-500" style={{ height: "0%", background: color }} />
            </div>
            <ol className="space-y-3.5 md:space-y-9">
              {STEPS.map((step, i) => (
                <li
                  key={step.title}
                  ref={(el) => {
                    stepRefs.current[i] = el;
                  }}
                  className="relative will-change-transform"
                  style={{ opacity: i === 0 ? 1 : 0.25 }}
                >
                  <p className="flex items-center gap-3.5">
                    <span
                      className="z-10 inline-flex size-9 shrink-0 items-center justify-center rounded-full border text-xs font-bold transition-all duration-500"
                      style={
                        i < activeIdx
                          ? { background: STEP_COLORS[i], borderColor: "transparent", color: "#fff" }
                          : i === activeIdx
                            ? { background: color, borderColor: "transparent", color: "#fff", boxShadow: `0 8px 22px ${color}66`, transform: "scale(1.14)" }
                            : { background: "var(--glass-bg-subtle)", borderColor: "var(--glass-border-strong)", color: "var(--text-primary)" }
                      }
                    >
                      {i < activeIdx ? <Check className="size-4" /> : String(i + 1).padStart(2, "0")}
                    </span>
                    <span className="text-xl font-medium tracking-tight text-[var(--text-primary)] sm:text-[2rem]">
                      {step.title}
                    </span>
                    {i === activeIdx && <ClipboardList className="steps-pop size-5 shrink-0" style={{ color }} aria-hidden="true" />}
                  </p>
                  <p
                    className={cn(
                      "mt-1.5 pl-[3.25rem] text-sm leading-relaxed text-[var(--text-secondary)] sm:mt-2 sm:text-base",
                      i === activeIdx ? "block" : "hidden md:block",
                    )}
                  >
                    {step.body}
                  </p>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Final CTA mirrors the hero + giant wordmark footer                  */
/* ------------------------------------------------------------------ */

export function FinalCta() {
  const reduced = useReducedMotion();
  return (
    <section className="premotio-stage relative overflow-hidden px-5 py-28 sm:px-10 sm:py-36">
      <div className="mx-auto max-w-7xl">
        <h2 className="text-[clamp(2.7rem,7.7vw,8rem)] leading-[0.95] font-medium tracking-[-0.035em] text-[var(--text-primary)]">
          <span className="block">Device down?</span>
          <span className="block pl-[12vw] sm:pl-[16%]">Scan it.</span>
          <span className="block pl-[22vw] sm:pl-[30%]">
            Get it <CyclingWord reduced={reduced} />
          </span>
        </h2>
        <div className="mt-12 flex flex-col items-start gap-7 sm:flex-row sm:items-end sm:justify-between">
          <p className="max-w-md text-lg leading-snug font-medium text-[var(--text-secondary)]">
            One scan raises the ticket against the exact asset — computer,
            laptop, scanner, CCTV, hard disk, RAM or anything else with a label.
          </p>
          <div className="flex flex-wrap gap-3">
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
      </div>
    </section>
  );
}

export function GiantWordmarkFooter() {
  return (
    <footer className="relative overflow-hidden bg-[#0b0f16] px-5 pt-12 pb-6 text-white sm:px-10">
      <div className="mx-auto max-w-7xl">
        <div className="flex flex-wrap items-start justify-between gap-8 text-sm">
          <p className="max-w-xs leading-relaxed text-white/60">
            SDM IT Helpdesk — QR-based asset ticketing for the college &amp;
            hospital. Developed by{" "}
            <strong className="font-semibold text-white">Darshan Rao</strong>.
          </p>
          <nav aria-label="Footer" className="flex gap-12">
            <span className="flex flex-col gap-2.5">
              <span className="text-xs font-semibold tracking-wide text-white/40 uppercase">Helpdesk</span>
              <a href="#track" className="text-white/70 hover:text-white">Track ticket</a>
              <Link href="/dashboard" className="text-white/70 hover:text-white">Console</Link>
              <Link href="/login" className="text-white/70 hover:text-white">Sign in</Link>
            </span>
            <span className="hidden flex-col gap-2.5 sm:flex">
              <span className="text-xs font-semibold tracking-wide text-white/40 uppercase">Devices</span>
              <span className="text-white/70">Computers · Laptops</span>
              <span className="text-white/70">CCTV · Scanners</span>
              <span className="text-white/70">Hard disk · RAM</span>
            </span>
          </nav>
        </div>
        <p
          aria-hidden="true"
          className="mt-10 text-center text-[clamp(3.4rem,13vw,12.5rem)] leading-[0.88] font-bold tracking-[-0.045em] whitespace-nowrap text-white select-none"
        >
          sdm helpdesk
        </p>
        <p className="mt-5 text-center text-xs text-white/35">
          SDM Institute of Ayurveda &amp; Hospital · IT Support &amp; Asset Ticketing
        </p>
      </div>
    </footer>
  );
}

/* ------------------------------------------------------------------ */
/* ONE continuous card system, exactly like the reference video:       */
/* hero cards float scattered over the headline -> converge into the   */
/* 3D cylinder -> unroll into the diagonal grid plane -> tilted band   */
/* carousel -> flat ring -> fields -> fanned stack. Same 18 device     */
/* cards the whole way, scroll-scrubbed, transform-only.               */
/* ------------------------------------------------------------------ */

interface CardState {
  x: number; // fraction of viewport width from centre
  y: number; // fraction of viewport height from centre
  z: number; // px
  rx: number;
  ry: number;
  rz: number;
  s: number;
  o: number;
}

const MEGA_COUNT = 18;
const MEGA_WORDS = ["Carousels", "Rings", "Grids", "Rolls", "Fields", "Reveals", "Trails"];
/** segment boundaries in scroll progress */
const MEGA_BOUNDS = [0, 0.16, 0.32, 0.47, 0.59, 0.71, 0.86, 1];

function seeded(i: number, salt: number) {
  const v = Math.sin(i * 12.9898 + salt * 78.233) * 43758.5453;
  return v - Math.floor(v);
}

function megaState(
  stage: number,
  i: number,
  vw: number,
  vh: number,
  spin: number,
): CardState {
  const angle = (i * 360) / MEGA_COUNT;
  const rad = (angle * Math.PI) / 180;
  switch (stage) {
    case 0: {
      // Hero: scattered floating cards over the whole screen
      return {
        x: (seeded(i, 1) - 0.5) * 0.92,
        y: (seeded(i, 2) - 0.5) * 0.82,
        z: (seeded(i, 3) - 0.5) * 260,
        rx: (seeded(i, 4) - 0.5) * 56,
        ry: (seeded(i, 5) - 0.5) * 70,
        rz: (seeded(i, 6) - 0.5) * 58,
        s: 0.52 + seeded(i, 7) * 0.42,
        o: 1,
      };
    }
    case 1: {
      // 3D cylinder ring, front-centre gap, rotating with scroll
      const a = rad + spin;
      const radius = Math.min(vw * 0.33, 460);
      return {
        x: (Math.sin(a) * radius) / vw,
        y: 0.01,
        z: Math.cos(a) * radius - radius * 0.35,
        rx: -4,
        ry: angle + (spin * 180) / Math.PI,
        rz: 0,
        s: 0.98,
        o: 0.55 + ((Math.cos(a) + 1) / 2) * 0.45,
      };
    }
    case 2: {
      // Diagonal grid plane filling the left half
      const col = i % 6;
      const row = Math.floor(i / 6);
      return {
        x: -0.44 + col * 0.105 + row * 0.035,
        y: -0.3 + row * 0.27 - col * 0.035,
        z: -col * 26 - row * 40,
        rx: 46,
        ry: -12,
        rz: -17,
        s: 1.02,
        o: 1,
      };
    }
    case 3: {
      // Tilted horizontal band carousel, right side
      const a = rad + spin * 0.7;
      return {
        x: 0.23 + Math.sin(a) * 0.27,
        y: Math.cos(a) * 0.14,
        z: Math.cos(a) * 190,
        rx: 16,
        ry: -Math.cos(a) * 58,
        rz: Math.sin(a) * 7,
        s: 0.86,
        o: 0.6 + ((Math.cos(a) + 1) / 2) * 0.4,
      };
    }
    case 4: {
      // Flat ring circle, right side, cards tangent to the circle
      const a = rad - Math.PI / 2 + spin * 0.35;
      return {
        x: 0.24 + Math.cos(a) * 0.185,
        y: Math.sin(a) * 0.35,
        z: 0,
        rx: 0,
        ry: 0,
        rz: (a * 180) / Math.PI + 90,
        s: 0.78,
        o: 1,
      };
    }
    case 5: {
      // Fields: scattered cards, right side, mixed sizes
      return {
        x: 0.02 + seeded(i, 11) * 0.44,
        y: (seeded(i, 12) - 0.5) * 0.78,
        z: (seeded(i, 13) - 0.5) * 320,
        rx: (seeded(i, 14) - 0.5) * 34,
        ry: (seeded(i, 15) - 0.5) * 44,
        rz: (seeded(i, 16) - 0.5) * 30,
        s: 0.5 + seeded(i, 17) * 0.85,
        o: 1,
      };
    }
    default: {
      // Fanned stack, centre
      const off = i - (MEGA_COUNT - 1) / 2;
      return {
        x: 0.17 + off * 0.0045,
        y: off * 0.002,
        z: i * 3,
        rx: 0,
        ry: off * -0.55,
        rz: -6 + off * 0.85,
        s: 1.22,
        o: 1,
      };
    }
  }
}

export function PremotioMegaScene() {
  const reduced = useReducedMotion();
  const sectionRef = useRef<HTMLElement | null>(null);
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);
  const heroRef = useRef<HTMLDivElement | null>(null);
  const gridTextRef = useRef<HTMLDivElement | null>(null);
  const wordsRef = useRef<HTMLDivElement | null>(null);
  const wordRefs = useRef<(HTMLLIElement | null)[]>([]);
  const stackTextRef = useRef<HTMLParagraphElement | null>(null);
  const cards = Array.from(
    { length: MEGA_COUNT },
    (_, i) => DEVICES[i % DEVICES.length]!,
  );

  useScrub(
    sectionRef,
    (progress) => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const now = performance.now();

      // Which segment, and eased local progress with a hold at each scene
      let seg = 0;
      while (seg < MEGA_BOUNDS.length - 2 && progress > MEGA_BOUNDS[seg + 1]!) seg += 1;
      const segStart = MEGA_BOUNDS[seg]!;
      const segEnd = MEGA_BOUNDS[seg + 1]!;
      const local = clamp01((progress - segStart) / (segEnd - segStart));
      const t = smooth(clamp01((local - 0.14) / 0.72));
      const spin = progress * Math.PI * 2.6;
      const zoomPulse =
        progress > 0.71 && progress < 0.86
          ? 1 + Math.sin(((progress - 0.71) / 0.15) * Math.PI) * 0.3
          : 1;

      for (let i = 0; i < MEGA_COUNT; i += 1) {
        const el = cardRefs.current[i];
        if (!el) continue;
        const a = megaState(seg, i, vw, vh, spin);
        const b = megaState(seg + 1, i, vw, vh, spin);
        let x = lerp(a.x, b.x, t) * vw;
        let y = lerp(a.y, b.y, t) * vh;
        let rz = lerp(a.rz, b.rz, t);
        // Idle float while in the hero, like the video's opening seconds
        if (progress < 0.16) {
          const drift = 1 - progress / 0.16;
          y += Math.sin(now / 950 + i * 1.7) * 11 * drift;
          x += Math.cos(now / 1250 + i * 2.3) * 8 * drift;
          rz += Math.sin(now / 1400 + i) * 4 * drift;
        }
        const z = lerp(a.z, b.z, t);
        const rx = lerp(a.rx, b.rx, t);
        const ry = lerp(a.ry, b.ry, t);
        const s = lerp(a.s, b.s, t) * zoomPulse;
        el.style.transform = `translate(-50%,-50%) translate3d(${x}px,${y}px,${z}px) rotateX(${rx}deg) rotateY(${ry}deg) rotateZ(${rz}deg) scale(${s})`;
        el.style.opacity = String(lerp(a.o, b.o, t));
      }

      // Text choreography
      if (heroRef.current) {
        const fade = 1 - clamp01((progress - 0.07) / 0.07);
        heroRef.current.style.opacity = String(fade);
        heroRef.current.style.transform = `translate3d(0,${(1 - fade) * -70}px,0)`;
        heroRef.current.style.pointerEvents = fade > 0.4 ? "auto" : "none";
      }
      if (gridTextRef.current) {
        const inOut =
          clamp01((progress - 0.33) / 0.05) * (1 - clamp01((progress - 0.45) / 0.05));
        gridTextRef.current.style.opacity = String(inOut);
        gridTextRef.current.style.transform = `translate3d(${(1 - inOut) * 60}px,0,0)`;
      }
      if (wordsRef.current) {
        const show = clamp01((progress - 0.49) / 0.05) * (1 - clamp01((progress - 0.845) / 0.045));
        wordsRef.current.style.opacity = String(show);
      }
      const activeWord =
        progress < 0.59 ? 0
        : progress < 0.71 ? 1
        : progress < 0.76 ? 2
        : progress < 0.81 ? 3
        : progress < 0.86 ? 4
        : progress < 0.93 ? 5
        : 6;
      wordRefs.current.forEach((el, i) => {
        if (!el) return;
        const distance = Math.abs(i - activeWord);
        el.style.opacity = String(Math.max(0.1, 1 - distance * 0.34));
        const arrow = el.firstElementChild as HTMLElement | null;
        if (arrow) arrow.style.opacity = i === activeWord ? "1" : "0";
      });
      if (stackTextRef.current) {
        const p = clamp01((progress - 0.885) / 0.115);
        stackTextRef.current.style.opacity = String(clamp01(p * 3));
        stackTextRef.current.style.transform = `translate3d(${lerp(26, -36, p)}vw,0,0)`;
      }
    },
    reduced,
  );

  return (
    <section
      ref={sectionRef}
      aria-label="SDM IT Helpdesk — scroll through the device animation"
      className="premotio-stage relative h-[1050vh]"
    >
      <div className="sticky top-0 h-dvh overflow-hidden [perspective:1300px]">
        {/* Hero headline, two blocks like the video */}
        <div ref={heroRef} className="absolute inset-0 z-10 will-change-transform">
          <h1 className="absolute top-[13%] left-5 text-[clamp(2.5rem,6.4vw,6.6rem)] leading-[0.98] font-medium tracking-[-0.035em] text-[var(--text-primary)] sm:left-10">
            Every device
            <span className="block">already tagged</span>
          </h1>
          <p className="absolute top-[13%] right-5 text-right text-[clamp(2.5rem,6.4vw,6.6rem)] leading-[0.98] font-medium tracking-[-0.035em] text-[var(--text-primary)] sm:right-10">
            Now get it
            <span className="block">
              <CyclingWord reduced={reduced} />
            </span>
          </p>
          <div className="absolute inset-x-5 bottom-24 flex flex-wrap items-end justify-between gap-5 sm:inset-x-10">
            <p className="max-w-[240px] text-sm leading-snug font-semibold text-[var(--text-primary)]">
              SDM IT Helpdesk turns a QR scan into a tracked ticket — no staff
              account needed.
            </p>
            <p className="hidden max-w-[240px] text-sm leading-snug font-semibold text-[var(--text-primary)] md:block">
              Scan the label. Pick the issue. Take it as far as closure.
            </p>
            <p className="text-sm font-semibold text-[var(--text-primary)]">
              No account required
            </p>
          </div>
          <div className="absolute bottom-8 left-1/2 flex -translate-x-1/2 flex-wrap justify-center gap-3">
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

        {/* The one continuous card system */}
        <div className="absolute inset-0 z-20 [transform-style:preserve-3d]">
          {cards.map((device, i) => (
            <div
              key={`${device.id}-${i}`}
              ref={(el) => {
                cardRefs.current[i] = el;
              }}
              className="absolute top-1/2 left-1/2 rounded-[16px] will-change-transform [backface-visibility:visible]"
              style={{
                width: "clamp(104px, 13.5vw, 186px)",
                boxShadow:
                  "-3px 0 10px rgba(255,45,120,.12), 3px 0 10px rgba(0,190,255,.12)",
              }}
            >
              <DevicePoster device={device} index={i % DEVICES.length} simple />
            </div>
          ))}
        </div>

        {/* Grid scene text, right */}
        <div
          ref={gridTextRef}
          className="pointer-events-none absolute top-1/2 right-5 z-30 w-[min(430px,86vw)] -translate-y-1/2 opacity-0 will-change-transform sm:right-12"
        >
          <h2 className="text-[clamp(2.4rem,5.4vw,5rem)] leading-[1.0] font-medium tracking-[-0.03em] text-[var(--text-primary)]">
            Start with one scan
          </h2>
          <p className="mt-5 max-w-sm text-base leading-snug font-medium text-[var(--text-secondary)] sm:text-lg">
            Every computer, laptop, scanner, CCTV camera, hard disk and RAM
            stick carries its own QR label.
          </p>
          <p className="mt-4 max-w-sm text-sm font-semibold text-[var(--text-primary)]">
            Pick the device. Drop in the issue. Skip the phone calls.
          </p>
        </div>

        {/* Preset word list, left */}
        <div
          ref={wordsRef}
          className="pointer-events-none absolute top-1/2 left-6 z-30 -translate-y-1/2 opacity-0 sm:left-12"
        >
          <ul aria-hidden="true">
            {MEGA_WORDS.map((word, i) => (
              <li
                key={word}
                ref={(el) => {
                  wordRefs.current[i] = el;
                }}
                className="flex items-baseline gap-3 text-[clamp(2.1rem,5vw,4.6rem)] leading-[1.12] font-medium tracking-[-0.03em] whitespace-nowrap text-[var(--text-primary)]"
                style={{ opacity: i === 0 ? 1 : 0.16 }}
              >
                <span className="text-[0.52em] transition-opacity duration-200" style={{ opacity: i === 0 ? 1 : 0 }}>
                  →
                </span>
                {word}
              </li>
            ))}
          </ul>
        </div>

        {/* Stack scene travelling line */}
        <p
          ref={stackTextRef}
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-0 z-30 text-[clamp(2.6rem,6.5vw,6rem)] font-medium tracking-[-0.03em] whitespace-nowrap text-[var(--text-primary)] opacity-0 will-change-transform"
        >
          Take the shortcut. <CyclingWord reduced={reduced} />
        </p>

        {/* tick ruler */}
        <div aria-hidden="true" className="absolute top-1/2 right-3 z-40 flex -translate-y-1/2 flex-col gap-[7px]">
          {Array.from({ length: 28 }, (_, i) => (
            <span key={i} className="block h-px w-2.5 bg-[var(--text-muted)]/45" />
          ))}
        </div>
      </div>
    </section>
  );
}

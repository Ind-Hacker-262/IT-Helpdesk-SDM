"use client";

import Link from "next/link";
import { useEffect, useRef, useSyncExternalStore } from "react";

const DEVICES = [
  ["Computers", "Workstation", "#3b82f6,#1e3a8a", "M12 18h76v50H12zM40 68l-5 16h30l-5-16M28 84h44"],
  ["Laptops", "Portable", "#8b5cf6,#4c1d95", "M22 24h56v42H22zM22 66L8 80h84L78 66M42 74h16"],
  ["Scanners", "Imaging", "#14b8a6,#115e59", "M14 50h72v28H14zM20 50l8-26h56L74 50M24 64h40M72 64h4"],
  ["CCTV", "Security", "#f59e0b,#b45309", "M14 30l58 14-7 24-58-14zM72 50l16 4-4 14-16-4M34 61v21H14M22 42l16 4"],
  ["Hard Disk", "Storage", "#f43f5e,#881337", "M24 10h52v80H24zM50 20a22 22 0 1 0 .1 0M50 38a4 4 0 1 0 .1 0M34 80l14-34"],
  ["RAM", "Memory", "#06b6d4,#155e75", "M8 32h84v32H56v-6h-8v6H8zM18 40h12v14H18zM38 40h12v14H38zM58 40h12v14H58zM16 64v8M30 64v8M70 64v8M84 64v8"],
  ["Printers", "Output", "#6366f1,#312e81", "M28 36V12h44v24M14 36h72v34H72M28 70H14V36M28 58h44v30H28zM38 70h24M38 78h18"],
  ["Servers", "Data centre", "#64748b,#1e293b", "M18 12h64v22H18zM18 39h64v22H18zM18 66h64v22H18zM28 23h4M28 50h4M28 77h4M48 23h24M48 50h24M48 77h24"],
  ["Networking", "Connectivity", "#38bdf8,#0369a1", "M40 14h20v18H40zM10 68h20v18H10zM40 68h20v18H40zM70 68h20v18H70zM50 32v36M20 68V50h60v18"],
  ["Monitor", "Display", "#0ea5e9,#075985", "M10 16h80v52H10zM50 68v14M30 88h40M18 26h30"],
  ["Keyboard", "Input", "#a855f7,#581c87", "M8 30h84v40H8zM16 42h8M30 42h8M44 42h8M58 42h8M72 42h8M16 56h8M30 56h44M80 56h4"],
  ["Mouse", "Input", "#ec4899,#831843", "M35 14h30v72H35zM50 14v26M35 40h30"],
  ["UPS", "Power backup", "#eab308,#854d0e", "M26 12h48v76H26zM42 30l-8 20h12l-8 20M38 78h24"],
  ["Projector", "Presentation", "#22c55e,#14532d", "M14 34h58v36H14zM72 44l18-8v32l-18-8M30 52a8 8 0 1 0 .1 0M24 70v10M62 70v10"],
  ["Biometric", "Attendance", "#f97316,#7c2d12", "M30 12h40v76H30zM40 26h20v16H40zM42 56h16M42 66h16M46 78h8"],
  ["IP Phone", "Communication", "#06b6d4,#164e63", "M28 10h16v30H28zM56 18h24v64H56zM64 34h8M64 46h8M64 58h8M28 52c0 18 10 30 28 30"],
  ["Webcam", "Video", "#84cc16,#365314", "M22 30h56v34H22zM50 64v14M32 86h36M50 40a7 7 0 1 0 .1 0"],
  ["SSD", "Fast storage", "#ef4444,#7f1d1d", "M18 22h64v56H18zM30 38h18v18H30zM58 38h12M58 50h12M30 66h40"],
] as const;

const COUNT = 18;
const WORDS = ["Scan", "Fill", "Assign", "Repair", "Track", "Verify", "Close"];
const HOLDS = [[0, 0.03], [0.19, 0.28], [0.35, 0.43], [0.5, 0.56], [0.62, 0.68], [0.74, 0.82], [0.9, 1]];

type Pose = { x: number; y: number; z: number; rx: number; ry: number; rz: number; s: number; dim: number };
type View = { w: number; h: number; cw: number; small: boolean };

const clamp = (v: number) => Math.min(1, Math.max(0, v));
const ramp = (p: number, a: number, b: number) => {
  const t = clamp((p - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const rand = (i: number, k: number) => {
  const v = Math.sin(i * 91.7 + k * 47.3) * 43758.5453;
  return v - Math.floor(v);
};
const pose = (v: Partial<Pose>): Pose => ({ x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0, s: 1, dim: 0, ...v });

function formation(scene: number, i: number, p: number, time: number, v: View): Pose {
  const { w, h, cw, small } = v;
  const turn = (i / COUNT) * Math.PI * 2;
  const side = small ? 0 : w * 0.22;
  const lift = small ? -h * 0.18 : 0;
  const fit = small ? 0.88 : 1;

  if (scene === 0) {
    const cols = small ? 6 : 9;
    const col = i % cols;
    const row = Math.floor(i / cols);
    return pose({
      // Random-looking spaced layout below the headline: no overlaps,
      // no card behind text (6x3 on phones, 9x2 on desktop)
      x: ((col + 0.5) / cols - 0.5) * w * 0.97 + (rand(i, 1) - 0.5) * w * (small ? 0.04 : 0.055) + Math.sin(time * 0.5 + i) * 8,
      y: ((small ? -0.02 + row * 0.16 : 0.08 + row * 0.22) + (rand(i, 2) - 0.5) * (small ? 0.05 : 0.09)) * h + Math.cos(time * 0.6 + i * 2) * 9,
      z: rand(i, 3) * 160 - 120,
      rx: (rand(i, 4) - 0.5) * 44 + Math.sin(time * 0.4 + i) * 5,
      ry: (rand(i, 5) - 0.5) * 56,
      rz: (rand(i, 6) - 0.5) * 52,
      s: small ? (0.82 + rand(i, 7) * 0.3) * Math.min(1, (w * 0.15) / Math.max(cw, 1)) : (0.6 + rand(i, 7) * 0.4) * Math.min(0.82, (w * 0.095) / Math.max(cw, 1)) * fit,
    });
  }
  if (scene === 1) {
    const a = turn + p * 14;
    const r = Math.min(w * (small ? 0.34 : 0.28), 390);
    const depth = Math.cos(a);
    // Fins: edge-on at front and back, face-on at the sides, never mirrored.
    return pose({
      x: Math.sin(a) * r, y: depth * r * 0.16, z: depth * r - r * 0.4,
      rx: -6, ry: Math.cos(a) * 86, s: fit, dim: (1 - depth) * 0.14,
    });
  }
  if (scene === 2) {
    const step = cw * 0.92;
    const gx = ((i % 3) - 1) * step + (Math.floor(i / 3) % 2) * step * 0.25;
    const gy = (Math.floor(i / 3) - 2.5) * step * 1.28 - (p - 0.39) * h * 1.4;
    const c = Math.cos(-0.3);
    const s = Math.sin(-0.3);
    const y = gx * s + gy * c;
    return pose({
      x: gx * c - gy * s - (small ? 0 : w * 0.25), y: y * 0.69 + lift, z: y * 0.72 - 80,
      rx: 46, rz: -17, s: small ? 0.7 : 1.08,
    });
  }
  if (scene === 3) {
    const a = turn + (p - 0.53) * 16;
    const r = small ? w * 0.4 : w * 0.21;
    const depth = Math.cos(a);
    return pose({
      x: side + Math.sin(a) * r, y: lift + depth * h * 0.07 - Math.sin(a) * h * 0.04, z: (depth - 1) * r * 0.7,
      ry: Math.sin(a) * 72, rz: -7, s: 0.85 * fit, dim: (1 - depth) * 0.12,
    });
  }
  if (scene === 4) {
    const a = turn - Math.PI + (p - 0.65) * 5;
    const r = Math.min(w * (small ? 0.36 : 0.19), h * 0.33);
    return pose({
      x: side + Math.cos(a) * r, y: lift + Math.sin(a) * r,
      rz: (a * 180) / Math.PI + 90, s: small ? 0.45 : Math.min(0.68, r / cw / 3 + 0.15),
    });
  }
  if (scene === 5) {
    const near = i < 9;
    const pulse = 1 + Math.sin(clamp((p - 0.71) / 0.15) * Math.PI * 3) * 0.14;
    const spreadX = (near ? 0.24 : 0.48) * (small ? w * 1.6 : w * 0.9);
    return pose({
      x: side + (rand(i, 8) - 0.5) * spreadX * pulse,
      y: lift + (rand(i, 9) - 0.5) * h * (near ? 0.42 : 0.86) * pulse,
      z: near ? i * 4 : -100 - i,
      s: (near ? 0.55 + rand(i, 10) * 0.45 : 0.14 + rand(i, 10) * 0.18) * pulse * fit,
    });
  }
  const n = i - (COUNT - 1) / 2;
  return pose({
    x: (small ? 0 : w * 0.12) + n * cw * 0.035, y: lift * 0.4 + Math.abs(n) * 2,
    z: i * 3, rz: n * 2.3, s: small ? 1 : 1.3,
  });
}

function poseAt(i: number, p: number, time: number, v: View): Pose {
  let n = 0;
  while (n < HOLDS.length - 1 && p >= HOLDS[n + 1]![0]!) n++;
  const from = formation(n, i, p, time, v);
  if (n === HOLDS.length - 1 || p <= HOLDS[n]![1]!) return from;
  const to = formation(n + 1, i, p, time, v);
  const k = ramp(p, HOLDS[n]![1]!, HOLDS[n + 1]![0]!);
  (Object.keys(from) as (keyof Pose)[]).forEach((key) => {
    from[key] += (to[key] - from[key]) * k;
  });
  return from;
}

const cardStyle = (gradient: string) => ({
  width: "clamp(104px,13.5vw,186px)",
  aspectRatio: "3 / 4",
  containerType: "inline-size" as const,
  background: `linear-gradient(155deg,${gradient})`,
  boxShadow: "-2px 0 0 rgba(255,40,90,.2),2px 0 0 rgba(0,200,255,.2),0 6px 14px rgba(20,30,60,.07)",
});

function CardFace({ index }: { index: number }) {
  const [name, category, , path] = DEVICES[index % DEVICES.length]!;
  return (
    <div className="absolute inset-0 overflow-hidden rounded-2xl text-white">
      <svg viewBox="0 0 100 100" aria-hidden className="absolute inset-x-[8%] top-[14%] w-[84%]" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
        <path d={path} />
      </svg>
      <span className="absolute right-[7%] top-[5%] rounded-full border border-white/40 bg-white/20 px-[5cqw] py-[1cqw] text-[6cqw] font-semibold">QR ASSET</span>
      <div className="absolute bottom-[6%] left-[8%] leading-tight">
        <p className="text-[11cqw] font-semibold tracking-tight">{name}</p>
        <p className="text-[7cqw] text-white/75">{category}</p>
      </div>
      <div className="absolute inset-0 rounded-2xl border border-white/25 border-t-white/80 bg-gradient-to-br from-white/35 via-white/5 to-transparent" />
      <div className="sdm-shine absolute -inset-y-1/4 left-0 w-1/5 bg-gradient-to-r from-transparent via-white/30 to-transparent" style={{ animationDelay: `${index * -0.37}s` }} />
    </div>
  );
}

const subscribe = (notify: () => void) => {
  const query = window.matchMedia("(prefers-reduced-motion: reduce)");
  query.addEventListener("change", notify);
  return () => query.removeEventListener("change", notify);
};
const prefersReduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const HEAD = "absolute font-medium leading-[1.04] tracking-[-0.03em] text-[clamp(30px,9vw,96px)] md:text-[clamp(32px,5.6vw,96px)]";

function Buttons() {
  return (
    <div className="pointer-events-auto flex flex-wrap justify-center gap-3 text-sm font-semibold">
      <Link href="#track" className="rounded-full bg-black px-5 py-3 text-white">Track a ticket</Link>
      <Link href="/login" className="rounded-full border border-black/10 bg-white/60 px-5 py-3">Operator sign in</Link>
    </div>
  );
}

export function PremotioMegaScene() {
  const reduced = useSyncExternalStore(subscribe, prefersReduced, () => false);
  const section = useRef<HTMLElement>(null);
  const cards = useRef<(HTMLDivElement | null)[]>([]);
  const shades = useRef<(HTMLDivElement | null)[]>([]);
  const words = useRef<(HTMLLIElement | null)[]>([]);
  const hero = useRef<HTMLDivElement>(null);
  const foot = useRef<HTMLDivElement>(null);
  const scan = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const marquee = useRef<HTMLParagraphElement>(null);
  const glitch = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const root = section.current;
    if (reduced || !root) return;
    const view: View = { w: 0, h: 0, cw: 0, small: false };
    let top = 0;
    let range = 1;
    let lineWidth = 0;
    let frame = 0;
    let current = -1;
    let last = 0;

    const measure = () => {
      view.w = root.clientWidth;
      view.h = cards.current[0]?.parentElement?.clientHeight ?? window.innerHeight;
      view.cw = cards.current[0]?.offsetWidth ?? 150;
      view.small = view.w < 768;
      top = root.getBoundingClientRect().top + window.scrollY;
      range = Math.max(1, root.offsetHeight - view.h);
      lineWidth = marquee.current?.offsetWidth ?? 0;
    };

    const show = (el: HTMLElement | null, opacity: number, y = 0) => {
      if (!el) return;
      el.style.opacity = String(opacity);
      el.style.transform = `translate3d(0,${y}px,0)`;
      el.style.visibility = opacity < 0.01 ? "hidden" : "visible";
    };

    const render = (now: number) => {
      const target = clamp((window.scrollY - top) / range);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const prev = current;
      current = current < 0 ? target : current + (target - current) * (1 - Math.exp(-dt * 9));
      if (Math.abs(target - current) < 0.00004) current = target;
      const p = current;
      // Settled and past the hero idle-float: nothing to repaint
      if (p > 0.03 && current === target && prev === target) {
        frame = requestAnimationFrame(render);
        return;
      }

      cards.current.forEach((card, i) => {
        if (!card) return;
        const q = poseAt(i, p, now / 1000, view);
        card.style.transform = `translate(-50%,-50%) translate3d(${q.x}px,${q.y}px,${q.z}px) rotateX(${q.rx}deg) rotateY(${q.ry}deg) rotateZ(${q.rz}deg) scale(${q.s})`;
        const shade = shades.current[i];
        if (shade) shade.style.opacity = String(q.dim);
      });

      const heroOut = ramp(p, 0.03, 0.12);
      show(hero.current, 1 - heroOut, -80 * heroOut);
      show(foot.current, 1 - heroOut, 40 * heroOut);
      const scanIn = ramp(p, 0.32, 0.36);
      show(scan.current, scanIn * (1 - ramp(p, 0.43, 0.47)), 30 * (1 - scanIn));
      show(list.current, ramp(p, 0.47, 0.51) * (1 - ramp(p, 0.84, 0.865)));

      const marks = [0.59, 0.71, 0.745, 0.775, 0.805, 0.825];
      const active = marks.filter((m) => p >= m).length;
      words.current.forEach((word, i) => {
        if (!word) return;
        const on = i === active;
        word.style.opacity = String(on ? 1 : Math.max(0.1, 0.55 - Math.abs(i - active) * 0.09));
        word.style.transform = `translate3d(${on ? "0" : "-1.1em"},0,0)`;
        const arrow = word.firstElementChild as HTMLElement;
        arrow.style.opacity = on ? "1" : "0";
      });

      const travel = clamp((p - 0.87) / 0.13);
      if (marquee.current) {
        marquee.current.style.transform = `translate3d(${view.w - travel * (view.w + lineWidth * 0.65)}px,0,0)`;
        marquee.current.style.opacity = p > 0.87 ? "1" : "0";
      }
      frame = requestAnimationFrame(render);
    };

    const stop = () => {
      cancelAnimationFrame(frame);
      frame = 0;
    };
    const seen = new IntersectionObserver(([entry]) => {
      if (!entry?.isIntersecting) return stop();
      measure();
      if (!frame) frame = requestAnimationFrame(render);
    });
    const resized = new ResizeObserver(measure);
    measure();
    seen.observe(root);
    resized.observe(root);
    window.addEventListener("orientationchange", measure);

    const timer = window.setInterval(() => {
      let ticks = 0;
      const shuffle = window.setInterval(() => {
        const el = glitch.current;
        ticks++;
        if (el) el.textContent = ticks > 6 ? "fixed" : [..."fixed"].sort(() => Math.random() - 0.5).join("");
        if (ticks > 6) window.clearInterval(shuffle);
      }, 60);
    }, 3800);

    return () => {
      stop();
      seen.disconnect();
      resized.disconnect();
      window.removeEventListener("orientationchange", measure);
      window.clearInterval(timer);
    };
  }, [reduced]);

  if (reduced) {
    return (
      <section className="bg-[#F2F3F5] px-6 py-24 text-center text-black">
        <h1 className="text-[clamp(34px,6vw,96px)] font-medium tracking-[-0.03em]">Every device already tagged. Now get it (fixed).</h1>
        <p className="mx-auto my-6 max-w-xl">Start with one scan. Every device carries a QR label, so a ticket opens with the right asset attached.</p>
        <Buttons />
        <div className="mx-auto mt-16 flex max-w-5xl flex-wrap justify-center gap-4">
          {DEVICES.map(([name, , gradient], i) => (
            <div key={name} className="relative rounded-2xl text-left" style={cardStyle(gradient)}><CardFace index={i} /></div>
          ))}
        </div>
      </section>
    );
  }

  return (
    <section ref={section} className="relative h-[1000vh] bg-[#F2F3F5] text-black">
      <style>{`.sdm-shine{animation:sdm-shine 5s ease-in-out infinite}@keyframes sdm-shine{0%,55%{transform:translateX(-150%) rotate(18deg)}100%{transform:translateX(650%) rotate(18deg)}}`}</style>
      <div className="sticky top-0 h-svh overflow-hidden">
        <div ref={hero} className="pointer-events-none absolute inset-0 z-20 [text-shadow:0_0_22px_#F2F3F5,0_0_8px_#F2F3F5,0_0_3px_#F2F3F5]">
          <p className="absolute left-[5vw] top-[10%] md:left-[3vw] md:top-[max(76px,11%)] text-[11px] font-bold uppercase tracking-[0.22em] text-black/55">
            SDM IT Helpdesk · QR asset ticketing
          </p>
          <h1 className={`${HEAD} left-[5vw] top-[13%] md:left-[3vw] md:top-[max(104px,16%)]`}>Every SDM device<br />already tagged</h1>
          <h2 className={`${HEAD} right-[5vw] top-[31%] text-right md:right-[3vw] md:top-[max(104px,16%)]`}>Now get it<br />(<span ref={glitch}>fixed</span>)</h2>
        </div>

        <div ref={scan} className="invisible absolute bottom-[7%] z-20 md:bottom-[5%] [text-shadow:0_0_22px_#F2F3F5,0_0_8px_#F2F3F5] left-[6vw] right-[6vw] md:bottom-auto md:left-[56%] md:top-[28%]">
          <h2 className="text-[clamp(36px,11vw,104px)] md:text-[clamp(40px,6vw,104px)] font-medium leading-[0.95] tracking-[-0.03em]">Start with<br />one scan</h2>
          <p className="mt-6 max-w-sm font-medium">Every computer, printer and CCTV camera in the hospital and college wears its own QR label with a unique asset code.</p>
          <p className="mt-3 max-w-sm text-sm font-semibold text-black/60">Doctors and staff scan, describe the fault, and track the ticket to closure — no phone calls, no staff account needed.</p>
        </div>

        <ul ref={list} className="invisible absolute bottom-[8%] z-20 md:bottom-[4%] [text-shadow:0_0_22px_#F2F3F5,0_0_8px_#F2F3F5] left-[6vw] text-[clamp(27px,8.5vw,84px)] md:left-[12vw] md:text-[clamp(24px,5vw,84px)] font-medium leading-[1.08] tracking-[-0.03em] md:bottom-auto md:left-[12vw] md:top-1/2 md:-mt-[3.8em]">
          {WORDS.map((word, i) => (
            <li key={word} ref={(el) => { words.current[i] = el; }} className="whitespace-nowrap will-change-transform">
              <span className="inline-block w-[1.1em]">→</span>{word}
            </li>
          ))}
        </ul>

        <p ref={marquee} className="absolute left-0 top-[72%] z-10 w-max whitespace-nowrap text-[clamp(42px,12.5vw,156px)] md:top-[70%] md:text-[clamp(48px,9vw,156px)] font-medium tracking-[-0.03em] opacity-0">Take the shortcut. (fixed)</p>

        <div className="pointer-events-none absolute inset-0" style={{ perspective: "1300px" }}>
          <div className="absolute inset-0" style={{ transformStyle: "preserve-3d" }}>
            {Array.from({ length: COUNT }, (_, i) => (
              <div key={i} ref={(el) => { cards.current[i] = el; }} className="absolute left-1/2 top-1/2 rounded-2xl will-change-transform" style={cardStyle(DEVICES[i % DEVICES.length]![2])}>
                <CardFace index={i} />
                <div ref={(el) => { shades.current[i] = el; }} className="absolute inset-0 rounded-2xl bg-slate-950 opacity-0" />
              </div>
            ))}
          </div>
        </div>

        <div ref={foot} className="pointer-events-none absolute inset-x-[3vw] bottom-5 z-10 flex flex-col items-center gap-4">
          <div className="grid w-full grid-cols-1 gap-1 text-center text-[12px] font-semibold sm:grid-cols-3 sm:gap-4 sm:text-[clamp(11px,1.1vw,15px)]">
            <p className="hidden sm:block">For SDM hospital &amp; college departments</p>
            <p>Scan the QR sticker on any system or printer</p>
            <p className="hidden sm:block">Track status, technician &amp; SLA to closure</p>
          </div>
          <Buttons />
        </div>

        <div aria-hidden className="absolute right-2 top-1/2 hidden -translate-y-1/2 flex-col items-end gap-2 sm:flex">
          {Array.from({ length: 31 }, (_, i) => (
            <span key={i} className={`h-px bg-black/25 ${i % 5 ? "w-2" : "w-4"}`} />
          ))}
        </div>
      </div>
    </section>
  );
}

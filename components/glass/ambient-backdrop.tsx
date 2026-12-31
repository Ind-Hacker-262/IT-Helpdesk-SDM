/**
 * GPU-composited animated Liquid Glass background layer featuring drifting frosted pills,
 * beveled crystal tiles, refractive rings, and atmospheric light orbs behind the UI.
 * Pauses automatically when prefers-reduced-motion: reduce is active.
 */
export function AmbientBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none"
    >
      {/* Atmospheric refractive light orbs */}
      <div
        className="animate-ambient-a absolute -top-24 -left-20 h-[28rem] w-[28rem] rounded-full blur-3xl sm:h-[36rem] sm:w-[36rem]"
        style={{ background: "radial-gradient(circle, var(--orb-light) 0%, transparent 70%)" }}
      />
      <div
        className="animate-ambient-b absolute top-1/4 -right-24 h-[30rem] w-[30rem] rounded-full blur-3xl sm:h-[40rem] sm:w-[40rem]"
        style={{ background: "radial-gradient(circle, var(--orb-mid) 0%, transparent 72%)" }}
      />
      <div
        className="animate-ambient-a absolute -bottom-28 left-1/4 h-[26rem] w-[26rem] rounded-full blur-3xl sm:h-[32rem] sm:w-[32rem]"
        style={{ background: "radial-gradient(circle, var(--orb-deep) 0%, transparent 72%)" }}
      />

      {/* Animated floating Liquid Glass objects visible behind frosted panels */}
      <div className="animate-plate-a glass-surface absolute top-[8%] left-[4%] h-32 w-48 rounded-[28px] opacity-75 sm:h-48 sm:w-72 sm:rounded-[34px]" />

      <div className="animate-plate-b glass-surface absolute top-[18%] right-[6%] h-24 w-48 rounded-full opacity-70 sm:h-32 sm:w-80" />

      <div className="animate-obj-orbit glass-surface absolute top-[48%] left-[12%] h-28 w-28 rounded-[26px] opacity-65 sm:h-40 sm:w-40" />

      <div className="animate-obj-float glass-surface-elevated absolute right-[14%] bottom-[16%] h-20 w-44 rounded-full opacity-75 sm:h-28 sm:w-72" />

      <div className="animate-obj-drift glass-surface absolute bottom-[8%] left-[42%] hidden h-36 w-56 rounded-[30px] opacity-65 md:block" />

      {/* Crisp translucent refractive rings */}
      <div className="animate-obj-ring absolute top-[34%] left-[48%] h-40 w-40 rounded-full border-2 border-white/45 shadow-[inset_0_0_24px_rgba(255,255,255,0.35)] opacity-60 sm:h-64 sm:w-64" />
      <div className="animate-obj-orbit absolute -bottom-12 -left-10 h-48 w-48 rounded-full border border-white/40 bg-white/10 opacity-55 sm:h-72 sm:w-72" />
    </div>
  );
}

/**
 * Subtle GPU-composited refractive background layer so frosted Liquid Glass panels catch soft motion
 * without distracting from dense operational data. Automatically halts under prefers-reduced-motion.
 */
export function AmbientBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden select-none"
    >
      {/* Soft atmospheric light orbs */}
      <div
        className="animate-ambient-a absolute -top-28 -left-24 h-[34rem] w-[34rem] rounded-full blur-3xl"
        style={{ background: "radial-gradient(circle, var(--orb-light) 0%, transparent 70%)" }}
      />
      <div
        className="animate-ambient-b absolute top-1/3 -right-28 h-[38rem] w-[38rem] rounded-full blur-3xl"
        style={{ background: "radial-gradient(circle, var(--orb-mid) 0%, transparent 72%)" }}
      />
      <div
        className="animate-ambient-a absolute -bottom-32 left-1/4 h-[30rem] w-[30rem] rounded-full blur-3xl"
        style={{ background: "radial-gradient(circle, var(--orb-deep) 0%, transparent 72%)" }}
      />

      {/* Drifting translucent beveled glass plates visible subtly behind cards */}
      <div className="animate-plate-a glass-surface absolute top-[12%] left-[8%] hidden h-56 w-80 rounded-[32px] opacity-45 md:block" />
      <div className="animate-plate-b glass-surface absolute right-[10%] bottom-[14%] hidden h-44 w-96 rounded-full opacity-40 md:block" />
    </div>
  );
}

/**
 * Ambient animated aurora backdrop — pure CSS keyframe loops on
 * transform (GPU-composited), disabled automatically for users
 * who prefer reduced motion via the global media query.
 * Position it with the `className` prop, e.g. "fixed inset-0".
 */
export function AuroraBackground({ className = '' }: { className?: string }) {
  return (
    <div aria-hidden className={`pointer-events-none -z-10 overflow-hidden ${className}`}>
      <div className="absolute inset-0 subtle-grid [mask-image:radial-gradient(ellipse_70%_55%_at_50%_0%,black,transparent)]" />
      <div className="animate-aurora-a absolute -top-32 left-[8%] h-96 w-96 rounded-full bg-primary/20 blur-[120px]" />
      <div className="animate-aurora-b absolute right-[4%] top-1/3 h-80 w-80 rounded-full bg-accent/15 blur-[110px]" />
      <div className="animate-aurora-c absolute bottom-[5%] left-1/3 h-72 w-72 rounded-full bg-sky-400/10 blur-[100px]" />
    </div>
  );
}

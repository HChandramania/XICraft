import { cn } from "@/lib/utils";

/** Original decorative pitch geometry and CSS lighting; no external media. */
export function FootballBackdrop({ className }: { className?: string }) {
  return <div aria-hidden="true" className={cn("pointer-events-none absolute inset-0 overflow-hidden bg-[#10171b]", className)}>
    <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_70%_15%,rgba(190,239,105,0.2),transparent_48%),linear-gradient(165deg,#1c292d_0%,#10171b_42%,#233d28_100%)]" />
    <div className="absolute inset-x-[-10%] top-[18%] h-[26%] -rotate-6 border-y border-white/10 bg-[repeating-linear-gradient(0deg,transparent_0px,transparent_12px,rgba(255,255,255,0.035)_13px,transparent_15px)] opacity-70" />
    <div className="absolute -inset-x-1/4 -bottom-[30%] h-[90%] origin-center [transform:perspective(700px)_rotateX(35deg)_rotate(-12deg)]">
      <svg viewBox="0 0 1200 760" preserveAspectRatio="xMidYMid slice" className="size-full opacity-60">
        <rect width="1200" height="760" fill="#23462b" />
        {Array.from({ length: 10 }, (_, i) => <rect key={i} x={i * 120} width="120" height="760" fill={i % 2 ? "#294e2f" : "#1d3b25"} />)}
        <g fill="none" stroke="#d6edc8" strokeWidth="3" opacity="0.3">
          <rect x="35" y="30" width="1130" height="700" rx="2" />
          <path d="M600 30V730M35 180H225V580H35M1165 180H975V580H1165" />
          <circle cx="600" cy="380" r="100" />
          <circle cx="600" cy="380" r="4" fill="#d6edc8" />
        </g>
      </svg>
    </div>
    <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_55%_40%,transparent_10%,rgba(9,11,16,0.55)_85%)]" />
  </div>;
}

import Link from "next/link";
import { cn } from "@/lib/utils";

/** XICraft mark — a neutral monogram, not a club crest. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "grid size-9 place-items-center rounded-full bg-fg font-display text-[15px] font-extrabold leading-none tracking-tight text-bg",
        className,
      )}
      aria-hidden
    >
      XI
    </span>
  );
}

/**
 * The notched tab cut into the top edge of the frame (theme reference),
 * carrying the logo. `fill` matches the surrounding page background.
 */
export function FrameNotch({ className }: { className?: string }) {
  return (
    <div className={cn("pointer-events-none absolute left-1/2 top-0 z-20 -translate-x-1/2", className)}>
      <svg width="148" height="50" viewBox="0 0 148 50" className="block text-bg" aria-hidden>
        <path
          d="M0 0H148C130 0 125 5 119 17L112 33C107 44 102 50 90 50H58C46 50 41 44 36 33L29 17C23 5 18 0 0 0Z"
          fill="currentColor"
        />
      </svg>
      <Link
        href="/"
        className="pointer-events-auto absolute left-1/2 top-1 -translate-x-1/2 rounded-full"
        aria-label="XICraft home"
      >
        <LogoMark />
      </Link>
    </div>
  );
}

import { cn, initials } from "@/lib/utils";

/** Neutral team initials — no club crests (spec: unapproved crests not allowed). */
export function TeamBadge({
  name,
  short,
  size = "md",
  highlight,
  className,
}: {
  name: string;
  short?: string;
  size?: "sm" | "md" | "lg";
  highlight?: boolean;
  className?: string;
}) {
  const sz = size === "lg" ? "size-16 text-2xl" : size === "sm" ? "size-8 text-xs" : "size-11 text-base";
  return (
    <span
      className={cn(
        "grid shrink-0 place-items-center rounded-full border font-display font-bold tracking-wide",
        highlight ? "border-accent/60 bg-accent/10 text-accent" : "border-white/15 bg-white/[0.04] text-fg",
        sz,
        className,
      )}
      aria-hidden
      title={name}
    >
      {short ? short.slice(0, 3) : initials(name)}
    </span>
  );
}

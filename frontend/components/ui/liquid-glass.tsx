"use client";

import { useState } from "react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export interface GlassTab<T extends string> {
  value: T;
  label: string;
  icon: LucideIcon;
}

/**
 * Liquid-glass tab bar: a solid black capsule with a clear glass lens that
 * spills past the bar's edges around the active tab. The active (or hovered)
 * tab shows a glowing icon with its label; the others show icons only.
 */
export function LiquidGlassTabs<T extends string>({
  items,
  value,
  onChange,
  label,
  className,
}: {
  items: GlassTab<T>[];
  value: T;
  onChange: (v: T) => void;
  label: string;
  className?: string;
}) {
  const [hover, setHover] = useState<number | null>(null);
  const active = Math.max(0, items.findIndex((i) => i.value === value));
  const lens = hover ?? active;
  const n = items.length;

  return (
    <div
      role="group"
      aria-label={label}
      className={cn("relative isolate grid h-12 auto-cols-fr grid-flow-col rounded-full", className)}
      style={{ width: `${n * 5.25}rem` }}
      onPointerLeave={() => setHover(null)}
    >
      {/* Back of the lens: frosted glass that shows above and below the bar */}
      <span
        aria-hidden
        className="glass-lens pointer-events-none absolute -inset-y-[7px] -z-20 rounded-[1.375rem] transition-[left] duration-500 ease-[cubic-bezier(0.34,1.35,0.64,1)] motion-reduce:transition-none"
        style={{ width: `calc(100% / ${n} + 14px)`, left: `calc(${lens} * (100% / ${n}) - 7px)` }}
      />
      {/* The black bar itself */}
      <span aria-hidden className="nav-capsule absolute inset-0 -z-10 rounded-full" />
      {/* Front of the lens: rim and refraction edge drawn over the bar */}
      <span
        aria-hidden
        className="glass-lens-rim pointer-events-none absolute -inset-y-[7px] z-0 rounded-[1.375rem] transition-[left] duration-500 ease-[cubic-bezier(0.34,1.35,0.64,1)] motion-reduce:transition-none"
        style={{ width: `calc(100% / ${n} + 14px)`, left: `calc(${lens} * (100% / ${n}) - 7px)` }}
      />
      {items.map((item, i) => {
        const Icon = item.icon;
        const lit = i === lens;
        const selected = i === active;
        return (
          <button
            key={item.value}
            type="button"
            aria-pressed={selected}
            aria-label={item.label}
            onClick={() => onChange(item.value)}
            onPointerEnter={() => setHover(i)}
            onFocus={() => setHover(i)}
            onBlur={() => setHover(null)}
            className="relative z-10 flex flex-col items-center justify-center gap-0.5 rounded-full cursor-pointer focus-visible:outline-offset-[3px]"
          >
            <Icon
              className={cn(
                "size-[18px] transition-all duration-300",
                lit ? "text-white drop-shadow-[0_0_6px_rgba(255,255,255,0.75)]" : "text-white/40",
                selected && "text-white",
              )}
              strokeWidth={lit ? 2.4 : 2}
              aria-hidden
            />
            <span
              className={cn(
                "overflow-hidden text-[10.5px] font-medium leading-none text-white transition-all duration-300",
                lit ? "max-h-3 opacity-100" : "max-h-0 opacity-0",
              )}
              aria-hidden
            >
              {item.label}
            </span>
          </button>
        );
      })}
    </div>
  );
}

/** Black capsule button that matches the tab bar. */
export function GlassButton({ className, ...props }: React.ComponentProps<"button">) {
  return (
    <button
      type="button"
      className={cn(
        "nav-capsule inline-flex h-12 items-center justify-center gap-2 rounded-full px-5 text-xs font-medium text-white/80 transition-[color,transform] hover:text-white active:scale-[0.97] cursor-pointer",
        className,
      )}
      {...props}
    />
  );
}

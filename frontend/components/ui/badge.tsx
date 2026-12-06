import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-medium whitespace-nowrap [&_svg]:size-3",
  {
    variants: {
      variant: {
        default: "border-white/15 bg-white/5 text-fg/90",
        accent: "border-accent/40 bg-accent/10 text-accent",
        solid: "border-transparent bg-accent text-accent-fg",
        warn: "border-warn/40 bg-warn/10 text-[#fcd34d]",
        danger: "border-danger/40 bg-danger/10 text-[#fca5a5]",
        info: "border-info/30 bg-info/10 text-info",
        outline: "border-white/25 text-fg/80",
      },
    },
    defaultVariants: { variant: "default" },
  },
);

export function Badge({
  className,
  variant,
  ...props
}: React.ComponentProps<"span"> & VariantProps<typeof badgeVariants>) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}

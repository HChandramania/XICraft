import * as React from "react";
import { Slot } from "radix-ui";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full text-sm font-medium transition-[background,color,border,box-shadow,transform] disabled:pointer-events-none disabled:opacity-45 [&_svg]:size-4 [&_svg]:shrink-0 active:scale-[0.98] cursor-pointer",
  {
    variants: {
      variant: {
        primary:
          "bg-accent text-accent-fg hover:bg-[#d4f78d] shadow-[0_0_0_1px_rgba(190,242,100,0.35),0_8px_30px_-8px_rgba(190,242,100,0.45)]",
        white: "bg-fg text-bg hover:bg-white",
        outline:
          "border border-white/25 bg-transparent text-fg hover:border-white/60 hover:bg-white/5",
        ghost: "text-fg/80 hover:text-fg hover:bg-white/5",
        subtle: "bg-panel-2 text-fg border border-border hover:border-white/25",
        danger: "bg-danger/15 text-[#fca5a5] border border-danger/40 hover:bg-danger/25",
      },
      size: {
        sm: "h-8 px-3.5 text-xs",
        md: "h-10 px-5",
        lg: "h-12 px-7 text-base",
        icon: "size-10",
        "icon-sm": "size-8",
      },
    },
    defaultVariants: { variant: "subtle", size: "md" },
  },
);

export interface ButtonProps
  extends React.ComponentProps<"button">,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

export function Button({ className, variant, size, asChild, ...props }: ButtonProps) {
  const Comp = asChild ? Slot.Root : "button";
  return <Comp className={cn(buttonVariants({ variant, size }), className)} {...props} />;
}

export { buttonVariants };

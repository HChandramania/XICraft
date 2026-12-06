import * as React from "react";
import { cn } from "@/lib/utils";

export function Card({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      className={cn("rounded-3xl border border-border bg-panel text-fg", className)}
      {...props}
    />
  );
}

export function CardHeader({ className, ...props }: React.ComponentProps<"div">) {
  return <div className={cn("flex flex-col gap-1 p-5 pb-3", className)} {...props} />;
}

export function CardTitle({ className, ...props }: React.ComponentProps<"h3">) {
  return (
    <h3
      className={cn("font-display text-lg font-semibold uppercase tracking-wide", className)}
      {...props}
    />
  );
}

export function CardDescription({ className, ...props }: React.ComponentProps<"p">) {
  return <p className={cn("text-sm text-muted", className)} {...props} />;
}

export function CardContent({ className, ...props }: React.ComponentProps<"div">) {
  return <div className={cn("p-5 pt-0", className)} {...props} />;
}

/**
 * The tabbed panel from the theme reference: a solid white header tab
 * sitting above a frosted body.
 */
export function TabPanel({
  label,
  aside,
  className,
  bodyClassName,
  children,
  tone = "white",
}: {
  label: React.ReactNode;
  aside?: React.ReactNode;
  className?: string;
  bodyClassName?: string;
  children: React.ReactNode;
  tone?: "white" | "accent" | "dark";
}) {
  const tab =
    tone === "accent"
      ? "bg-accent text-accent-fg"
      : tone === "dark"
        ? "bg-panel-2 text-fg border border-border border-b-0"
        : "bg-fg text-bg";
  return (
    <section className={cn("flex flex-col", className)}>
      <div className={cn("flex items-center justify-between rounded-t-2xl px-4 py-2 text-xs font-semibold", tab)}>
        <span className="flex items-center gap-2">{label}</span>
        {aside}
      </div>
      <div className={cn("glass rounded-b-2xl p-4", bodyClassName)}>{children}</div>
    </section>
  );
}

import * as React from "react";
import { CircleAlert, Info, TriangleAlert } from "lucide-react";
import { cn } from "@/lib/utils";

export function Skeleton({ className, ...props }: React.ComponentProps<"div">) {
  return <div className={cn("animate-pulse rounded-xl bg-white/[0.06]", className)} {...props} />;
}

const alertTones = {
  info: { box: "border-info/25 bg-info/[0.06]", icon: Info, iconCls: "text-info" },
  warn: { box: "border-warn/30 bg-warn/[0.07]", icon: TriangleAlert, iconCls: "text-warn" },
  danger: { box: "border-danger/35 bg-danger/[0.08]", icon: CircleAlert, iconCls: "text-danger" },
  neutral: { box: "border-border bg-panel-2/60", icon: Info, iconCls: "text-muted" },
} as const;

export function Alert({
  tone = "info",
  title,
  children,
  action,
  className,
  icon,
}: {
  tone?: keyof typeof alertTones;
  title: React.ReactNode;
  children?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
  icon?: React.ComponentType<{ className?: string }>;
}) {
  const t = alertTones[tone];
  const Icon = icon ?? t.icon;
  return (
    <div
      role={tone === "danger" ? "alert" : "status"}
      className={cn("flex gap-3 rounded-2xl border p-4 text-sm", t.box, className)}
    >
      <Icon className={cn("mt-0.5 size-4 shrink-0", t.iconCls)} aria-hidden />
      <div className="min-w-0 flex-1">
        <p className="font-medium text-fg">{title}</p>
        {children ? <div className="mt-1 text-fg/70 leading-relaxed">{children}</div> : null}
        {action ? <div className="mt-3 flex flex-wrap gap-2">{action}</div> : null}
      </div>
    </div>
  );
}

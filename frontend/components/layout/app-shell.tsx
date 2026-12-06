"use client";

import Link from "next/link";
import Image from "next/image";
import { ArrowLeft, Menu } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/primitives";
import { FrameNotch } from "./brand";
import { MethodologyDialog } from "./methodology-dialog";
import { cn } from "@/lib/utils";

export interface Crumb {
  label: string;
  href?: string;
}

/**
 * Inner-page shell: the framed, notched header from the theme reference,
 * with a softened stadium glow behind it. No authentication menu.
 */
export function AppShell({
  back,
  crumbs,
  actions,
  children,
  className,
}: {
  back?: { href: string; label: string };
  crumbs?: Crumb[];
  actions?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className="relative flex min-h-dvh flex-col">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[340px] overflow-hidden" aria-hidden>
        <Image src="/images/hero-stadium.jpg" alt="" fill priority sizes="100vw" className="object-cover object-[50%_30%] opacity-35 blur-2xl scale-110" />
        <div className="absolute inset-0 bg-gradient-to-b from-bg/30 via-bg/70 to-bg" />
      </div>

      <header className="relative z-10 px-3 pt-3 sm:px-5 sm:pt-4">
        <div className="relative rounded-t-[var(--radius-frame)] border border-b-0 border-white/10 bg-panel/40 backdrop-blur-md">
          <FrameNotch />
          <div className="flex h-16 items-center justify-between gap-2 px-3 sm:px-5">
            <div className="flex min-w-0 items-center gap-2">
              {back ? (
                <Button asChild variant="outline" size="sm" className="shrink-0">
                  <Link href={back.href}>
                    <ArrowLeft /> <span className="hidden sm:inline">{back.label}</span>
                  </Link>
                </Button>
              ) : null}
              <nav aria-label="Breadcrumb" className="hidden min-w-0 lg:block">
                <ol className="flex items-center gap-1.5 text-xs text-fg/60">
                  {crumbs?.map((c, i) => (
                    <li key={i} className="flex items-center gap-1.5 truncate">
                      {i > 0 ? <span aria-hidden>/</span> : null}
                      {c.href ? (
                        <Link href={c.href} className="hover:text-fg">
                          {c.label}
                        </Link>
                      ) : (
                        <span className="text-fg/90" aria-current="page">
                          {c.label}
                        </span>
                      )}
                    </li>
                  ))}
                </ol>
              </nav>
            </div>
            <div className="flex items-center gap-2">
              <div className="hidden items-center gap-2 md:flex">
                {actions}
                <MethodologyDialog />
              </div>
              <Dialog>
                <DialogTrigger asChild>
                  <Button variant="outline" size="icon-sm" aria-label="Open menu" className="md:hidden">
                    <Menu />
                  </Button>
                </DialogTrigger>
                <DialogContent side="right" title="Menu">
                  <nav className="flex flex-col gap-2">
                    <Link href="/" className="rounded-xl border border-border px-4 py-3 text-sm hover:border-white/30">
                      Match Centre
                    </Link>
                    {back ? (
                      <Link href={back.href} className="rounded-xl border border-border px-4 py-3 text-sm hover:border-white/30">
                        {back.label}
                      </Link>
                    ) : null}
                    <div className="flex flex-wrap gap-2 pt-2">
                      {actions}
                      <MethodologyDialog />
                    </div>
                  </nav>
                </DialogContent>
              </Dialog>
            </div>
          </div>
        </div>
      </header>

      <main className={cn("relative z-0 flex-1 px-3 pb-10 sm:px-5", className)}>
        <div className="rounded-b-[var(--radius-frame)] border border-t-0 border-white/10 bg-gradient-to-b from-panel/40 to-transparent px-3 pb-6 pt-2 sm:px-6">
          {children}
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}

export function SiteFooter() {
  return (
    <footer className="px-5 pb-6 text-center text-[11px] leading-relaxed text-subtle">
      XICraft Football · Hypothetical tactical outcomes from an uncalibrated model. Not predictions, not betting advice.
      The real match is unaffected.
    </footer>
  );
}

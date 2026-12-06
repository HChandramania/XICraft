"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { ArrowRight, ArrowUpRight, BookOpen, FlaskConical, History, Menu, Radio, Search } from "lucide-react";
import { GlassButton, LiquidGlassTabs, type GlassTab } from "@/components/ui/liquid-glass";
import type { MatchSource, MatchSummary } from "@/types/api";
import { Button } from "@/components/ui/button";
import { TabPanel } from "@/components/ui/card";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/primitives";
import { Skeleton } from "@/components/ui/feedback";
import { FrameNotch } from "@/components/layout/brand";
import { MethodologyDialog } from "@/components/layout/methodology-dialog";
import { TeamBadge } from "./team-badge";
import { LiveDot, statusLabel } from "./match-card";
import { cn } from "@/lib/utils";

const NAV: GlassTab<MatchSource>[] = [
  { value: "live", label: "Live", icon: Radio },
  { value: "historical", label: "Historical", icon: History },
  { value: "demo", label: "Demo", icon: FlaskConical },
];

export function Hero({
  featured,
  featuredLoading,
  source,
  onPickSource,
  search,
  onSearch,
}: {
  featured: MatchSummary | null;
  featuredLoading: boolean;
  source: MatchSource;
  onPickSource: (s: MatchSource) => void;
  search: string;
  onSearch: (v: string) => void;
}) {
  const goToList = () => document.getElementById("matches")?.scrollIntoView({ behavior: "smooth", block: "start" });

  return (
    <section className="px-3 pt-3 sm:px-5 sm:pt-4" aria-labelledby="hero-title">
      <div className="relative isolate flex min-h-[640px] flex-col overflow-hidden rounded-[var(--radius-frame)] border border-white/10 sm:min-h-[min(88svh,820px)]">
        <HeroBackdrop />
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-bg via-bg/45 to-bg/30" aria-hidden />
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_50%_35%,transparent_30%,rgba(9,11,16,0.75)_100%)]" aria-hidden />

        <FrameNotch />

        {/* Top bar — liquid-glass navigation */}
        <div className="relative z-10 flex items-center justify-between gap-3 p-4 sm:p-6">
          <nav aria-label="Match sources" className="hidden items-center gap-3 md:flex">
            <LiquidGlassTabs
              label="Match source"
              items={NAV}
              value={source}
              onChange={(v) => {
                onPickSource(v);
                goToList();
              }}
            />
            <MethodologyDialog
              trigger={
                <GlassButton>
                  <BookOpen className="size-3.5" aria-hidden /> How it works
                </GlassButton>
              }
            />
          </nav>
          <span className="md:hidden" />
          <div className="flex items-center gap-2">
            <form
              role="search"
              className="nav-capsule hidden h-12 items-center gap-2 rounded-full pl-5 pr-1.5 focus-within:border-white/30 sm:flex"
              onSubmit={(e) => {
                e.preventDefault();
                goToList();
              }}
            >
              <Search className="size-3.5 text-white/60" aria-hidden />
              <label htmlFor="team-search" className="sr-only">
                Search teams
              </label>
              <input
                id="team-search"
                value={search}
                onChange={(e) => onSearch(e.target.value)}
                placeholder="Search teams"
                className="w-28 bg-transparent text-xs text-white placeholder:text-white/60 focus:outline-none lg:w-40"
              />
              <button
                type="submit"
                className="grid size-9 place-items-center rounded-full bg-white text-bg shadow-[inset_0_-2px_4px_rgba(0,0,0,0.12),0_4px_12px_-4px_rgba(0,0,0,0.6)] transition-transform hover:scale-105 active:scale-95 cursor-pointer"
                aria-label="Search"
              >
                <ArrowRight className="size-4" />
              </button>
            </form>
            <Dialog>
              <DialogTrigger asChild>
                <GlassButton className="w-12 px-0" aria-label="Open menu">
                  <Menu className="size-4" />
                </GlassButton>
              </DialogTrigger>
              <DialogContent side="right" title="Menu">
                <div className="flex flex-col gap-4">
                  <div className="flex h-11 items-center gap-2 rounded-full border border-border px-4">
                    <Search className="size-4 text-muted" aria-hidden />
                    <label htmlFor="team-search-mobile" className="sr-only">
                      Search teams
                    </label>
                    <input
                      id="team-search-mobile"
                      value={search}
                      onChange={(e) => onSearch(e.target.value)}
                      placeholder="Search teams"
                      className="flex-1 bg-transparent text-sm focus:outline-none"
                    />
                  </div>
                  <nav aria-label="Match sources (menu)" className="flex flex-col gap-2">
                    {NAV.map((n) => (
                      <button
                        key={n.value}
                        type="button"
                        aria-pressed={n.value === source}
                        onClick={() => {
                          onPickSource(n.value);
                          goToList();
                        }}
                        className={cn(
                          "flex items-center gap-2 rounded-xl border px-4 py-3 text-left text-sm cursor-pointer",
                          n.value === source ? "border-accent/60 text-fg" : "border-border hover:border-white/30",
                        )}
                      >
                        <n.icon className="size-4 text-muted" aria-hidden /> {n.label} matches
                      </button>
                    ))}
                  </nav>
                  <MethodologyDialog />
                </div>
              </DialogContent>
            </Dialog>
          </div>
        </div>

        {/* Bottom content */}
        <div className="mt-auto grid items-end gap-6 p-5 sm:p-8 lg:grid-cols-[1fr_340px] lg:p-10">
          <div className="max-w-2xl animate-fade-up [animation-delay:350ms]">
            <span className="inline-flex rounded-full bg-white/10 px-3 py-1 text-[11px] font-medium text-white/90 backdrop-blur-md">
              Same match. Your tactics.
            </span>
            <h1 id="hero-title" className="mt-4 text-[clamp(2.6rem,7vw,5.25rem)] font-semibold leading-[0.95] tracking-[-0.035em] text-white">
              Take control
              <br />
              of the game<span className="text-accent">.</span>
            </h1>
            <p className="mt-5 max-w-md text-[15px] leading-relaxed text-white/80">
              Freeze a match at a checkpoint, step into either dugout and change the tactics yourself. Then see a
              different story play out — without touching the real one.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Button variant="primary" size="lg" onClick={goToList}>
                Choose a match <ArrowRight />
              </Button>
              <MethodologyDialog
                trigger={
                  <Button variant="outline" size="lg" className="border-white/40 text-white">
                    How it works
                  </Button>
                }
              />
            </div>
          </div>

          <div className="animate-fade-up [animation-delay:550ms]">
            <FeaturedCard match={featured} loading={featuredLoading} />
          </div>
        </div>
      </div>
    </section>
  );
}

/**
 * Looping background video. The still photo sits underneath as the poster,
 * the reduced-motion view and the fallback if the video is missing or fails.
 * Expects `${base}.webm` and `${base}.mp4`; override the base with
 * NEXT_PUBLIC_HERO_VIDEO_BASE.
 */
const HERO_VIDEO = process.env.NEXT_PUBLIC_HERO_VIDEO_BASE ?? "/videos/hero";

function HeroBackdrop() {
  const [failed, setFailed] = useState(false);
  return (
    <div className="absolute inset-0 -z-10" aria-hidden>
      <Image src="/images/hero-stadium.jpg" alt="" fill priority sizes="100vw" className="animate-reveal object-cover object-[50%_40%]" />
      {failed ? null : (
        <video
          className="absolute inset-0 size-full animate-reveal object-cover object-[50%_65%] motion-reduce:hidden"
          autoPlay
          muted
          loop
          playsInline
          preload="auto"
          disablePictureInPicture
          onError={() => setFailed(true)}
        >
          <source src={`${HERO_VIDEO}.webm`} type="video/webm" />
          <source src={`${HERO_VIDEO}.mp4`} type="video/mp4" onError={() => setFailed(true)} />
        </video>
      )}
    </div>
  );
}

function FeaturedCard({ match, loading }: { match: MatchSummary | null; loading: boolean }) {
  return (
    <TabPanel
      className={match ? "border-beam rounded-2xl" : undefined}
      label="Featured checkpoint"
      aside={match ? <span className="text-[10px] font-medium uppercase tracking-wider text-bg/60">Synthetic demo</span> : null}
      bodyClassName="bg-black/30"
    >
      {loading ? (
        <div className="space-y-3" aria-label="Loading featured match">
          <Skeleton className="h-10" />
          <Skeleton className="h-9" />
        </div>
      ) : match ? (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-2.5">
              <TeamBadge name={match.home.name} short={match.home.short_name} size="sm" />
              <span className="truncate text-sm text-white/90">{match.home.short_name}</span>
            </div>
            <span className="font-display text-3xl font-bold tabular text-white">
              {match.score.home}
              <span className="mx-1 text-white/40">–</span>
              {match.score.away}
            </span>
            <div className="flex min-w-0 items-center justify-end gap-2.5">
              <span className="truncate text-sm text-white/90">{match.away.short_name}</span>
              <TeamBadge name={match.away.name} short={match.away.short_name} size="sm" />
            </div>
          </div>
          <ul className="space-y-1.5 text-xs text-white/75">
            <li className="flex items-center gap-2">
              {match.status === "live" ? <LiveDot /> : <span className="size-1 rounded-full bg-white/70" aria-hidden />} {statusLabel(match)}
            </li>
            <li className="flex items-center gap-2">
              <span className="size-1 rounded-full bg-white/70" aria-hidden /> Control either team
            </li>
            <li className="flex items-center gap-2">
              <span className="size-1 rounded-full bg-white/70" aria-hidden /> {match.competition}
            </li>
          </ul>
          <Button asChild variant="white" size="sm" className={cn("w-full")}>
            <Link href={`/matches/${encodeURIComponent(match.id)}`}>
              Manage this match <ArrowUpRight />
            </Link>
          </Button>
        </div>
      ) : (
        <p className="text-sm text-white/75">No featured match is available right now. Browse the match list below.</p>
      )}
    </TabPanel>
  );
}

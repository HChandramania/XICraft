"use client";

import Link from "next/link";
import { ArrowUpRight, FlaskConical, History, Lock, Radio } from "lucide-react";
import type { MatchSummary } from "@/types/api";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { TeamBadge } from "./team-badge";
import { cn } from "@/lib/utils";

export function SourceBadge({ source, synthetic }: { source: MatchSummary["source"]; synthetic: boolean }) {
  if (synthetic || source === "demo")
    return (
      <Badge variant="info">
        <FlaskConical /> Synthetic demo
      </Badge>
    );
  if (source === "historical")
    return (
      <Badge variant="default">
        <History /> Historical replay
      </Badge>
    );
  return (
    <Badge variant="danger">
      <Radio /> Live
    </Badge>
  );
}

export function statusLabel(m: Pick<MatchSummary, "status" | "minute">) {
  switch (m.status) {
    case "live":
      return `${m.minute ?? "–"}′ · Live`;
    case "half_time":
      return "Half time";
    case "finished":
      return "Full time";
    case "replay_checkpoint":
      return `${m.minute}′ · Replay checkpoint`;
    case "demo_checkpoint":
      return `${m.minute}′ · Checkpoint`;
  }
}

export function LiveDot() {
  return (
    <span className="relative flex size-1.5" aria-hidden>
      <span className="absolute inline-flex size-full animate-ping rounded-full bg-danger opacity-70 motion-reduce:hidden" />
      <span className="relative inline-flex size-1.5 rounded-full bg-danger" />
    </span>
  );
}

export function MatchCard({ match, featured }: { match: MatchSummary; featured?: boolean }) {
  const eligible = match.eligibility.eligible;
  const viewable = eligible || match.eligibility.unchecked;
  return (
    <article
      className={cn(
        "group relative flex flex-col gap-4 rounded-3xl border bg-panel/80 p-5 transition-colors",
        featured && "border-beam",
        eligible ? "border-border hover:border-accent/50" : "border-border/60 opacity-80",
      )}
      aria-label={`${match.home.name} versus ${match.away.name}`}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="truncate text-xs text-muted">{match.competition}</span>
        <SourceBadge source={match.source} synthetic={match.is_synthetic} />
      </div>

      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3">
        <div className="flex min-w-0 flex-col items-center gap-2 text-center">
          <TeamBadge name={match.home.name} short={match.home.short_name} />
          <span className="line-clamp-2 text-sm font-medium leading-tight">{match.home.name}</span>
        </div>
        <div className="flex flex-col items-center">
          <span className="font-display text-4xl font-bold tabular leading-none" aria-label={`Score ${match.score.home} to ${match.score.away}`}>
            {match.score.home}
            <span className="mx-1.5 text-fg/40">–</span>
            {match.score.away}
          </span>
          <span className="mt-2 inline-flex items-center gap-1.5 rounded-full border border-white/10 px-2 py-0.5 text-[11px] text-fg/70 tabular">
            {match.status === "live" ? <LiveDot /> : null}
            {statusLabel(match)}
          </span>
        </div>
        <div className="flex min-w-0 flex-col items-center gap-2 text-center">
          <TeamBadge name={match.away.name} short={match.away.short_name} />
          <span className="line-clamp-2 text-sm font-medium leading-tight">{match.away.name}</span>
        </div>
      </div>

      <div className="mt-auto flex items-center justify-between gap-3 border-t border-border pt-4">
        {eligible ? (
          <span className="flex items-center gap-1.5 text-xs text-accent">
            <span className="size-1.5 rounded-full bg-accent" aria-hidden /> Available to manage
          </span>
        ) : (
          <span className="flex items-center gap-1.5 text-xs text-muted">
            <Lock className="size-3" aria-hidden /> {match.eligibility.reason ?? "Not available"}
          </span>
        )}
        {viewable ? (
          <Button asChild variant="white" size="sm">
            <Link href={`/matches/${encodeURIComponent(match.id)}`}>
              View match <ArrowUpRight />
            </Link>
          </Button>
        ) : (
          <Button size="sm" variant="ghost" disabled>
            Unavailable
          </Button>
        )}
      </div>
    </article>
  );
}

export function MatchCardSkeleton() {
  return (
    <div className="flex flex-col gap-4 rounded-3xl border border-border bg-panel/60 p-5" aria-hidden>
      <div className="flex justify-between">
        <div className="h-3 w-28 animate-pulse rounded bg-white/[0.06]" />
        <div className="h-4 w-24 animate-pulse rounded-full bg-white/[0.06]" />
      </div>
      <div className="flex items-center justify-between px-4">
        <div className="size-11 animate-pulse rounded-full bg-white/[0.06]" />
        <div className="h-9 w-20 animate-pulse rounded-lg bg-white/[0.06]" />
        <div className="size-11 animate-pulse rounded-full bg-white/[0.06]" />
      </div>
      <div className="h-8 animate-pulse rounded-full bg-white/[0.06]" />
    </div>
  );
}

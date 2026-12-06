"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Check, Database, LoaderCircle, RefreshCw, Shirt } from "lucide-react";
import type { Lineup, LineupPlayer, MatchDetail, PairedStat, Side } from "@/types/api";
import { matchesApi, snapshotsApi, ApiError } from "@/lib/api";
import { useQuery } from "@/hooks/use-query";
import { AppShell } from "@/components/layout/app-shell";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, Skeleton } from "@/components/ui/feedback";
import { Tooltip } from "@/components/ui/tooltip";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/primitives";
import { PitchLines } from "@/components/tactics/football-pitch";
import { TeamBadge } from "./team-badge";
import { SourceBadge, statusLabel } from "./match-card";
import { cn, timeAgo } from "@/lib/utils";

export function MatchOverview({ id }: { id: string }) {
  const q = useQuery((signal) => matchesApi.get(id, signal), [id]);
  const title = q.data ? `${q.data.home.short_name} v ${q.data.away.short_name}` : "Match";
  const unsupported = ["UNSUPPORTED_PLAYER_COUNT", "MATCH_NOT_ELIGIBLE", "UNSUPPORTED_MATCH_PERIOD"].includes(q.error?.code ?? "");
  return (
    <AppShell back={{ href: "/", label: "Match Centre" }} crumbs={[{ label: "Match Centre", href: "/" }, { label: title }]}>
      {q.status === "loading" ? (
        <OverviewSkeleton />
      ) : q.status === "error" ? (
        <div className="mx-auto max-w-xl py-16">
          <Alert
            tone={unsupported ? "neutral" : "danger"}
            title={unsupported ? "This match can't be managed" : q.error.status === 404 ? "Match not found" : "Match couldn't be loaded"}
            action={
              <>
                {!unsupported && q.error.status !== 404 ? (
                  <Button size="sm" variant="white" onClick={() => q.retry()}>
                    Try again
                  </Button>
                ) : null}
                <Button size="sm" variant="outline" asChild>
                  <Link href="/">Back to Match Centre</Link>
                </Button>
              </>
            }
          >
            {q.error.message}
          </Alert>
        </div>
      ) : (
        <OverviewBody key={q.data.id} match={q.data} onRefresh={() => q.refetch()} refreshing={q.refreshing} />
      )}
    </AppShell>
  );
}

export function OverviewBody({ match, onRefresh, refreshing }: { match: MatchDetail; onRefresh: () => void; refreshing: boolean }) {
  return (
    <div className="mx-auto max-w-7xl space-y-5 pt-4">
      {match.context_unavailable ? <Alert tone="neutral" title="Reported match details — simulation unavailable">{match.eligibility.reason}<span className="block mt-1">Details below are a provider report and may be outdated or inconsistent.</span></Alert> : null}
      <MatchScoreboard match={match} onRefresh={onRefresh} refreshing={refreshing} />
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
        <div className="space-y-5">
          <MatchStats match={match} />
          <DataProvenance match={match} />
        </div>
        <TeamSelector key={`${match.id}:${match.provenance.fetched_at}:${match.eligibility.eligible}:${match.eligibility.reason ?? ""}`} match={match} onRefresh={onRefresh} refreshing={refreshing} />
      </div>
      <div className="grid gap-5 md:grid-cols-2">
        {(["home", "away"] as const).map((side) => match.reported_starting_players ? (
          <Card key={side}><CardHeader><CardTitle>{match[side].name} — reported starting lineup</CardTitle></CardHeader><CardContent>
            <p className="mb-3 text-xs text-muted">Current players and positions are not verified.</p>
            {match.reported_starting_players[side].length ? <ul className="space-y-2 text-sm">{match.reported_starting_players[side].map((p) => <li key={p.player_id}>{p.name}</li>)}</ul> : <p className="text-sm text-muted">Confirmed starting lineup unavailable.</p>}
          </CardContent></Card>
        ) : <LineupList key={side} title={match[side].name} lineup={match.lineups[side]} side={side} />)}
      </div>
    </div>
  );
}

/* --------------------------------------------------------- Scoreboard */

export function MatchScoreboard({ match, onRefresh, refreshing }: { match: MatchDetail; onRefresh?: () => void; refreshing?: boolean }) {
  return (
    <section className="glass relative overflow-hidden rounded-3xl p-5 sm:p-8" aria-label="Scoreboard">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <SourceBadge source={match.source} synthetic={match.is_synthetic} />
          <Badge variant="outline">{match.competition}</Badge>
        </div>
        <div className="flex items-center gap-2 text-xs text-muted">
          <span>Retrieved {timeAgo(match.provenance.fetched_at)}</span>
          {match.provenance.freshness === "stale" ? <Badge variant="warn">Stale</Badge> : null}
          {onRefresh ? (
            <Button variant="outline" size="icon-sm" onClick={onRefresh} disabled={refreshing} aria-label="Refresh match">
              <RefreshCw className={refreshing ? "animate-spin" : undefined} />
            </Button>
          ) : null}
        </div>
      </div>
      <div className="mt-6 grid grid-cols-[1fr_auto_1fr] items-center gap-3 sm:gap-8">
        <div className="flex min-w-0 flex-col items-center gap-3 text-center sm:flex-row sm:justify-end sm:text-right">
          <span className="order-2 font-display text-xl font-semibold uppercase leading-tight tracking-wide sm:order-1 sm:text-3xl">{match.home.name}</span>
          <TeamBadge name={match.home.name} short={match.home.short_name} size="lg" className="order-1 sm:order-2" />
        </div>
        <div className="flex flex-col items-center">
          <span className="font-display text-6xl font-extrabold leading-none tabular sm:text-8xl" aria-label={`Score ${match.score.home} to ${match.score.away}`}>
            {match.score.home}
            <span className="mx-2 text-fg/30">:</span>
            {match.score.away}
          </span>
          <span className="mt-3 rounded-full bg-fg px-3 py-1 text-xs font-semibold text-bg tabular">{match.reported_clock ? `Reported ${match.reported_clock}` : statusLabel(match)}</span>
        </div>
        <div className="flex min-w-0 flex-col items-center gap-3 text-center sm:flex-row sm:justify-start sm:text-left">
          <TeamBadge name={match.away.name} short={match.away.short_name} size="lg" />
          <span className="font-display text-xl font-semibold uppercase leading-tight tracking-wide sm:text-3xl">{match.away.name}</span>
        </div>
      </div>
    </section>
  );
}

/* -------------------------------------------------------------- Stats */

function MatchStats({ match }: { match: MatchDetail }) {
  const rows: { label: string; stat: PairedStat | null; suffix?: string; digits?: number }[] = [
    { label: "Possession", stat: match.stats.possession, suffix: "%" },
    { label: "Shots", stat: match.stats.shots },
    { label: "Shots on target", stat: match.stats.shots_on_target },
    { label: "Expected goals (xG)", stat: match.stats.xg, digits: 2 },
  ];
  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between">
        <CardTitle>{match.source === "live" ? "Reported match statistics" : "Checkpoint statistics"}</CardTitle>
        <span className="text-xs text-muted">at {match.checkpoint_minute}′</span>
      </CardHeader>
      <CardContent>
        {match.source === "live" ? <p className="mb-3 text-xs text-muted">PitchAPI-reported values. Freshness: {match.provenance.freshness}. Reported xG is not a simulation prediction.</p> : null}
        <div className="mb-3 flex justify-between text-xs font-medium text-muted">
          <span>{match.home.short_name}</span>
          <span>{match.away.short_name}</span>
        </div>
        <ul className="space-y-4">
          {rows.map((r) => (
            <StatRow key={r.label} {...r} />
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}

function StatRow({ label, stat, suffix = "", digits = 0 }: { label: string; stat: PairedStat | null; suffix?: string; digits?: number }) {
  const h = stat?.home ?? null;
  const a = stat?.away ?? null;
  const available = h !== null && a !== null;
  const total = available ? h + a : 0;
  const hp = available && total > 0 ? (h / total) * 100 : 50;
  const fmt = (v: number | null) => (v === null ? "—" : `${v.toFixed(digits)}${suffix}`);
  return (
    <li>
      <div className="flex items-baseline justify-between gap-3">
        <span className="font-display text-xl font-bold tabular">{fmt(h)}</span>
        <span className="text-xs text-fg/70">{label}</span>
        <span className="font-display text-xl font-bold tabular">{fmt(a)}</span>
      </div>
      {available ? (
        <div className="mt-1.5 flex h-1.5 gap-1" aria-hidden>
          <div className="flex flex-1 justify-end overflow-hidden rounded-full bg-white/5">
            <div className="h-full rounded-full bg-accent" style={{ width: `${hp}%` }} />
          </div>
          <div className="flex-1 overflow-hidden rounded-full bg-white/5">
            <div className="h-full rounded-full bg-fg/50" style={{ width: `${100 - hp}%` }} />
          </div>
        </div>
      ) : (
        <p className="mt-1 text-center text-[11px] text-muted">Missing or unverified value — shown as unavailable, not zero.</p>
      )}
    </li>
  );
}

/* ---------------------------------------------------------- Provenance */

function DataProvenance({ match }: { match: MatchDetail }) {
  return (
    <Card>
      <CardHeader className="flex-row items-center gap-2">
        <Database className="size-4 text-muted" aria-hidden />
        <CardTitle className="text-base">Data provenance</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3 text-sm">
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-xs">
          <dt className="text-muted">Source</dt>
          <dd>{match.provenance.provider}</dd>
          <dt className="text-muted">Fetched</dt>
          <dd>{match.provenance.fetched_at ? new Date(match.provenance.fetched_at).toLocaleString() : "Unavailable"}</dd>
          <dt className="text-muted">Source freshness</dt>
          <dd>{match.provenance.freshness}</dd>
          <dt className="text-muted">Eligibility</dt>
          <dd>{match.eligibility.eligible ? "Either team can be controlled" : match.eligibility.reason}</dd>
        </dl>
        {match.provenance.notes.length ? (
          <ul className="space-y-1 text-xs text-fg/70">
            {match.provenance.notes.map((n) => (
              <li key={n} className="flex gap-2">
                <span className="mt-1.5 size-1 shrink-0 rounded-full bg-fg/50" aria-hidden />
                {n}
              </li>
            ))}
          </ul>
        ) : null}
      </CardContent>
    </Card>
  );
}

/* ------------------------------------------------------- Team selector */

function TeamSelector({ match, onRefresh, refreshing }: { match: MatchDetail; onRefresh: () => void; refreshing: boolean }) {
  const router = useRouter();
  const sides = match.eligibility.controllable_sides;
  const [side, setSide] = useState<Side | null>(sides.length === 1 ? sides[0]! : null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);
  const eligibilityLost = error?.status === 422;
  const flight = useRef<AbortController | null>(null);
  useEffect(() => () => flight.current?.abort(), []);

  const takeControl = async () => {
    if (!side || pending || eligibilityLost || flight.current) return;
    const controller = new AbortController();
    flight.current = controller;
    setPending(true);
    setError(null);
    try {
      const snap = await snapshotsApi.create(match.id, side, controller.signal, match[side].id);
      if (controller.signal.aborted) return;
      router.push(`/sandbox/${encodeURIComponent(snap.id)}`);
    } catch (e) {
      if (controller.signal.aborted) return;
      setError(e instanceof ApiError ? e : new ApiError(0, "unknown", String(e)));
      setPending(false);
    } finally {
      if (flight.current === controller) {
        flight.current = null;
        setPending(false);
      }
    }
  };

  return (
    <section className="flex flex-col" aria-labelledby="choose-team">
      <div className="flex items-center justify-between rounded-t-2xl bg-fg px-5 py-2.5 text-bg">
        <h2 id="choose-team" className="text-sm font-semibold">
          Choose your team
        </h2>
        <span className="text-[11px] font-medium text-bg/60">Step 1 of 3</span>
      </div>
      <div className="glass flex flex-1 flex-col gap-4 rounded-b-2xl p-5">
        {!match.eligibility.eligible ? (
          <>
            <Alert tone="neutral" title="This match can't be controlled">{match.eligibility.reason}</Alert>
            <Button variant="primary" size="lg" disabled>Take control unavailable</Button>
          </>
        ) : (
          <>
            <div role="radiogroup" aria-label="Team to control" className="grid gap-3 sm:grid-cols-2">
              {(["home", "away"] as const).map((s) => {
                const team = match[s];
                const lineup = match.lineups[s];
                const allowed = sides.includes(s);
                const selected = side === s;
                return (
                  <button
                    key={s}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    disabled={!allowed || pending || eligibilityLost}
                    onClick={() => setSide(s)}
                    className={cn(
                      "relative flex flex-col gap-3 rounded-2xl border p-4 text-left transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-50",
                      selected ? "border-accent bg-accent/[0.07]" : "border-border bg-panel/60 hover:border-white/30",
                    )}
                  >
                    <div className="flex items-center gap-3">
                      <TeamBadge name={team.name} short={team.short_name} highlight={selected} />
                      <div className="min-w-0">
                        <p className="truncate font-medium">{team.name}</p>
                        <p className="text-xs text-muted">{s === "home" ? "Home" : "Away"}</p>
                      </div>
                      <span
                        className={cn(
                          "ml-auto grid size-5 place-items-center rounded-full border",
                          selected ? "border-accent bg-accent text-accent-fg" : "border-white/30",
                        )}
                        aria-hidden
                      >
                        {selected ? <Check className="size-3" /> : null}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      {lineup ? (
                        <>
                          <Badge variant={selected ? "accent" : "default"}>{lineup.formation}</Badge>
                          <FormationProvenance lineup={lineup} />
                        </>
                      ) : (
                        <Badge variant="warn">Lineup unavailable</Badge>
                      )}
                      {!allowed ? <Badge variant="outline">Not eligible</Badge> : null}
                    </div>
                  </button>
                );
              })}
            </div>
            <p className="text-xs leading-relaxed text-muted">
              Taking control creates an immutable snapshot of this checkpoint. You&apos;ll refine tactics against the same
              snapshot; the opposition&apos;s tactics stay fixed.
            </p>
            {error ? (
              <Alert tone={eligibilityLost ? "neutral" : "danger"} title={eligibilityLost ? "Match eligibility changed" : "Couldn't create the snapshot"} action={eligibilityLost
                ? <Button size="sm" variant="white" onClick={onRefresh} disabled={refreshing}>Refresh match</Button>
                : <Button size="sm" variant="white" onClick={takeControl}>Retry</Button>}>
                {error.message}
                {eligibilityLost ? <span className="mt-1 block">Refresh the match to check current eligibility before taking control.</span> : null}
              </Alert>
            ) : null}
            <Button variant="primary" size="lg" className="mt-auto w-full" disabled={!side || pending || eligibilityLost} onClick={takeControl}>
              {pending ? (
                <>
                  <LoaderCircle className="animate-spin" /> Creating snapshot…
                </>
              ) : (
                <>
                  Take control {side ? `of ${match[side].short_name}` : ""} <ArrowRight />
                </>
              )}
            </Button>
          </>
        )}
      </div>
    </section>
  );
}

function FormationProvenance({ lineup }: { lineup: Lineup }) {
  if (lineup.current_formation_status) return <span className="text-[11px] text-muted">{lineup.starting_formation === null ? "Starting shape unavailable; model layout" : `${lineup.formation_source} starting shape`} · Current: {lineup.current_formation ?? "unknown"}{lineup.current_formation ? " (assumed)" : ""}</span>;
  const label = `${lineup.formation_source === "reported" ? "Reported" : "Inferred"} · ${lineup.lineup_status === "starting" ? "starting" : "current"}`;
  return (
    <Tooltip
      content={
        lineup.formation_source === "reported"
          ? "Formation as reported by the data source."
          : "Formation inferred from player positions; the source did not report one."
      }
    >
      <span tabIndex={0} className="text-[11px] text-muted underline decoration-dotted underline-offset-2">
        {label}
      </span>
    </Tooltip>
  );
}

/* ------------------------------------------------------------- Lineups */

const DEPTH: Record<string, number> = { GK: 0, CB: 1, FB: 1, WB: 1, DM: 2, CM: 3, AM: 4, W: 4, ST: 5 };

/**
 * Lays the XI out by formation lines for display only. Lines come from the
 * formation string; players fill them in order of positional depth. Returns
 * null when the formation and the player list don't agree, so we fall back
 * to the list rather than guess.
 */
function shapeRows(lineup: Lineup): LineupPlayer[][] | null {
  const lines = lineup.formation.split("-").map(Number);
  if (lines.some((n) => !Number.isInteger(n) || n <= 0)) return null;
  const gk = lineup.players.filter((p) => p.position === "GK");
  const outfield = lineup.players
    .filter((p) => p.position !== "GK")
    .map((p, i) => ({ p, i }))
    .sort((x, y) => (DEPTH[x.p.position] ?? 3) - (DEPTH[y.p.position] ?? 3) || x.i - y.i)
    .map((x) => x.p);
  if (gk.length !== 1 || lines.reduce((a, n) => a + n, 0) !== outfield.length) return null;
  const rows: LineupPlayer[][] = [gk];
  let k = 0;
  for (const n of lines) {
    rows.push(outfield.slice(k, k + n));
    k += n;
  }
  return rows;
}

function LineupPitch({ rows, side }: { rows: LineupPlayer[][]; side: "home" | "away" }) {
  return (
    <div
      className="relative mx-auto aspect-[68/105] w-full max-w-[280px] overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-b from-[#1b3a22] to-[#13291a]"
      role="img"
      aria-label={`Illustrative formation shape: ${rows.map((r) => r.map((p) => `${p.shirt_number ?? p.position} ${p.name}`).join(", ")).join("; ")}`}
    >
      <PitchLines vertical />
      {rows.map((row, ri) =>
        row.map((p, pi) => {
          const top = 92 - (ri / (rows.length - 1)) * 80;
          const left = ((pi + 1) / (row.length + 1)) * 100;
          return (
            <div key={p.id} className="absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-0.5" style={{ top: `${top}%`, left: `${left}%` }}>
              <span
                className={cn(
                  "grid size-7 place-items-center rounded-full border-2 font-display text-xs font-bold tabular shadow-[0_3px_10px_rgba(0,0,0,0.45)]",
                  side === "home" ? "border-white/85 bg-bg/90 text-fg" : "border-accent/80 bg-bg/90 text-accent",
                )}
              >
                {p.shirt_number ?? p.position}
              </span>
              <span className="max-w-[64px] truncate rounded bg-black/55 px-1 text-[9px] leading-tight text-white">{p.name.split(" ").slice(-1)[0]}</span>
            </div>
          );
        }),
      )}
    </div>
  );
}

export function LineupList({ title, lineup, side }: { title: string; lineup: Lineup | null; side: "home" | "away" }) {
  const rows = lineup ? shapeRows(lineup) : null;
  const [view, setView] = useState<"pitch" | "list">("pitch");
  const showPitch = view === "pitch" && rows;
  return (
    <Card>
      <CardHeader className="flex-row flex-wrap items-center justify-between gap-2">
        <CardTitle className="flex items-center gap-2 text-base">
          <Shirt className="size-4 text-muted" aria-hidden /> {title}
        </CardTitle>
        {lineup ? (
          <div className="flex items-center gap-2">
            <Badge>{lineup.formation}</Badge>
            <FormationProvenance lineup={lineup} />
          </div>
        ) : null}
      </CardHeader>
      <CardContent>
        {lineup ? (
          <>
            {rows ? (
              <ToggleGroup
                type="single"
                value={view}
                onValueChange={(v) => v && setView(v as "pitch" | "list")}
                aria-label={`${title} lineup view`}
                className="mb-4 w-40"
              >
                <ToggleGroupItem value="pitch">Pitch</ToggleGroupItem>
                <ToggleGroupItem value="list">List</ToggleGroupItem>
              </ToggleGroup>
            ) : null}
            {showPitch ? (
              <>
                <LineupPitch rows={rows} side={side} />
                <p className="mt-3 text-center text-[11px] text-subtle">Illustrative layout using the {lineup.starting_formation === null ? "assumed editor" : `${lineup.formation_source} starting`} shape, with checkpoint players. Current formation is {lineup.current_formation_status ?? "not verified"}. Not positional tracking data.</p>
              </>
            ) : (
              <ol className="grid grid-cols-1 gap-x-6 sm:grid-cols-2">
                {lineup.players.map((p) => (
                  <li key={p.id} className="flex items-center gap-3 border-b border-border/60 py-2 text-sm">
                    <span className="w-6 text-right font-display text-base font-bold tabular text-muted">{p.shirt_number ?? "—"}</span>
                    <span className="flex-1 truncate">{p.name}</span>
                    <span className="text-[11px] font-medium text-fg/60">{p.position}</span>
                  </li>
                ))}
              </ol>
            )}
            <p className="mt-3 text-xs text-muted">Bench substitutes and original starting XI are not exposed by this checkpoint API. No manual substitutions are available.</p>
          </>
        ) : (
          <p className="text-sm text-muted">No lineup was supplied for this team.</p>
        )}
      </CardContent>
    </Card>
  );
}

function OverviewSkeleton() {
  return (
    <div className="mx-auto max-w-7xl space-y-5 pt-4" aria-label="Loading match">
      <Skeleton className="h-56 rounded-3xl" />
      <div className="grid gap-5 lg:grid-cols-2">
        <Skeleton className="h-80 rounded-3xl" />
        <Skeleton className="h-80 rounded-3xl" />
      </div>
    </div>
  );
}

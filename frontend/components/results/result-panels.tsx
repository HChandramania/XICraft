"use client";

import { ArrowRight, Circle, Clock, Goal, Shield, Swords, Scale, TriangleAlert } from "lucide-react";
import type { RuleEffect, SimulationResult, Snapshot } from "@/types/api";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert } from "@/components/ui/feedback";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/primitives";
import { ChangesList } from "@/components/tactics/sandbox-panels";
import { useEffect, useRef, useState } from "react";
import { Pause, Play, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AnimatedNumber, fixedFormat, percentFormat } from "@/components/ui/animated-number";
import { cn, pct, pp } from "@/lib/utils";
import { EngineLedger, EngineSensitivity } from "./engine-details";

/* ---------------------------------------------------------- Metrics */

export function MetricCard({
  label,
  before,
  after,
  hint,
  digits = 2,
  percent,
  lowerIsBetter = false,
}: {
  label: string;
  before: number;
  after: number;
  hint?: string;
  digits?: number;
  percent?: boolean;
  lowerIsBetter?: boolean;
}) {
  const format = percent ? percentFormat(1) : fixedFormat(digits);
  return (
    <div className="rounded-2xl border border-border bg-panel/70 p-4">
      <p className="text-xs text-muted">{label}</p>
      <p className="mt-2 flex items-baseline gap-2 font-display text-3xl font-bold tabular">
        <span className="text-fg/60">
          <AnimatedNumber value={before} format={format} />
        </span>
        <ArrowRight className="size-4 self-center text-muted" aria-label="to" />
        <span className={cn(after === before ? "" : (lowerIsBetter ? after < before : after > before) ? "text-accent" : "text-loss")}>
          <AnimatedNumber value={after} from={before} format={format} />
        </span>
      </p>
      {hint ? <p className="mt-1 text-[11px] text-subtle">{hint}</p> : null}
    </div>
  );
}

export function MetricGrid({ result }: { result: SimulationResult }) {
  const b = result.baseline;
  const a = result.alternative;
  const controlled = result.core?.wire.context.controlled_team_id;
  const ownBaseline = result.core?.wire.baseline.parameters.find((p) => p.team_id === controlled);
  const ownAlternative = result.core?.wire.alternative.parameters.find((p) => p.team_id === controlled);
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <MetricCard label="Expected remaining goals — your team" before={b.expected_remaining_goals.for} after={a.expected_remaining_goals.for} />
      <MetricCard label="Expected remaining goals — opposition" before={b.expected_remaining_goals.against} after={a.expected_remaining_goals.against} hint="Lower is better for you" lowerIsBetter />
      <MetricCard label="Expected remaining shots — your team" before={b.expected_remaining_shots.for} after={a.expected_remaining_shots.for} digits={1} />
      <MetricCard label="Expected remaining shots — opposition" before={b.expected_remaining_shots.against} after={a.expected_remaining_shots.against} digits={1} hint="Lower is better for you" lowerIsBetter />
      <MetricCard label="Chance quality — your team (goals per shot)" before={b.chance_quality.for} after={a.chance_quality.for} digits={3} />
      <MetricCard label="Chance quality — opposition (goals per shot)" before={b.chance_quality.against} after={a.chance_quality.against} digits={3} hint="Lower is better for you" lowerIsBetter />
      {ownBaseline && ownAlternative ? <MetricCard label="Expected final goals — your team" before={ownBaseline.expected_final_goals} after={ownAlternative.expected_final_goals} hint="Includes checkpoint goals; different from remaining goals" /> : null}
    </div>
  );
}

/* ------------------------------------------------------- Scorelines */

export function ScorelineDistribution({ result, snapshot }: { result: SimulationResult; snapshot: Pick<Snapshot, "home" | "away"> | null }) {
  const key = (r: { score: { home: number; away: number } }) => `${r.score.home}-${r.score.away}`;
  const base = new Map(result.core ? Object.entries(result.core.wire.baseline.final_score_distribution) : result.baseline.top_scorelines.map((r) => [key(r), r.probability]));
  const mine = new Map(result.core ? Object.entries(result.core.wire.alternative.final_score_distribution) : result.alternative.top_scorelines.map((r) => [key(r), r.probability]));
  // Union of both top lists, ordered by your tactics first, then the baseline.
  const rows = [...result.alternative.top_scorelines, ...result.baseline.top_scorelines]
    .filter((r, i, all) => all.findIndex((q) => key(q) === key(r)) === i)
    .map((r) => ({ k: key(r), score: r.score, base: base.get(key(r)), mine: mine.get(key(r)) }))
    .sort((x, y) => (y.mine ?? -1) - (x.mine ?? -1) || (y.base ?? -1) - (x.base ?? -1));
  const max = Math.max(...rows.flatMap((r) => [r.base ?? 0, r.mine ?? 0]), 0.0001);
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Most frequent final scores</CardTitle>
        <p className="text-xs text-muted">
          Original vs. your tactics · {snapshot ? `${snapshot.home.short_name}–${snapshot.away.short_name}` : "home–away"}
        </p>
        <div className="flex gap-3 text-[11px] text-muted">
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-3 rounded-sm bg-fg/35" aria-hidden /> Original
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-3 rounded-sm bg-accent" aria-hidden /> Yours
          </span>
        </div>
      </CardHeader>
      <CardContent>
        <table className="w-full text-sm">
          <caption className="sr-only">Top sampled final scorelines, original tactics compared with your tactics</caption>
          <thead className="sr-only">
            <tr>
              <th>Score</th>
              <th>Share of runs, original and yours</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.k} className="border-b border-border/60 last:border-0">
                <td className="w-16 py-2 align-middle font-display text-lg font-bold tabular">
                  {r.score.home}–{r.score.away}
                </td>
                <td className="py-2">
                  <ScoreBar label="Original" value={r.base} max={max} className="bg-fg/35" missingLabel={result.core ? "Not sampled" : undefined} />
                  <ScoreBar label="Yours" value={r.mine} max={max} className="bg-accent" missingLabel={result.core ? "Not sampled" : undefined} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows.some((r) => r.base === undefined || r.mine === undefined) ? (
          <p className="mt-3 text-[11px] text-subtle">{result.core ? "Not sampled means this score was absent from that branch's sampled distribution; it is not a claim that the outcome is impossible." : "Not in top means the score was not among that scenario's most frequent results — not that it never happened."}</p>
        ) : null}
      </CardContent>
    </Card>
  );
}

function ScoreBar({ label, value, max, className, missingLabel = "Not in top" }: { label: string; value: number | undefined; max: number; className: string; missingLabel?: string }) {
  return (
    <div className="flex items-center gap-3 py-0.5">
      <span className="sr-only">{label}:</span>
      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/5" aria-hidden>
        {value !== undefined ? (
          <div className={cn("h-full origin-left rounded-full transition-[width] duration-700 ease-out", className)} style={{ width: `${(value / max) * 100}%` }} />
        ) : null}
      </div>
      <span className="w-16 text-right text-[11px] tabular text-fg/80">{value !== undefined ? pct(value, 1) : <span className="text-subtle">{missingLabel}</span>}</span>
    </div>
  );
}

/* ------------------------------------------------- Tactical effects */

const CAT: Record<RuleEffect["category"], { label: string; icon: typeof Swords; badge: "accent" | "info" | "warn" }> = {
  attacking: { label: "Attacking effects", icon: Swords, badge: "accent" },
  defensive: { label: "Defensive effects", icon: Shield, badge: "info" },
  trade_off: { label: "Trade-offs", icon: Scale, badge: "warn" },
};

export function TacticalEffects({ result }: { result: SimulationResult }) {
  if (result.core) return <EngineLedger result={result} />;
  const groups = (["attacking", "defensive", "trade_off"] as const).map((c) => ({ c, items: result.rule_ledger.filter((r) => r.category === c) }));
  return (
    <Card>
      <CardHeader>
        <CardTitle>Why it changed</CardTitle>
        <p className="text-xs text-muted">From the backend&apos;s structured rule ledger — only effects your changes actually triggered.</p>
      </CardHeader>
      <CardContent>
        <Accordion type="multiple" defaultValue={["changes"]}>
          <AccordionItem value="changes">
            <AccordionTrigger>
              <span className="flex items-center gap-2">
                What you changed <Badge>{result.changes.length}</Badge>
              </span>
            </AccordionTrigger>
            <AccordionContent>
              <ChangesList changes={result.changes} />
            </AccordionContent>
          </AccordionItem>
          {groups.map(({ c, items }) => {
            const meta = CAT[c];
            const Icon = meta.icon;
            return (
              <AccordionItem key={c} value={c}>
                <AccordionTrigger>
                  <span className="flex items-center gap-2">
                    <Icon className="size-4 text-muted" aria-hidden /> {meta.label} <Badge variant={meta.badge}>{items.length}</Badge>
                  </span>
                </AccordionTrigger>
                <AccordionContent>
                  {items.length ? (
                    <ul className="space-y-2">
                      {items.map((r) => (
                        <li key={r.id} className="rounded-xl border border-border bg-bg/40 p-3">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-sm font-medium">{r.source}</span>
                            <Badge variant={r.direction === "increase" ? "accent" : "outline"}>
                              {r.direction === "increase" ? "▲" : "▼"} {r.metric} {r.magnitude}
                            </Badge>
                          </div>
                          <p className="mt-1 text-xs text-fg/70">{r.description}</p>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-xs text-muted">None triggered.</p>
                  )}
                </AccordionContent>
              </AccordionItem>
            );
          })}
        </Accordion>
      </CardContent>
    </Card>
  );
}

/* ------------------------------------------------------ Sensitivity */

const SENS: Record<SimulationResult["sensitivity"]["classification"], { title: string; body: string; tone: "info" | "warn" | "neutral" }> = {
  backend: { title: "Server sensitivity", body: "See the server-authored classification and evidence.", tone: "neutral" },
  stable_positive: { title: "Direction holds: improvement", body: "Across every tested assumption your change still raised the win probability.", tone: "info" },
  stable_negative: { title: "Direction holds: worse", body: "Across every tested assumption your change still lowered the win probability.", tone: "warn" },
  crosses_zero: { title: "Direction is not robust", body: "Under some tested assumptions the effect flips sign. Treat this result as inconclusive.", tone: "warn" },
  negligible: { title: "Effect is negligible", body: "The change is small relative to the tested range and may not be meaningful.", tone: "neutral" },
};

export function SensitivityPanel({ result }: { result: SimulationResult }) {
  if (result.core) return <EngineSensitivity result={result} />;
  const s = result.sensitivity;
  const [lo, hi] = s.tested_range_pp;
  const bound = Math.max(5, Math.abs(lo), Math.abs(hi), Math.abs(s.nominal_win_delta_pp)) * 1.15;
  const x = (v: number) => `${((v + bound) / (2 * bound)) * 100}%`;
  const meta = SENS[s.classification];
  return (
    <div className="space-y-4">
      <Alert tone={meta.tone} title={meta.title} icon={meta.tone === "warn" ? TriangleAlert : undefined}>
        {meta.body}
      </Alert>
      <div>
        <div className="flex justify-between text-xs text-muted">
          <span>Win change across tested assumptions</span>
          <span className="tabular text-fg">
            {pp(lo)} to {pp(hi)}
          </span>
        </div>
        <div className="relative mt-3 h-10" role="img" aria-label={`Nominal ${pp(s.nominal_win_delta_pp)}; tested range ${pp(lo)} to ${pp(hi)}`}>
          <div className="absolute inset-x-0 top-1/2 h-px bg-border" />
          <div className="absolute top-0 h-full w-px bg-fg/40" style={{ left: x(0) }} />
          <span className="absolute -bottom-4 -translate-x-1/2 text-[10px] text-muted" style={{ left: x(0) }}>
            0
          </span>
          <div className="absolute top-1/2 h-2.5 -translate-y-1/2 rounded-full bg-white/20" style={{ left: x(lo), width: `calc(${x(hi)} - ${x(lo)})` }} />
          <div className="absolute top-1/2 size-4 -translate-x-1/2 -translate-y-1/2 rotate-45 border-2 border-bg bg-accent" style={{ left: x(s.nominal_win_delta_pp) }} />
        </div>
        <div className="mt-6 flex flex-wrap gap-3 text-[11px] text-muted">
          <span className="flex items-center gap-1.5">
            <span className="size-2.5 rotate-45 bg-accent" aria-hidden /> Nominal {pp(s.nominal_win_delta_pp)}
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-4 rounded-full bg-white/20" aria-hidden /> Tested range
          </span>
        </div>
      </div>
      <ul className="space-y-1 text-xs text-fg/70">
        {s.assumptions_tested.map((a) => (
          <li key={a} className="flex gap-2">
            <span className="mt-1.5 size-1 shrink-0 rounded-full bg-fg/50" aria-hidden />
            {a}
          </li>
        ))}
      </ul>
      <p className="text-[11px] leading-relaxed text-subtle">
        The model is uncalibrated. These ranges show sensitivity to assumptions — they are not calibrated confidence
        intervals.
      </p>
    </div>
  );
}

/* ---------------------------------------------- Hypothetical timeline */

export function HypotheticalTimeline({ result, snapshot, startMinute }: { result: SimulationResult; snapshot: Pick<Snapshot, "home" | "away" | "controlled_side"> | null; startMinute: number | null }) {
  const t = result.timeline;
  const mine = snapshot ? snapshot[snapshot.controlled_side].short_name : "Your team";
  const theirs = snapshot ? snapshot[snapshot.controlled_side === "home" ? "away" : "home"].short_name : "Opposition";
  const score = (s: { home: number; away: number }) => `${s.home}–${s.away}`;
  const playback = usePlayback(t.events.length);
  const shownEvents = playback.revealed === null ? t.events : t.events.slice(0, playback.revealed);
  const last = shownEvents.at(-1);
  const liveScore = last ? last.running_score : t.initial_score;
  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <CardTitle>One possible continuation</CardTitle>
          {t.events.length ? (
            <div className="flex items-center gap-2">
              {playback.revealed !== null ? (
                <span className="rounded-full bg-white/5 px-2.5 py-1 text-xs tabular text-fg/80" aria-live="polite">
                  {last ? `${Number(last.minute.toFixed(1))}′` : `${startMinute ?? 0}′`} · {score(liveScore)}
                </span>
              ) : null}
              <Button size="sm" variant="outline" onClick={playback.toggle} aria-label={playback.playing ? "Pause timeline playback" : "Play timeline"}>
                {playback.playing ? <Pause /> : playback.revealed !== null && playback.revealed >= t.events.length ? <RotateCcw /> : <Play />}
                {playback.playing ? "Pause" : "Play"}
              </Button>
            </div>
          ) : null}
        </div>
        <div className="flex flex-wrap gap-2">
          <Badge variant="warn">Hypothetical</Badge>
          <Badge variant="outline">Not actual match events · not a prediction</Badge>
        </div>
      </CardHeader>
      <CardContent>
        <Accordion type="single" collapsible defaultValue="timeline">
          <AccordionItem value="timeline" className="border-b-0">
            <AccordionTrigger className="pt-0">
              <span className="text-sm">
                Simulated final score <strong className="font-display text-lg tabular">{score(t.final_score)}</strong>
                <span className="text-muted"> · {t.events.length} sampled events</span>
              </span>
            </AccordionTrigger>
            <AccordionContent>
              <ol className="relative ml-2.5 space-y-0 border-l border-border pl-5">
                <TimelineRow icon={Clock} minute={startMinute ?? null} title="Simulation starts" sub="Frozen match checkpoint" score={score(t.initial_score)} strong />
                {shownEvents.map((e, i) => (
                  <TimelineRow
                    fresh={playback.revealed !== null && i === shownEvents.length - 1}
                    key={i}
                    icon={e.type === "goal" ? Goal : Circle}
                    minute={e.minute}
                    title={`${e.team === "controlled" ? mine : theirs} — ${e.type === "goal" ? "Goal" : "Shot"}`}
                    score={e.type === "goal" ? score(e.running_score) : undefined}
                    highlight={e.type === "goal" && e.team === "controlled"}
                    muted={e.type === "shot"}
                  />
                ))}
                {playback.revealed === null || playback.revealed >= t.events.length ? (
                  <TimelineRow icon={Clock} minute={90} title="Simulated full time" score={score(t.final_score)} strong />
                ) : null}
              </ol>
              <p className="mt-3 text-[11px] text-subtle">Scorers and assists are not modelled and are never invented.</p>
            </AccordionContent>
          </AccordionItem>
        </Accordion>
      </CardContent>
    </Card>
  );
}

function TimelineRow({
  icon: Icon,
  minute,
  title,
  sub,
  score,
  strong,
  highlight,
  muted,
  fresh,
}: {
  fresh?: boolean;
  icon: typeof Clock;
  minute: number | null;
  title: string;
  sub?: string;
  score?: string;
  strong?: boolean;
  highlight?: boolean;
  muted?: boolean;
}) {
  return (
    <li className={cn("relative py-2", fresh && "animate-fade-up")}>
      <span
        className={cn(
          "absolute -left-[29px] top-2.5 grid size-4 place-items-center rounded-full border bg-bg",
          highlight ? "border-accent text-accent" : strong ? "border-fg text-fg" : "border-white/25 text-muted",
        )}
        aria-hidden
      >
        <Icon className="size-2.5" />
      </span>
      <div className="flex items-baseline gap-3">
        <span className="w-8 shrink-0 text-xs tabular text-muted">{minute !== null ? `${Number(minute.toFixed(1))}′` : ""}</span>
        <span className={cn("flex-1 text-sm", muted ? "text-fg/60" : "text-fg", strong && "font-medium", highlight && "text-accent")}>
          {title}
          {sub ? <span className="block text-xs text-muted">{sub}</span> : null}
        </span>
        {score ? <span className={cn("font-display text-base font-bold tabular", highlight && "text-accent")}>{score}</span> : null}
      </div>
    </li>
  );
}

/**
 * Steps through the already-returned timeline events one by one. Nothing is
 * generated: it only controls how many backend events are visible.
 * `revealed === null` means everything is shown (the default).
 */
function usePlayback(total: number) {
  const [revealed, setRevealed] = useState<number | null>(null);
  const [playing, setPlaying] = useState(false);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  const stop = () => {
    if (timer.current) clearInterval(timer.current);
    timer.current = null;
    setPlaying(false);
  };
  useEffect(() => () => {
    if (timer.current) clearInterval(timer.current);
  }, []);

  const toggle = () => {
    if (playing) return stop();
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setRevealed(null);
      return;
    }
    let n = revealed === null || revealed >= total ? 0 : revealed;
    setRevealed(n);
    setPlaying(true);
    timer.current = setInterval(() => {
      n += 1;
      setRevealed(n);
      if (n >= total) stop();
    }, 900);
  };
  return { revealed, playing, toggle };
}

"use client";

import { CircleCheck, LoaderCircle, Lock, Play, RotateCcw, ShieldCheck } from "lucide-react";
import type { ChangeItem, OppositionProfile as Opp, Snapshot, ValidationResponse } from "@/types/api";
import type { InstructionReset } from "@/lib/tactics";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/feedback";
import { Separator } from "@/components/ui/primitives";
import { TeamBadge } from "@/components/matches/team-badge";
import { cn } from "@/lib/utils";

/* ---------------------------------------------------- Sandbox header */

export function SandboxScoreboard({ snapshot }: { snapshot: Snapshot }) {
  const ctrl = snapshot.controlled_side;
  const mine = snapshot[ctrl];
  const opp = snapshot[ctrl === "home" ? "away" : "home"];
  const s = snapshot.checkpoint.score;
  return (
    <section className="glass flex flex-wrap items-center justify-between gap-4 rounded-3xl px-4 py-4 sm:px-6" aria-label="Frozen checkpoint">
      <div className="flex min-w-0 items-center gap-3 sm:gap-5">
        <div className="flex min-w-0 items-center gap-2.5">
          <TeamBadge name={snapshot.home.name} short={snapshot.home.short_name} highlight={ctrl === "home"} size="sm" />
          <span className={cn("truncate text-sm font-medium", ctrl === "home" ? "text-accent" : "text-fg/80")}>
            {snapshot.home.short_name}
            {ctrl === "home" ? <span className="sr-only"> (your team)</span> : null}
          </span>
        </div>
        <span className="font-display text-3xl font-extrabold tabular leading-none sm:text-4xl" aria-label={`Score ${s.home} to ${s.away}`}>
          {s.home}
          <span className="mx-1.5 text-fg/30">–</span>
          {s.away}
        </span>
        <div className="flex min-w-0 items-center gap-2.5">
          <span className={cn("truncate text-sm font-medium", ctrl === "away" ? "text-accent" : "text-fg/80")}>
            {snapshot.away.short_name}
            {ctrl === "away" ? <span className="sr-only"> (your team)</span> : null}
          </span>
          <TeamBadge name={snapshot.away.name} short={snapshot.away.short_name} highlight={ctrl === "away"} size="sm" />
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <Badge variant="solid">
          <Lock /> Frozen at {snapshot.checkpoint.minute}′
        </Badge>
        <Badge>{snapshot.checkpoint.remaining_minutes}′ regulation remaining</Badge>
        <Badge variant="accent">You manage {mine.name}</Badge>
        <Badge variant="outline">vs {opp.name}</Badge>
        {snapshot.is_synthetic ? <Badge variant="info">Synthetic demo</Badge> : null}
      </div>
    </section>
  );
}

/* ------------------------------------------------ Opposition profile */

export function OppositionProfile({ snapshot, profile }: { snapshot: Snapshot; profile: Opp }) {
  const opp = snapshot[snapshot.controlled_side === "home" ? "away" : "home"];
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <h3 className="font-display text-lg font-semibold uppercase tracking-wide">Opposition</h3>
        <Badge variant="outline">
          <Lock /> Read-only
        </Badge>
      </div>
      <div className="flex items-center gap-3">
        <TeamBadge name={opp.name} short={opp.short_name} size="sm" />
        <div>
          <p className="text-sm font-medium">{opp.name}</p>
          <p className="text-xs text-muted">Formation {profile.formation}</p>
        </div>
      </div>
      <dl className="grid grid-cols-2 gap-2">
        {profile.summary.map((r) => (
          <div key={r.label} className="rounded-xl border border-border bg-bg/40 px-3 py-2">
            <dt className="text-[11px] text-muted">{r.label}</dt>
            <dd className="text-sm font-medium">{r.value}</dd>
          </div>
        ))}
      </dl>
      <Separator />
      <div>
        <p className="mb-2 text-[11px] font-medium uppercase tracking-wider text-muted">Assumptions</p>
        <ul className="space-y-1.5 text-xs text-fg/70">
          {profile.assumptions.map((a) => (
            <li key={a} className="flex gap-2">
              <span className="mt-1.5 size-1 shrink-0 rounded-full bg-fg/50" aria-hidden />
              {a}
            </li>
          ))}
        </ul>
      </div>
      <DataQuality snapshot={snapshot} />
    </div>
  );
}

function DataQuality({ snapshot }: { snapshot: Snapshot }) {
  const groups: { label: string; items: string[]; tone: "accent" | "default" | "warn" | "outline" }[] = [
    { label: "Observed", items: snapshot.data_quality.observed, tone: "accent" },
    { label: "Derived", items: snapshot.data_quality.derived, tone: "default" },
    { label: "Assumed", items: snapshot.data_quality.assumed, tone: "warn" },
    { label: "Unknown", items: snapshot.data_quality.unknown, tone: "outline" },
  ];
  return (
    <div>
      <p className="mb-2 text-[11px] font-medium uppercase tracking-wider text-muted">Snapshot data</p>
      <ul className="space-y-2">
        {groups.map((g) =>
          g.items.length ? (
            <li key={g.label} className="flex flex-wrap items-start gap-1.5 text-xs">
              <Badge variant={g.tone}>{g.label}</Badge>
              <span className="text-fg/70">{g.items.join(" · ")}</span>
            </li>
          ) : null,
        )}
      </ul>
    </div>
  );
}

/* -------------------------------------------------------- Validation */

export function TacticValidation({
  validation,
  validating,
  error,
  resets,
  playerName,
  onDismissResets,
}: {
  validation: ValidationResponse | null;
  validating: boolean;
  error: string | null;
  resets: InstructionReset[];
  playerName: (id: string) => string;
  onDismissResets: () => void;
}) {
  return (
    <div className="space-y-3" aria-live="polite">
      {resets.length ? (
        <Alert
          tone="warn"
          title="Some instructions were reset"
          action={
            <Button size="sm" variant="outline" onClick={onDismissResets}>
              Dismiss
            </Button>
          }
        >
          <ul className="space-y-0.5">
            {resets.map((r) => (
              <li key={r.playerId}>
                {playerName(r.playerId)} at {r.slotLabel}: {r.keys.join(", ")} not available for this role.
              </li>
            ))}
          </ul>
        </Alert>
      ) : null}
      {error ? (
        <Alert tone="danger" title="Validation couldn't run">
          {error}
        </Alert>
      ) : null}
      {validation && validation.errors.length ? (
        <Alert tone="danger" title={`${validation.errors.length} issue${validation.errors.length > 1 ? "s" : ""} to fix before simulating`}>
          <ul className="list-disc space-y-0.5 pl-4">
            {validation.errors.map((e, i) => (
              <li key={i}>{e.message}</li>
            ))}
          </ul>
        </Alert>
      ) : null}
      {validation && validation.warnings.length ? (
        <Alert tone="warn" title="Warnings">
          <ul className="list-disc space-y-0.5 pl-4">
            {validation.warnings.map((e, i) => (
              <li key={i}>{e.message}</li>
            ))}
          </ul>
        </Alert>
      ) : null}
      {validation && validation.valid && !validating ? (
        <p className="flex items-center gap-1.5 text-xs text-accent">
          <ShieldCheck className="size-3.5" aria-hidden /> Draft validated by the backend
        </p>
      ) : null}
    </div>
  );
}

export function ChangesList({ changes }: { changes: ChangeItem[] }) {
  if (!changes.length) return <p className="text-xs text-muted">No changes yet — you&apos;re looking at the original setup.</p>;
  return (
    <ul className="space-y-1.5 text-xs">
      {changes.map((c, i) => (
        <li key={i} className="flex flex-wrap items-center gap-1.5">
          <span className="text-fg/80">{c.label}</span>
          <span className="text-muted line-through decoration-white/30">{c.from}</span>
          <span aria-hidden className="text-muted">→</span>
          <span className="sr-only">changed to</span>
          <span className="font-medium text-accent">{c.to}</span>
        </li>
      ))}
    </ul>
  );
}

/* ---------------------------------------------------- Action bar */

export function SimulationActionBar({
  changed,
  changeCount,
  canSimulate,
  validating,
  simulating,
  blockedReason,
  onReset,
  onValidate,
  onSimulate,
}: {
  changed: boolean;
  changeCount: number;
  canSimulate: boolean;
  validating: boolean;
  simulating: boolean;
  blockedReason: string | null;
  onReset: () => void;
  onValidate: () => void;
  onSimulate: () => void;
}) {
  return (
    <div className="glass sticky bottom-3 z-30 flex items-center gap-3 rounded-3xl p-2 sm:p-4">
      <div className="hidden flex-1 items-center gap-2 px-1 text-xs text-muted sm:flex">
        {changed ? (
          <>
            <span className="size-2 rounded-full bg-accent" aria-hidden />
            <span>
              <span className="text-fg">{changeCount}</span> change{changeCount === 1 ? "" : "s"} from the original
            </span>
          </>
        ) : (
          <span>Original tactics — run without changes to inspect the baseline</span>
        )}
        {blockedReason && changed ? <span className="hidden text-warn lg:inline">· {blockedReason}</span> : null}
      </div>
      <div className="flex gap-2">
        <Button variant="outline" onClick={onReset} disabled={!changed || simulating} className="sm:flex-none">
          <RotateCcw /> <span className="sr-only sm:not-sr-only">Reset</span>
        </Button>
        <Button variant="subtle" onClick={onValidate} disabled={validating || simulating} className="sm:flex-none">
          {validating ? <LoaderCircle className="animate-spin" /> : <CircleCheck />} <span className="sr-only sm:not-sr-only">Validate</span>
        </Button>
        <Button
          variant="primary"
          size="lg"
          onClick={onSimulate}
          disabled={!canSimulate || simulating}
          className="relative flex-1 overflow-hidden sm:min-w-56 sm:flex-none"
          aria-describedby={blockedReason ? "sim-blocked" : undefined}
        >
          {/* Shimmer only when the run is actually available; hidden for reduced motion. */}
          {canSimulate && !simulating && changed ? (
            <span
              aria-hidden
              className="pointer-events-none absolute inset-y-0 left-0 w-1/3 animate-shimmer bg-gradient-to-r from-transparent via-white/55 to-transparent motion-reduce:hidden"
            />
          ) : null}
          {simulating ? (
            <>
              <LoaderCircle className="animate-spin" /> Simulating…
            </>
          ) : (
            <>
              <Play className="fill-current" /> Run simulation
            </>
          )}
        </Button>
        {blockedReason ? (
          <span id="sim-blocked" className="sr-only">
            {blockedReason}
          </span>
        ) : null}
      </div>
    </div>
  );
}

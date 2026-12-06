"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Clock3 } from "lucide-react";
import type { Catalogue, Snapshot, TacticsDraft, TeamTacticKey, ValidationResponse } from "@/types/api";
import { aiApi, catalogueApi, simulationApi, snapshotsApi, tacticsApi, ApiError, IS_MOCK } from "@/lib/api";
import { useQuery } from "@/hooks/use-query";
import { draftStore, resultStore } from "@/lib/session-store";
import { resultIsStale, simulationStore } from "@/lib/simulation-store";
import { changedFields, draftKey, formationById, switchFormation, swapSlots, type InstructionReset } from "@/lib/tactics";
import { AppShell } from "@/components/layout/app-shell";
import { Alert, Skeleton } from "@/components/ui/feedback";
import { Button } from "@/components/ui/button";
import { TabPanel } from "@/components/ui/card";
import { GroundedAdvisoryCard } from "@/components/ai/grounded-advisory-card";
import { diagnosisTarget } from "@/lib/api/advisory";
import { AIAdvisoryCard } from "@/components/ai/advisory-card";
import { FootballPitch } from "./football-pitch";
import { FormationSelect, TeamTacticsPanel } from "./team-tactics-panel";
import { ChangesList, OppositionProfile, SandboxScoreboard, SimulationActionBar, TacticValidation } from "./sandbox-panels";

export function SandboxView({ snapshotId }: { snapshotId: string }) {
  const { bfcacheId } = useRouter();
  const snap = useQuery((signal) => snapshotsApi.get(snapshotId, signal), [snapshotId]);
  const cat = useQuery((signal) => catalogueApi.get(signal), []);

  if (snap.status === "error" || cat.status === "error") {
    const err = (snap.error ?? cat.error)!;
    return (
      <AppShell back={{ href: "/", label: "Match Centre" }} crumbs={[{ label: "Match Centre", href: "/" }, { label: "Tactical sandbox" }]}>
        <div className="mx-auto max-w-xl py-16">
          {err.isExpired ? (
            <Alert
              tone="warn"
              icon={Clock3}
              title="This snapshot has expired"
              action={
                <Button size="sm" variant="white" asChild>
                  <Link href="/">Choose a match again</Link>
                </Button>
              }
            >
              Snapshots are immutable and time-limited. Create a new one from the match overview to keep working.
            </Alert>
          ) : (
            <Alert
              tone="danger"
              title={err.status === 404 ? "Snapshot not found" : "The sandbox couldn't load"}
              action={
                <>
                  {err.status !== 404 ? (
                    <Button size="sm" variant="white" onClick={() => { snap.retry(); cat.retry(); }}>
                      Try again
                    </Button>
                  ) : null}
                  <Button size="sm" variant="outline" asChild>
                    <Link href="/">Back to Match Centre</Link>
                  </Button>
                </>
              }
            >
              {err.message}
            </Alert>
          )}
        </div>
      </AppShell>
    );
  }

  if (snap.status === "loading" || cat.status === "loading") {
    return (
      <AppShell back={{ href: "/", label: "Match Centre" }} crumbs={[{ label: "Match Centre", href: "/" }, { label: "Tactical sandbox" }]}>
        <div className="space-y-4 pt-4" aria-busy="true" aria-label="Loading sandbox">
          <Skeleton className="h-20 rounded-3xl" />
          <div className="grid gap-4 lg:grid-cols-[300px_1fr_320px]">
            <Skeleton className="h-[520px] rounded-3xl" />
            <Skeleton className="h-[520px] rounded-3xl" />
            <Skeleton className="h-[520px] rounded-3xl" />
          </div>
        </div>
      </AppShell>
    );
  }

  // A fresh navigation must re-read the session draft (including a results reset).
  // Next Activity preserves old page state unless this navigation identity changes.
  return <Workspace key={`${snap.data.id}:${cat.data.version}:${bfcacheId}`} snapshot={snap.data} catalogue={cat.data} />;
}

function Workspace({ snapshot, catalogue }: { snapshot: Snapshot; catalogue: Catalogue }) {
  const router = useRouter();
  const original = snapshot.original_tactics;
  const [draft, setDraft] = useState<TacticsDraft>(() => draftStore.get(snapshot.id, snapshot, catalogue) ?? original);
  const [editIssue, setEditIssue] = useState<string | null>(null);
  const [selectedSlot, setSelectedSlot] = useState<string | null>(null);
  const [resets, setResets] = useState<InstructionReset[]>([]);
  const [validation, setValidation] = useState<{ key: string; res: ValidationResponse } | null>(null);
  const [validating, setValidating] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [simulating, setSimulating] = useState(false);
  const [simError, setSimError] = useState<ApiError | null>(null);
  const simLock = useRef(false);
  const simulationAbort = useRef<AbortController | null>(null);
  const [completed] = useState(() => IS_MOCK ? [] : simulationStore.list(snapshot.id));
  useEffect(() => () => simulationAbort.current?.abort(), []);

  const formation = formationById(catalogue, draft.formation)!;
  const changes = useMemo(() => changedFields(original, draft), [original, draft]);
  const key = useMemo(() => draftKey(snapshot.id, draft), [snapshot.id, draft]);
  const current = validation?.key === key ? validation.res : null;

  // Persist the draft for the session so it survives the results round trip.
  useEffect(() => {
    draftStore.set(snapshot.id, draft, snapshot);
  }, [snapshot, draft]);

  // Debounced backend validation of the current draft.
  const runValidation = useRef<(immediate?: boolean) => void>(() => {});
  useEffect(() => {
    let cancelled = false;
    const controller = new AbortController();
    const go = async () => {
      setValidating(true);
      setValidationError(null);
      try {
        const res = await tacticsApi.validate(snapshot, draft, controller.signal);
        if (!cancelled) setValidation({ key, res });
      } catch (e) {
        if (!cancelled) setValidationError((e as Error).message);
      } finally {
        if (!cancelled) setValidating(false);
      }
    };
    runValidation.current = () => void go();
    const t = setTimeout(go, 450);
    return () => {
      cancelled = true;
      controller.abort();
      clearTimeout(t);
    };
  }, [snapshot, draft, key]);

  const update = (next: TacticsDraft, r: InstructionReset[] = []) => {
    setDraft(next);
    setSimError(null);
    if (r.length) setResets(r);
  };

  const errorSlots = new Set(
    (current?.errors ?? []).filter((e) => e.field.startsWith("assignments.")).map((e) => e.field.split(".")[1]!),
  );
  const warningSlots = new Set(
    (current?.warnings ?? []).filter((e) => e.field.startsWith("assignments.")).map((e) => e.field.split(".")[1]!),
  );
  const errorFields = new Set((current?.errors ?? []).map((e) => e.field));
  const playerName = (id: string) => snapshot.squad.find((p) => p.id === id)?.name ?? "Player";

  const blockedReason = IS_MOCK && !changes.any
    ? "Make at least one change to compare"
    : validating || !current
      ? "Waiting for validation"
      : !current.valid
        ? "Fix validation issues first"
        : null;
  const canSimulate = !blockedReason && !simulating;

  const simulate = async () => {
    if (!canSimulate || simLock.current) return; // duplicate-submission guard
    simLock.current = true;
    setSimulating(true);
    setSimError(null);
    const controller = new AbortController();
    simulationAbort.current = controller;
    try {
      const result = await simulationApi.run(snapshot, draft, key, controller.signal);
      if (controller.signal.aborted) return;
      if (IS_MOCK) resultStore.set(result);
      else simulationStore.set(result);
      router.push(`/results/${encodeURIComponent(result.id)}`);
    } catch (e) {
      if (controller.signal.aborted) return;
      const err = e instanceof ApiError ? e : new ApiError(0, "unknown", String(e));
      setSimError(err);
    } finally {
      if (simulationAbort.current === controller) {
        simulationAbort.current = null;
        simLock.current = false;
        setSimulating(false);
      }
    }
  };

  const reset = () => {
    update(original);
    setResets([]);
    setSelectedSlot(null);
    setEditIssue(null);
    draftStore.clear(snapshot.id);
  };

  const changeCount = current?.changes.length ?? (changes.any ? 1 : 0);

  return (
    <AppShell
      back={{ href: `/matches/${encodeURIComponent(snapshot.match_id)}`, label: "Match overview" }}
      crumbs={[
        { label: "Match Centre", href: "/" },
        { label: `${snapshot.home.short_name} v ${snapshot.away.short_name}`, href: `/matches/${encodeURIComponent(snapshot.match_id)}` },
        { label: "Tactical sandbox" },
      ]}
    >
      <div className="space-y-4 pt-4">
        <SandboxScoreboard snapshot={snapshot} />
        {!IS_MOCK ? <Alert title="Frozen tactical experiment" tone="neutral">Run a no-change baseline and your alternative together from this checkpoint. Only the frozen eleven players can be reassigned; bench substitutions are unsupported.</Alert> : null}
        {completed.length ? <div className="glass rounded-3xl p-4 text-sm"><p className="mb-2 font-medium">Completed comparisons in this session</p><div className="flex flex-wrap gap-2">{completed.map((r, i) => <Button key={r.id} asChild variant="outline" size="sm"><Link href={`/results/${encodeURIComponent(r.id)}`}>Comparison {i + 1}{resultIsStale(r, snapshot, draft) ? " · earlier tactics" : " · current tactics"}</Link></Button>)}</div><p className="mt-2 text-xs text-muted">Opening a result does not apply its tactics or run another simulation.</p></div> : null}
        {editIssue ? <Alert title="Incompatible role assignment" tone="warn">{editIssue}</Alert> : null}

        <div className="grid gap-4 lg:grid-cols-[290px_minmax(0,1fr)_320px] xl:grid-cols-[320px_minmax(0,1fr)_350px]">
          {/* Left — team controls */}
          <aside className="order-2 lg:order-none" aria-label="Team tactics">
            <div className="glass space-y-6 rounded-3xl p-5 lg:sticky lg:top-4">
              <FormationSelect
                catalogue={catalogue}
                value={draft.formation}
                original={original.formation}
                disabled={simulating}
                onChange={(id) => {
                  const r = switchFormation(catalogue, draft, id, snapshot.squad);
                  setEditIssue(r.issue ?? null);
                  setSelectedSlot(null);
                  update(r.draft, r.resets);
                }}
              />
              <TeamTacticsPanel
                catalogue={catalogue}
                draft={draft}
                original={original}
                changed={changes.team.size > 0}
                errorFields={errorFields}
                disabled={simulating}
                onChange={(k: TeamTacticKey, v) => update({ ...draft, team: { ...draft.team, [k]: v } })}
                onReset={() => update({ ...draft, team: { ...original.team } })}
              />
            </div>
          </aside>

          {/* Centre — pitch */}
          <section className="order-1 min-w-0 space-y-4 lg:order-none" aria-label="Pitch">
            <TabPanel
              label={
                <>
                  Your XI · {formation.name}
                  {changes.formation ? <span className="font-normal text-bg/60">(was {original.formation})</span> : null}
                </>
              }
              aside={<span className="hidden text-[11px] font-medium text-bg/60 sm:inline">Click or drag to swap</span>}
              bodyClassName="p-3 sm:p-4"
            >
              <FootballPitch
                catalogue={catalogue}
                formation={formation}
                draft={draft}
                original={original}
                squad={snapshot.squad}
                selectedSlot={selectedSlot}
                changedPlayers={changes.players}
                errorSlots={errorSlots}
                warningSlots={warningSlots}
                disabled={simulating}
                onSelect={setSelectedSlot}
                onSwap={(a, b) => {
                  const r = swapSlots(catalogue, draft, a, b, snapshot.squad);
                  setEditIssue(r.issue ?? null);
                  update(r.draft, r.resets);
                }}
                onInstruction={(pid, k, v) =>
                  update({
                    ...draft,
                    player_instructions: { ...draft.player_instructions, [pid]: { ...draft.player_instructions[pid], [k]: v } },
                  })
                }
              />
            </TabPanel>

            <TacticValidation
              validation={current}
              validating={validating}
              error={validationError}
              resets={resets}
              playerName={playerName}
              onDismissResets={() => setResets([])}
            />

            {simError ? (
              <Alert
                tone={simError.isExpired ? "warn" : "danger"}
                title={simError.isExpired ? "Snapshot expired" : "Simulation failed"}
                action={
                  simError.isExpired ? (
                    <Button size="sm" variant="white" asChild>
                      <Link href={`/matches/${encodeURIComponent(snapshot.match_id)}`}>Create a new snapshot</Link>
                    </Button>
                  ) : (
                    <Button size="sm" variant="white" onClick={simulate}>
                      Retry
                    </Button>
                  )
                }
              >
                {simError.message} Your draft is preserved.
              </Alert>
            ) : null}

            <div className="glass rounded-3xl p-5">
              <h3 className="mb-3 text-[11px] font-medium uppercase tracking-wider text-muted">Changes from original</h3>
              <ChangesList changes={current?.changes ?? []} />
            </div>
          </section>

          {/* Right — read-only advisory + opposition */}
          <aside className="order-3 space-y-4 lg:order-none" aria-label="Briefing">
            <div className="glass rounded-3xl p-5">
              {IS_MOCK ? <AIAdvisoryCard
                title="AI briefing"
                description="Read-only tactical diagnosis of this frozen checkpoint."
                actionLabel="Analyse match situation"
                request={() => aiApi.diagnosis(snapshot.id)}
              /> : <GroundedAdvisoryCard target={diagnosisTarget(snapshot)} scope={`Frozen checkpoint diagnosis for the selected team. ${changes.any ? "Edited tactics are not assessed by this diagnosis." : "This describes the original snapshot, not a future tactical change."}`} />}
            </div>
            <div className="glass rounded-3xl p-5">
              <OppositionProfile snapshot={snapshot} profile={snapshot.opposition} />
            </div>
          </aside>
        </div>

        <SimulationActionBar
          changed={changes.any}
          changeCount={changeCount}
          canSimulate={canSimulate}
          validating={validating}
          simulating={simulating}
          blockedReason={blockedReason}
          onReset={reset}
          onValidate={() => runValidation.current()}
          onSimulate={simulate}
        />
      </div>
    </AppShell>
  );
}

"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Clock3 } from "lucide-react";
import type { Catalogue, Snapshot, TacticsDraft, TeamTacticKey, ValidationResponse } from "@/types/api";
import { aiApi, catalogueApi, simulationApi, snapshotsApi, tacticsApi, ApiError } from "@/lib/api";
import { useQuery } from "@/hooks/use-query";
import { draftStore, resultStore } from "@/lib/session-store";
import { changedFields, draftKey, formationById, switchFormation, swapSlots, type InstructionReset } from "@/lib/tactics";
import { AppShell } from "@/components/layout/app-shell";
import { Alert, Skeleton } from "@/components/ui/feedback";
import { Button } from "@/components/ui/button";
import { TabPanel } from "@/components/ui/card";
import { AIAdvisoryCard } from "@/components/ai/advisory-card";
import { FootballPitch } from "./football-pitch";
import { FormationSelect, TeamTacticsPanel } from "./team-tactics-panel";
import { ChangesList, OppositionProfile, SandboxScoreboard, SimulationActionBar, TacticValidation } from "./sandbox-panels";

export function SandboxView({ snapshotId }: { snapshotId: string }) {
  const snap = useQuery(() => snapshotsApi.get(snapshotId), [snapshotId]);
  const cat = useQuery(() => catalogueApi.get(), []);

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

  return <Workspace snapshot={snap.data} catalogue={cat.data} />;
}

function Workspace({ snapshot, catalogue }: { snapshot: Snapshot; catalogue: Catalogue }) {
  const router = useRouter();
  const original = snapshot.original_tactics;
  const [draft, setDraft] = useState<TacticsDraft>(() => draftStore.get(snapshot.id) ?? original);
  const [selectedSlot, setSelectedSlot] = useState<string | null>(null);
  const [resets, setResets] = useState<InstructionReset[]>([]);
  const [validation, setValidation] = useState<{ key: string; res: ValidationResponse } | null>(null);
  const [validating, setValidating] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [simulating, setSimulating] = useState(false);
  const [simError, setSimError] = useState<ApiError | null>(null);
  const simLock = useRef(false);

  const formation = formationById(catalogue, draft.formation)!;
  const changes = useMemo(() => changedFields(original, draft), [original, draft]);
  const key = useMemo(() => draftKey(snapshot.id, draft), [snapshot.id, draft]);
  const current = validation?.key === key ? validation.res : null;

  // Persist the draft for the session so it survives the results round trip.
  useEffect(() => {
    draftStore.set(snapshot.id, draft);
  }, [snapshot.id, draft]);

  // Debounced backend validation of the current draft.
  const runValidation = useRef<(immediate?: boolean) => void>(() => {});
  useEffect(() => {
    let cancelled = false;
    const go = async () => {
      setValidating(true);
      setValidationError(null);
      try {
        const res = await tacticsApi.validate(snapshot.id, draft);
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
      clearTimeout(t);
    };
  }, [snapshot.id, draft, key]);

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

  const blockedReason = !changes.any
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
    try {
      const result = await simulationApi.run(snapshot.id, draft, key);
      resultStore.set(result);
      router.push(`/results/${encodeURIComponent(result.id)}`);
    } catch (e) {
      const err = e instanceof ApiError ? e : new ApiError(0, "unknown", String(e));
      setSimError(err);
      setSimulating(false);
      simLock.current = false;
    }
  };

  const reset = () => {
    update(original);
    setResets([]);
    setSelectedSlot(null);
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
                  const r = switchFormation(catalogue, draft, id);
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
                  const r = swapSlots(catalogue, draft, a, b);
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
              <AIAdvisoryCard
                title="AI briefing"
                description="Read-only tactical diagnosis of this frozen checkpoint."
                actionLabel="Analyse match situation"
                request={() => aiApi.diagnosis(snapshot.id)}
              />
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
